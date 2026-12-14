import type { EligibilityState } from "@/components/shared/status-badges";
import type {
  CandidateEligibilityInput,
  EligibilityCriterionResult,
  EligibilityEvaluationResult,
  QualificationLevel,
  RecruitmentEligibilityRules,
} from "@/features/eligibility/types";

const QUAL_RANK: Record<QualificationLevel, number> = {
  "10th": 1,
  "12th": 2,
  graduate: 3,
  postgraduate: 4,
};

const SPECIALIZATION_SYNONYM_GROUPS: string[][] = [
  ["it", "information technology"],
  ["cs", "cse", "computer science", "computer engineering", "computer applications", "bca", "mca"],
  ["llb", "law", "bachelor of laws"],
  ["bcom", "commerce", "mcom"],
  ["be", "btech", "engineering"],
  ["civil", "civil engineering"],
  ["mechanical", "mechanical engineering"],
  ["electrical", "electrical engineering"],
  ["mbbs", "medical", "medicine"],
  ["bsc", "science", "msc"],
  ["ba", "arts", "ma"],
];

function normalizeSpecString(raw: string): string {
  return raw
    .toLowerCase()
    .replace(/\./g, "")
    .replace(/[^a-z0-9\s]+/g, " ")
    .replace(/\s+/g, " ")
    .trim();
}

function tokenizeSpec(raw: string): string[] {
  const norm = normalizeSpecString(raw);
  return norm ? norm.split(" ") : [];
}

function hasPhraseTokens(textTokens: string[], phrase: string): boolean {
  const phraseTokens = phrase.split(" ");
  if (phraseTokens.length === 0 || phraseTokens.length > textTokens.length) {
    return false;
  }
  for (let i = 0; i <= textTokens.length - phraseTokens.length; i++) {
    if (phraseTokens.every((pt, idx) => textTokens[i + idx] === pt)) {
      return true;
    }
  }
  return false;
}

function expandSpecForms(raw: string): Set<string> {
  const norm = normalizeSpecString(raw);
  const tokens = tokenizeSpec(raw);
  const forms = new Set<string>([norm]);
  for (const group of SPECIALIZATION_SYNONYM_GROUPS) {
    if (group.some((alias) => alias === norm || hasPhraseTokens(tokens, alias))) {
      for (const alias of group) forms.add(alias);
    }
  }
  return forms;
}

/**
 * Safe token-boundary and canonical-alias matching (avoids unsafe substring bugs
 * such as "hospitality".includes("it")).
 */
export function matchSpecializationTokens(
  userSpecs: string[],
  requiredSpecs: string[]
): boolean {
  const userForms = userSpecs.map((u) => ({
    norm: normalizeSpecString(u),
    tokens: new Set(tokenizeSpec(u)),
    expanded: expandSpecForms(u),
  }));

  return requiredSpecs.some((req) => {
    const reqNorm = normalizeSpecString(req);
    const reqTokens = tokenizeSpec(req);
    const reqExpanded = expandSpecForms(req);
    if (!reqNorm) return false;

    return userForms.some((u) => {
      if (u.expanded.has(reqNorm)) return true;
      for (const alias of reqExpanded) {
        if (u.expanded.has(alias)) return true;
      }
      // Every token of the required specialization must appear as an exact whole token in the user's specialization
      return reqTokens.length > 0 && reqTokens.every((t) => u.tokens.has(t));
    });
  });
}

function calculateAgeOnDate(dobIso: string, cutoffIso: string): number | null {
  const dob = new Date(`${dobIso}T00:00:00Z`);
  const cutoff = new Date(`${cutoffIso}T00:00:00Z`);
  if (Number.isNaN(dob.getTime()) || Number.isNaN(cutoff.getTime())) return null;

  let age = cutoff.getUTCFullYear() - dob.getUTCFullYear();
  const monthDiff = cutoff.getUTCMonth() - dob.getUTCMonth();
  if (
    monthDiff < 0 ||
    (monthDiff === 0 && cutoff.getUTCDate() < dob.getUTCDate())
  ) {
    age -= 1;
  }
  return age;
}

/**
 * Deterministic eligibility evaluator.
 * Never infers missing rules or missing candidate attributes:
 * - Any definite unmet mandatory criterion -> "not_eligible"
 * - Otherwise any missing/ambiguous criterion -> "needs_verification"
 * - All criteria satisfied -> "eligible"
 */
export function evaluateCandidateEligibility(
  candidate: CandidateEligibilityInput,
  rules: RecruitmentEligibilityRules
): EligibilityEvaluationResult {
  const checks: EligibilityCriterionResult[] = [];

  // 1. Age on official cutoff date (category-specific relaxation + max age cap)
  if (rules.minAge === null || rules.maxAgeGeneral === null || !rules.cutoffDateIso) {
    checks.push({
      criterion: "Age on cutoff date",
      status: "needs_verification",
      reason: "Official age cutoff or age limits are not fully specified.",
    });
  } else if (!candidate.dateOfBirthIso) {
    checks.push({
      criterion: "Age on cutoff date",
      status: "needs_verification",
      reason: "Add your date of birth to verify age against the official cutoff.",
    });
  } else {
    const age = calculateAgeOnDate(candidate.dateOfBirthIso, rules.cutoffDateIso);
    const cat = candidate.reservationCategory;
    let relaxation: number | null = 0;
    if (cat && cat !== "General") {
      if (rules.categoryRelaxationYears && cat in rules.categoryRelaxationYears) {
        relaxation = rules.categoryRelaxationYears[cat] ?? null;
      } else {
        relaxation = rules.reservedAgeRelaxationYears;
      }
    }

    if (age === null) {
      checks.push({
        criterion: "Age on cutoff date",
        status: "needs_verification",
        reason: "Invalid date of birth format.",
      });
    } else if (cat && cat !== "General" && relaxation === null) {
      checks.push({
        criterion: "Age on cutoff date",
        status: "needs_verification",
        reason: `Category-specific age relaxation for ${cat} must be verified from the official notification.`,
      });
    } else {
      const uncappedMax = rules.maxAgeGeneral + (relaxation ?? 0);
      const maxAllowed =
        rules.maxAgeCap !== null && rules.maxAgeCap !== undefined
          ? Math.min(uncappedMax, rules.maxAgeCap)
          : uncappedMax;

      if (age < rules.minAge || age > maxAllowed) {
        checks.push({
          criterion: "Age on cutoff date",
          status: "not_eligible",
          reason: `Calculated age (${age} yrs on ${rules.cutoffDateIso}) is outside ${rules.minAge}–${maxAllowed} yrs.`,
        });
      } else {
        checks.push({
          criterion: "Age on cutoff date",
          status: "eligible",
          reason: `Age ${age} yrs on ${rules.cutoffDateIso} is within ${rules.minAge}–${maxAllowed} yrs.`,
        });
      }
    }
  }

  // 2. Educational qualification
  if (!rules.requiredQualification) {
    checks.push({
      criterion: "Educational qualification",
      status: "needs_verification",
      reason: "Minimum educational qualification not published.",
    });
  } else if (!candidate.highestQualification) {
    checks.push({
      criterion: "Educational qualification",
      status: "needs_verification",
      reason: "Add your highest qualification in your profile.",
    });
  } else if (
    QUAL_RANK[candidate.highestQualification] <
    QUAL_RANK[rules.requiredQualification]
  ) {
    checks.push({
      criterion: "Educational qualification",
      status: "not_eligible",
      reason: `Requires ${rules.requiredQualification} or higher; profile shows ${candidate.highestQualification}.`,
    });
  } else {
    checks.push({
      criterion: "Educational qualification",
      status: "eligible",
      reason: `Meets minimum ${rules.requiredQualification} qualification requirement.`,
    });
  }

  // 3. Degree specialization
  if (rules.requiredSpecializations && rules.requiredSpecializations.length > 0) {
    if (candidate.specializations.length === 0) {
      checks.push({
        criterion: "Degree specialization",
        status: "needs_verification",
        reason: `Requires specialization in ${rules.requiredSpecializations.join(" / ")}.`,
      });
    } else {
      const matches = matchSpecializationTokens(
        candidate.specializations,
        rules.requiredSpecializations
      );
      checks.push({
        criterion: "Degree specialization",
        status: matches ? "eligible" : "not_eligible",
        reason: matches
          ? "Profile specialization matches required stream."
          : `Requires ${rules.requiredSpecializations.join(" / ")}.`,
      });
    }
  }

  // 4. Reservation category
  if (rules.allowedCategories && rules.allowedCategories.length > 0) {
    if (!candidate.reservationCategory) {
      checks.push({
        criterion: "Reservation category",
        status: "needs_verification",
        reason: "Select your category in profile to check category-specific posts.",
      });
    } else {
      const ok = rules.allowedCategories.includes(candidate.reservationCategory);
      checks.push({
        criterion: "Reservation category",
        status: ok ? "eligible" : "not_eligible",
        reason: ok
          ? `Category (${candidate.reservationCategory}) is eligible.`
          : `Restricted to ${rules.allowedCategories.join(", ")}.`,
      });
    }
  }

  // 5. Experience
  if (rules.minExperienceYears !== null && rules.minExperienceYears > 0) {
    if (candidate.experienceYears === null) {
      checks.push({
        criterion: "Work experience",
        status: "needs_verification",
        reason: `Requires at least ${rules.minExperienceYears} years of experience.`,
      });
    } else if (candidate.experienceYears < rules.minExperienceYears) {
      checks.push({
        criterion: "Work experience",
        status: "not_eligible",
        reason: `Requires ${rules.minExperienceYears} yrs; profile lists ${candidate.experienceYears} yrs.`,
      });
    } else {
      checks.push({
        criterion: "Work experience",
        status: "eligible",
        reason: `Meets ${rules.minExperienceYears} yrs experience requirement.`,
      });
    }
  }

  // 6. Gujarat domicile
  if (rules.domicileRequired === null) {
    checks.push({
      criterion: "Gujarat domicile",
      status: "needs_verification",
      reason: "Verify Gujarat domicile requirement in the official notification.",
    });
  } else if (rules.domicileRequired) {
    if (candidate.gujaratDomicile === null) {
      checks.push({
        criterion: "Gujarat domicile",
        status: "needs_verification",
        reason: "Confirm Gujarat domicile status in your profile.",
      });
    } else if (!candidate.gujaratDomicile) {
      checks.push({
        criterion: "Gujarat domicile",
        status: "not_eligible",
        reason: "Requires Gujarat domicile.",
      });
    } else {
      checks.push({
        criterion: "Gujarat domicile",
        status: "eligible",
        reason: "Gujarat domicile confirmed.",
      });
    }
  }

  // 6b. Gender-specific recruitment check (e.g. Female Health Worker)
  if (rules.allowedGenders && rules.allowedGenders.length > 0) {
    if (!candidate.gender || candidate.gender === "prefer_not_to_say") {
      checks.push({
        criterion: "Gender criterion",
        status: "needs_verification",
        reason: `Restricted to ${rules.allowedGenders.join(", ")}; confirm gender in profile.`,
      });
    } else {
      const ok = rules.allowedGenders.includes(candidate.gender);
      checks.push({
        criterion: "Gender criterion",
        status: ok ? "eligible" : "not_eligible",
        reason: ok
          ? "Meets post gender requirement."
          : `Post is restricted to ${rules.allowedGenders.join(", ")}.`,
      });
    }
  }

  // 6c. Physical / medical standards
  if (rules.physicalMedicalReq) {
    checks.push({
      criterion: "Physical & medical standards",
      status: "needs_verification",
      reason: `Verify physical/medical standards: ${rules.physicalMedicalReq}`,
    });
  }

  // 7. Required certifications (e.g. CCC, Typing)
  if (rules.requiredCertifications.length > 0) {
    if (candidate.certifications.length === 0) {
      checks.push({
        criterion: "Required certifications",
        status: "needs_verification",
        reason: `Verify ${rules.requiredCertifications.join(", ")} in your profile.`,
      });
    } else {
      const missing = rules.requiredCertifications.filter(
        (req) => !matchSpecializationTokens(candidate.certifications, [req])
      );
      checks.push({
        criterion: "Required certifications",
        status: missing.length === 0 ? "eligible" : "needs_verification",
        reason:
          missing.length === 0
            ? "Required certifications recorded in profile."
            : `Verify ${missing.join(", ")} certificate equivalence against official PDF.`,
      });
    }
  }

  // 8. Language requirement
  if (rules.languageReq) {
    checks.push({
      criterion: "Language proficiency",
      status: "needs_verification",
      reason: `Verify language requirement: ${rules.languageReq}`,
    });
  }

  // 9. Provenance guard: never declare eligible from unverified mandatory rules
  if (rules.mandatoryRulesVerified === false) {
    checks.push({
      criterion: "Official rule provenance",
      status: "needs_verification",
      reason:
        "Mandatory eligibility rules are pending independent verification against the official notification PDF.",
    });
  }

  let overallStatus: EligibilityState = "eligible";
  if (checks.some((c) => c.status === "not_eligible")) {
    overallStatus = "not_eligible";
  } else if (checks.some((c) => c.status === "needs_verification")) {
    overallStatus = "needs_verification";
  }

  return { overallStatus, checks };
}

export function toCandidateEligibilityInput(profile: {
  dateOfBirth?: string | null;
  gender?: string | null;
  reservationCategory?: string | null;
  gujaratDomicile?: boolean | null;
  computerQualification?: string | null;
  educations?: { level: string; degree: string; specialization?: string | null }[];
  workExperiences?: { years?: number | null }[];
  certifications?: { name: string }[];
}): CandidateEligibilityInput {
  const rankOrder: Record<string, QualificationLevel> = {
    "10th": "10th",
    "12th": "12th",
    graduate: "graduate",
    postgraduate: "postgraduate",
  };
  let highestQualification: QualificationLevel | null = null;
  for (const ed of profile.educations ?? []) {
    const mapped = rankOrder[ed.level.toLowerCase()];
    if (mapped && (!highestQualification || QUAL_RANK[mapped] > QUAL_RANK[highestQualification])) {
      highestQualification = mapped;
    }
  }
  const specializations = (profile.educations ?? [])
    .map((e) => e.specialization || e.degree)
    .filter(Boolean) as string[];
  const certs = [
    ...(profile.certifications ?? []).map((c) => c.name),
    ...(profile.computerQualification ? [profile.computerQualification] : []),
  ];
  const validCat = ["General", "EWS", "SEBC", "SC", "ST"].includes(
    profile.reservationCategory ?? "",
  )
    ? (profile.reservationCategory as CandidateEligibilityInput["reservationCategory"])
    : null;
  const totalExp = (profile.workExperiences ?? []).reduce(
    (sum, w) => sum + (w.years ?? 0),
    0,
  );

  const validGender = ["male", "female", "other", "prefer_not_to_say"].includes(
    profile.gender ?? ""
  )
    ? (profile.gender as CandidateEligibilityInput["gender"])
    : null;

  return {
    dateOfBirthIso: profile.dateOfBirth ?? null,
    gender: validGender,
    highestQualification,
    specializations,
    reservationCategory: validCat,
    experienceYears: totalExp,
    gujaratDomicile: profile.gujaratDomicile ?? null,
    certifications: certs,
  };
}
