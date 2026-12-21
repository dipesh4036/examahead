import { describe, expect, it } from "bun:test";
import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { GET as getDashboardList } from "@/app/api/dashboard/recruitments/route";
import { GET as getDashboardDetail } from "@/app/api/dashboard/recruitments/[slug]/route";
import { RecruitmentDetailPanel } from "@/features/dashboard/components/recruitment-detail-panel";
import type { Recruitment } from "@/features/jobs/types";

const MOCK_DETAIL: Recruitment = {
  id: "rec-1",
  slug: "gpsc-civil-2026",
  title: "Assistant Engineer (Civil), Class-2",
  titleGu: "મદદનીશ ઈજનેર (સિવિલ), વર્ગ-૨",
  authority: "Gujarat Public Service Commission",
  authorityShort: "GPSC",
  department: "Narmada & Water Resources",
  departmentGu: "નર્મદા અને જળ સંપત્તિ",
  adNumber: "GPSC/2026/12",
  jobClass: 2,
  employmentType: "permanent",
  status: "open",
  verificationStatus: "verified",
  sourceUrl: "https://gpsc-ojas.gujarat.gov.in/",
  pdfPageEvidence: null,
  publishedIso: "2026-12-18",
  description: "Official recruitment notice.",
  descriptionGu: "સત્તાવાર ભરતી જાહેરાત.",
  qualificationShort: "B.E. / B.Tech (Civil)",
  qualificationShortGu: "B.E. / B.Tech (Civil)",
  qualificationCategory: "engineering",
  experienceRequiredFlag: false,
  vacancies: {
    total: 42,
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
    displayLabel: "As per official notification",
    monthlyNumericMin: null,
    fixedPayPeriod: null,
    regularPayScale: null,
  },
  fees: {
    generalFee: "Refer official notification",
    reservedFee: "Refer official notification",
    refundPolicy: "As per authority rules",
  },
  eligibility: {
    overallStatus: "needs_verification",
    educationSummary: "B.E. / B.Tech (Civil)",
    educationSummaryGu: "B.E. / B.Tech (Civil)",
    ageMin: null,
    ageMaxGeneral: null,
    ageRelaxationNote: "As per official notification",
    ageRelaxationNoteGu: "સત્તાવાર જાહેરાત મુજબ",
    experienceRequired: null,
    computerLanguageReq: null,
    physicalMedicalReq: null,
    checks: [],
  },
  dates: {
    applicationStart: { label: null, certainty: "unannounced" },
    applicationDeadline: { label: "07 Jan 2027", certainty: "confirmed" },
    applicationDeadlineIso: "2027-01-07",
    daysRemaining: 5,
    feeDeadline: { label: null, certainty: "unannounced" },
    admitCardDate: { label: null, certainty: "unannounced" },
    examDate: { label: null, certainty: "unannounced" },
    resultDate: { label: null, certainty: "unannounced" },
  },
  selectionStages: ["Prelims", "Mains", "Interview"],
  examPattern: [],
  syllabusTopics: [],
  pyqReference: null,
  requiredChecklist: [],
  documents: [],
  updates: [],
};

describe("Phase 13.4: D+++ Dashboard APIs & Detail Panel Contracts", () => {
  it("renders RecruitmentDetailPanel cleanly with contextual fallbacks and zero fabricated numbers", () => {
    const html = renderToStaticMarkup(
      createElement(RecruitmentDetailPanel, {
        recruitment: MOCK_DETAIL,
        loading: false,
        error: null,
        onRetry: () => {},
        isSaved: false,
        isSaving: false,
        saveError: null,
        onToggleSave: () => {},
        onDismissSaveError: () => {},
      })
    );
    expect(html).toContain("Assistant Engineer (Civil), Class-2");
    expect(html).toContain("42 vacancies");
    expect(html).toContain("5 days left");
    expect(html).toContain("Not announced");
    expect(html).toContain("Not specified in notification");
    expect(html).toContain("Prelims → Mains → Interview");
    expect(html).toContain("Apply on official website");
    expect(html).not.toContain("NaN");
    expect(html).not.toContain("undefined");
  });

  it("rejects invalid dashboard list query params with 400 and returns unauthenticated for saved tab", async () => {
    const badRes = await getDashboardList(
      new Request("http://localhost:3000/api/dashboard/recruitments?tab=invalid")
    );
    expect(badRes.status).toBe(400);

    const savedRes = await getDashboardList(
      new Request("http://localhost:3000/api/dashboard/recruitments?tab=saved")
    );
    expect(savedRes.status).toBe(200);
    const body = (await savedRes.json()) as { status: string; items: unknown[] };
    expect(body.status).toBe("unauthenticated");
    expect(body.items).toEqual([]);
  });

  it("returns 404 for unknown recruitment slug on detail endpoint", async () => {
    const res = await getDashboardDetail(
      new Request("http://localhost:3000/api/dashboard/recruitments/non-existent-slug-999"),
      { params: Promise.resolve({ slug: "non-existent-slug-999" }) }
    );
    expect(res.status).toBe(404);
  });
});
