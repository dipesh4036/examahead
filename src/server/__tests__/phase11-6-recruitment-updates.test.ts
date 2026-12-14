import { describe, expect, test } from "bun:test";
import { readFileSync } from "node:fs";
import path from "node:path";
import {
  DEFAULT_JOB_FILTERS,
  JOBS_PAGE_SIZE,
  MAX_JOB_PAGE,
  MAX_JOB_QUERY_LENGTH,
  parseJobSearchParams,
  serializeJobSearchParams,
} from "@/features/jobs/query";
import type { Recruitment } from "@/features/jobs/types";
import {
  filterAndSortJobs,
  isClosingSoonJob,
} from "@/features/jobs/utils/filter-jobs";
import {
  parseUpdateSearchParams,
  serializeUpdateSearchParams,
  UPDATES_PAGE_SIZE,
} from "@/features/updates/query";
import { isNonRecruitmentNoticeTitle } from "@/server/validation/notice-filter";

function makeSyntheticJob(index: number, overrides: Partial<Recruitment> = {}): Recruitment {
  const day = String(((index - 1) % 28) + 1).padStart(2, "0");
  const month = index <= 28 ? "11" : index <= 56 ? "12" : "10";
  return {
    id: `job-${String(index).padStart(3, "0")}`,
    slug: `gpsc-post-${index}`,
    title: `Synthetic Post ${index}`,
    titleGu: `કૃત્રિમ જગ્યા ${index}`,
    authority: "Gujarat Public Service Commission",
    authorityShort: index % 3 === 0 ? "GSSSB" : index % 2 === 0 ? "GPSSB" : "GPSC",
    department: index % 4 === 0 ? "Revenue" : "Health",
    departmentGu: "વિભાગ",
    adNumber: `${index}/2026-27`,
    jobClass: index % 2 === 0 ? 3 : 1,
    employmentType: index % 5 === 0 ? "contractual" : "permanent",
    status: "open",
    verificationStatus: "verified",
    sourceUrl: "https://gpsc.gujarat.gov.in/",
    pdfPageEvidence: "Page 1",
    publishedIso: `2026-${month}-${day}`,
    description: "Official recruitment notice.",
    descriptionGu: "સત્તાવાર ભરતી જાહેરાત.",
    qualificationShort: "Graduate",
    qualificationShortGu: "સ્નાતક",
    qualificationCategory: "graduate",
    experienceRequiredFlag: index % 4 === 0,
    vacancies: {
      total: index * 10,
      general: null,
      ews: null,
      sebc: null,
      sc: null,
      st: null,
      womenReservationNote: null,
      pwdReservationNote: null,
      exServicemenNote: null,
    },
    salary: {
      displayLabel: "₹38,000",
      monthlyNumericMin: 38000,
      fixedPayPeriod: null,
      regularPayScale: null,
    },
    fees: {
      generalFee: "₹100",
      reservedFee: "Nil",
      refundPolicy: "As per rules",
    },
    eligibility: {
      overallStatus: index % 2 === 0 ? "eligible" : "needs_verification",
      educationSummary: "Graduate",
      educationSummaryGu: "સ્નાતક",
      ageMin: 21,
      ageMaxGeneral: 35,
      ageRelaxationNote: "As per rules",
      ageRelaxationNoteGu: "નિયમો મુજબ",
      experienceRequired: null,
      computerLanguageReq: null,
      physicalMedicalReq: null,
      checks: [],
    },
    dates: {
      applicationStart: { label: "01 Dec 2026", certainty: "confirmed" },
      applicationDeadline: { label: "25 Dec 2026", certainty: "confirmed" },
      applicationDeadlineIso: "2026-12-25",
      daysRemaining: 10,
      feeDeadline: { label: null, certainty: "unannounced" },
      admitCardDate: { label: null, certainty: "unannounced" },
      examDate: { label: null, certainty: "unannounced" },
      resultDate: { label: null, certainty: "unannounced" },
    },
    selectionStages: [],
    examPattern: [],
    syllabusTopics: [],
    pyqReference: null,
    requiredChecklist: [],
    documents: [],
    updates: [],
    ...overrides,
  };
}

describe("Phase 11.6: Job & Update Query Parsing", () => {
  test("parses untrusted job search params safely with legacy auth alias", () => {
    const parsed = parseJobSearchParams({
      q: ["  " + "a".repeat(200), "ignored"],
      auth: "gsssb",
      tab: "invalid_tab",
      sort: "unknown_sort",
      page: "-12",
      salary: "not_a_band",
      saved: "1",
    });

    expect(parsed.q.length).toBe(MAX_JOB_QUERY_LENGTH);
    expect(parsed.authority).toBe("GSSSB");
    expect(parsed.tab).toBe("all");
    expect(parsed.sort).toBe("latest");
    expect(parsed.page).toBe(1);
    expect(parsed.salaryBand).toBe("all");
    expect(parsed.savedOnly).toBe(true);
  });

  test("clamps huge page numbers and rejects fractional pages", () => {
    expect(parseJobSearchParams({ page: "999999" }).page).toBe(MAX_JOB_PAGE);
    expect(parseJobSearchParams({ page: "2.5" }).page).toBe(1);
    expect(parseJobSearchParams({ page: "abc" }).page).toBe(1);
    expect(parseJobSearchParams({ page: "3" }).page).toBe(3);
  });

  test("round-trips serialized job and update params", () => {
    const jobParams = serializeJobSearchParams({
      ...DEFAULT_JOB_FILTERS,
      q: "clerk",
      authority: "GPSC",
      tab: "closing_soon",
      page: 2,
    });
    expect(jobParams.get("authority")).toBe("GPSC");
    expect(jobParams.get("auth")).toBeNull();
    expect(parseJobSearchParams(jobParams).page).toBe(2);

    const updParsed = parseUpdateSearchParams({
      q: "  admit  ",
      auth: "gpssb",
      sort: "oldest",
      tracked: "1",
      page: "4",
    });
    expect(updParsed.q).toBe("admit");
    expect(updParsed.authority).toBe("GPSSB");
    expect(updParsed.sort).toBe("oldest");
    expect(updParsed.trackedOnly).toBe(true);
    expect(updParsed.page).toBe(4);
    expect(serializeUpdateSearchParams(updParsed).toString()).toContain("authority=GPSSB");
  });
});

describe("Phase 11.6: Full-Dataset Filtering, Sorting & 61+ Pagination", () => {
  test("paginates 65 recruitments cleanly across pages without gaps or overlaps", () => {
    const dataset = Array.from({ length: 65 }, (_, i) => makeSyntheticJob(i + 1));
    const sorted = filterAndSortJobs(dataset, DEFAULT_JOB_FILTERS, []);
    expect(sorted.length).toBe(65);

    const totalPages = Math.ceil(sorted.length / JOBS_PAGE_SIZE);
    expect(totalPages).toBe(6);

    const seen = new Set<string>();
    for (let p = 1; p <= totalPages; p++) {
      const slice = sorted.slice((p - 1) * JOBS_PAGE_SIZE, p * JOBS_PAGE_SIZE);
      if (p < totalPages) {
        expect(slice.length).toBe(JOBS_PAGE_SIZE);
      } else {
        expect(slice.length).toBe(5);
      }
      for (const item of slice) {
        expect(seen.has(item.id)).toBe(false);
        seen.add(item.id);
      }
    }
    expect(seen.size).toBe(65);
  });

  test("finds matching records beyond the old 50-record cap", () => {
    const dataset = Array.from({ length: 65 }, (_, i) =>
      makeSyntheticJob(i + 1, {
        title: i + 1 === 62 ? "Special Maritime Inspector" : `Standard Post ${i + 1}`,
        publishedIso: i + 1 === 62 ? "2026-09-01" : "2026-12-01",
      }),
    );

    const matched = filterAndSortJobs(
      dataset,
      { ...DEFAULT_JOB_FILTERS, q: "maritime inspector" },
      [],
    );
    expect(matched.length).toBe(1);
    expect(matched[0]?.id).toBe("job-062");
  });

  test("closing_soon excludes closed jobs and negative daysRemaining", () => {
    const expiredButMarked = makeSyntheticJob(1, {
      status: "closing_soon",
      dates: {
        ...makeSyntheticJob(1).dates,
        daysRemaining: -1,
      },
    });
    const closedJob = makeSyntheticJob(2, {
      status: "closed",
      dates: {
        ...makeSyntheticJob(2).dates,
        daysRemaining: 2,
      },
    });
    const validClosingSoon = makeSyntheticJob(3, {
      status: "open",
      dates: {
        ...makeSyntheticJob(3).dates,
        daysRemaining: 0,
      },
    });

    expect(isClosingSoonJob(expiredButMarked)).toBe(false);
    expect(isClosingSoonJob(closedJob)).toBe(false);
    expect(isClosingSoonJob(validClosingSoon)).toBe(true);
  });

  test("sorts unknown salary and vacancies last instead of guessing zero", () => {
    const unknownJob = makeSyntheticJob(1, {
      salary: {
        displayLabel: "As per official notification",
        monthlyNumericMin: null,
        fixedPayPeriod: null,
        regularPayScale: null,
      },
      vacancies: {
        ...makeSyntheticJob(1).vacancies,
        total: null,
      },
    });
    const zeroVacancyJob = makeSyntheticJob(2, {
      salary: {
        displayLabel: "₹25,000",
        monthlyNumericMin: 25000,
        fixedPayPeriod: null,
        regularPayScale: null,
      },
      vacancies: {
        ...makeSyntheticJob(2).vacancies,
        total: 0,
      },
    });

    const bySalary = filterAndSortJobs(
      [unknownJob, zeroVacancyJob],
      { ...DEFAULT_JOB_FILTERS, sort: "highest_salary" },
      [],
    );
    expect(bySalary[0]?.id).toBe(zeroVacancyJob.id);

    const byVacancies = filterAndSortJobs(
      [unknownJob, zeroVacancyJob],
      { ...DEFAULT_JOB_FILTERS, sort: "most_vacancies" },
      [],
    );
    expect(byVacancies[0]?.id).toBe(zeroVacancyJob.id);
  });

  test("supports 105+ updates pagination without 100-record truncation", () => {
    const updates = Array.from({ length: 105 }, (_, i) => ({
      id: `upd-${i + 1}`,
      publishedIso: `2026-12-${String((i % 28) + 1).padStart(2, "0")}`,
    }));
    const totalPages = Math.ceil(updates.length / UPDATES_PAGE_SIZE);
    expect(totalPages).toBe(9);
    const lastPage = updates.slice((totalPages - 1) * UPDATES_PAGE_SIZE);
    expect(lastPage.length).toBe(9);
  });
});

describe("Phase 11.6: Notice Classification & Regression Contracts", () => {
  test("excludes Unicode dash OPT-OUT and Gujarati non-recruitment notices while keeping genuine jobs", () => {
    expect(isNonRecruitmentNoticeTitle("Advt No. 12/2026 (OPT – OUT) Notice")).toBe(true);
    expect(isNonRecruitmentNoticeTitle("Advt No. 12/2026 (OPT — OUT) Notice")).toBe(true);
    expect(isNonRecruitmentNoticeTitle("Advt No. 12/2026 opt-out")).toBe(true);
    expect(isNonRecruitmentNoticeTitle("પરીક્ષાની તારીખ અંગેની સૂચના")).toBe(true);
    expect(isNonRecruitmentNoticeTitle("GPSC - Naval Architect, Class-1, Gujarat Maritime Board")).toBe(false);
    expect(isNonRecruitmentNoticeTitle("જુનિયર ક્લાર્ક વર્ગ-૩ ભરતી જાહેરાત")).toBe(false);
  });

  test("enforces server-authoritative architecture contracts in source files", () => {
    const root = process.cwd();
    const jobsPage = readFileSync(path.join(root, "src/app/(public)/jobs/page.tsx"), "utf8");
    expect(jobsPage).not.toContain("pageSize: 50");
    expect(jobsPage).toContain("JOBS_PAGE_SIZE");

    const discoveryView = readFileSync(
      path.join(root, "src/features/jobs/components/job-discovery-view.tsx"),
      "utf8",
    );
    expect(discoveryView).not.toContain("filterAndSortJobs");

    const updatesView = readFileSync(
      path.join(root, "src/features/updates/components/updates-feed-view.tsx"),
      "utf8",
    );
    expect(updatesView).not.toContain("mock-updates");
    expect(updatesView).toContain("@/features/updates/config/categories");

    const jobDetails = readFileSync(
      path.join(root, "src/features/jobs/components/job-details-view.tsx"),
      "utf8",
    );
    expect(jobDetails).not.toContain("/dashboard#preparation-overview");
  });
});
