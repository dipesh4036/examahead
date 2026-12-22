import { prisma } from "@/lib/db";
import { isDatabaseConfigured } from "@/lib/env";
import { isSourceRestrictedFromPublicApi } from "@/server/compliance/source-registry";
import {
  queueNotificationEvent,
  type PushNotificationCategory,
} from "@/server/notifications/web-push";
import { isEmergencyUnpublished } from "@/server/repositories/recruitment-repository";

export interface WorkspaceRemindersResult {
  evaluatedRecruitments: number;
  queuedCount: number;
  duplicateCount: number;
  suppressedCount: number;
  createdUserNotifications: number;
}

interface ReminderCandidate {
  category: PushNotificationCategory;
  dateIso: string;
  title: string;
  titleGu: string | null;
  body: string;
  bodyGu: string | null;
  userNotificationCategory: string;
}

const UPCOMING_WINDOW_DAYS = 14;
const RECENT_UPDATE_WINDOW_DAYS = 14;

function toIstDateIso(date: Date): string {
  return new Intl.DateTimeFormat("en-CA", {
    timeZone: "Asia/Kolkata",
  }).format(date);
}

function addDaysToIso(dateIso: string, days: number): string {
  const [y, m, d] = dateIso.split("-").map(Number);
  const dt = new Date(Date.UTC(y, m - 1, d + days));
  return dt.toISOString().slice(0, 10);
}

export async function queueWorkspaceRemindersForUser(
  userId: string
): Promise<WorkspaceRemindersResult> {
  if (!userId || !isDatabaseConfigured()) {
    return {
      evaluatedRecruitments: 0,
      queuedCount: 0,
      duplicateCount: 0,
      suppressedCount: 0,
      createdUserNotifications: 0,
    };
  }

  const [trackedExams, savedJobs, applications, preferences, existingNotifications] =
    await Promise.all([
      prisma.trackedExam.findMany({
        where: { userId },
        select: { recruitmentId: true },
      }),
      prisma.savedResource.findMany({
        where: { userId, resourceType: "job" },
        select: { resourceId: true },
      }),
      prisma.userApplication.findMany({
        where: { userId },
        select: { recruitmentId: true },
      }),
      prisma.notificationPreference.findUnique({
        where: { userId },
      }),
      prisma.userNotification.findMany({
        where: { userId },
        select: { category: true, recruitmentSlug: true, title: true },
        take: 200,
      }),
    ]);

  const recruitmentIds = Array.from(
    new Set([
      ...trackedExams.map((t) => t.recruitmentId),
      ...savedJobs.map((s) => s.resourceId),
      ...applications.map((a) => a.recruitmentId),
    ])
  );

  if (recruitmentIds.length === 0) {
    return {
      evaluatedRecruitments: 0,
      queuedCount: 0,
      duplicateCount: 0,
      suppressedCount: 0,
      createdUserNotifications: 0,
    };
  }

  const now = new Date();
  const todayIso = toIstDateIso(now);
  const windowEndIso = addDaysToIso(todayIso, UPCOMING_WINDOW_DAYS);
  const recentCutoff = new Date(
    now.getTime() - RECENT_UPDATE_WINDOW_DAYS * 24 * 60 * 60 * 1000
  );

  const prefs = {
    appDeadlines: preferences?.appDeadlines ?? true,
    feeDeadlines: preferences?.feeDeadlines ?? true,
    admitCards: preferences?.admitCards ?? true,
    results: preferences?.results ?? true,
    corrigenda: preferences?.corrigenda ?? true,
    examSchedules: preferences?.examSchedules ?? true,
  };

  const recruitments = await prisma.recruitment.findMany({
    where: { id: { in: recruitmentIds } },
    include: {
      authority: true,
      importantDates: true,
      calendarEvents: {
        where: {
          dateIso: { gte: todayIso, lte: windowEndIso },
          status: { not: "cancelled" },
        },
      },
      updates: {
        where: { publishedAt: { gte: recentCutoff } },
        include: { authority: true },
        orderBy: { publishedAt: "desc" },
        take: 10,
      },
      results: {
        where: { publishedAt: { gte: recentCutoff } },
        orderBy: { publishedAt: "desc" },
        take: 5,
      },
    },
  });

  const existingNotifKeys = new Set(
    existingNotifications.map(
      (n) => `${n.category}::${n.recruitmentSlug ?? ""}::${n.title}`
    )
  );

  let evaluatedRecruitments = 0;
  let queuedCount = 0;
  let duplicateCount = 0;
  let suppressedCount = 0;
  let createdUserNotifications = 0;

  for (const rec of recruitments) {
    const authorityCode = rec.authority?.code ?? "";
    const unpublished = isEmergencyUnpublished(rec.fieldEvidenceJson);
    if (unpublished || isSourceRestrictedFromPublicApi(authorityCode)) {
      suppressedCount += 1;
      continue;
    }

    evaluatedRecruitments += 1;
    const candidates: ReminderCandidate[] = [];
    const targetUrl = `/jobs/${rec.slug}`;

    for (const d of rec.importantDates) {
      if (!d.dateIso || d.dateIso < todayIso || d.dateIso > windowEndIso) {
        continue;
      }

      if (d.kind === "application_close" && prefs.appDeadlines) {
        candidates.push({
          category: "app_deadline",
          dateIso: d.dateIso,
          title: `Application deadline: ${rec.title}`,
          titleGu: rec.titleGu ? `અરજીની છેલ્લી તારીખ: ${rec.titleGu}` : null,
          body: `${authorityCode} application closes on ${d.dateIso}.`,
          bodyGu: `${authorityCode} અરજીની છેલ્લી તારીખ ${d.dateIso} છે.`,
          userNotificationCategory: "app_deadline",
        });
      } else if (
        (d.kind === "fee_deadline" || d.kind === "fee_last_date") &&
        prefs.feeDeadlines
      ) {
        candidates.push({
          category: "app_deadline",
          dateIso: d.dateIso,
          title: `Fee payment deadline: ${rec.title}`,
          titleGu: rec.titleGu ? `ફી ભરવાની છેલ્લી તારીખ: ${rec.titleGu}` : null,
          body: `${authorityCode} fee payment deadline is ${d.dateIso}.`,
          bodyGu: `${authorityCode} ફી ભરવાની છેલ્લી તારીખ ${d.dateIso} છે.`,
          userNotificationCategory: "fee_deadline",
        });
      } else if (
        (d.kind === "exam_date" || d.kind === "exam") &&
        prefs.examSchedules
      ) {
        candidates.push({
          category: "exam_reminder",
          dateIso: d.dateIso,
          title: `Upcoming exam: ${rec.title}`,
          titleGu: rec.titleGu ? `આગામી પરીક્ષા: ${rec.titleGu}` : null,
          body: `${authorityCode} exam scheduled on ${d.dateIso}.`,
          bodyGu: `${authorityCode} પરીક્ષાની તારીખ ${d.dateIso} છે.`,
          userNotificationCategory: "exam_schedule",
        });
      }
    }

    for (const ev of rec.calendarEvents) {
      if (
        (ev.eventType === "exam" || ev.eventType === "exam_date") &&
        prefs.examSchedules
      ) {
        candidates.push({
          category: "exam_reminder",
          dateIso: ev.dateIso,
          title: `Exam scheduled: ${ev.title}`,
          titleGu: ev.titleGu ?? null,
          body: `${authorityCode} exam scheduled on ${ev.dateIso}.`,
          bodyGu: `${authorityCode} પરીક્ષા ${ev.dateIso} ના રોજ છે.`,
          userNotificationCategory: "exam_schedule",
        });
      } else if (
        (ev.eventType === "admit_card" || ev.eventType === "call_letter") &&
        prefs.admitCards
      ) {
        candidates.push({
          category: "call_letter_result",
          dateIso: ev.dateIso,
          title: `Call letter update: ${ev.title}`,
          titleGu: ev.titleGu ?? null,
          body: `${authorityCode} call letter event on ${ev.dateIso}.`,
          bodyGu: `${authorityCode} કોલ લેટર અપડેટ (${ev.dateIso}).`,
          userNotificationCategory: "admit_card",
        });
      } else if (ev.eventType === "result" && prefs.results) {
        candidates.push({
          category: "call_letter_result",
          dateIso: ev.dateIso,
          title: `Result update: ${ev.title}`,
          titleGu: ev.titleGu ?? null,
          body: `${authorityCode} result event on ${ev.dateIso}.`,
          bodyGu: `${authorityCode} પરિણામ અપડેટ (${ev.dateIso}).`,
          userNotificationCategory: "result",
        });
      }
    }

    for (const upd of rec.updates) {
      const updAuthority = upd.authority?.code ?? authorityCode;
      if (isSourceRestrictedFromPublicApi(updAuthority)) {
        continue;
      }

      const dateIso = toIstDateIso(upd.publishedAt);
      if (
        (upd.category === "admit-cards" ||
          upd.category === "admit_card" ||
          upd.category === "call_letter") &&
        prefs.admitCards
      ) {
        candidates.push({
          category: "call_letter_result",
          dateIso,
          title: `Call letter: ${upd.title}`,
          titleGu: upd.titleGu ?? null,
          body: `${authorityCode} published a call letter update for ${rec.title}.`,
          bodyGu: `${authorityCode} દ્વારા કોલ લેટર અપડેટ જાહેર કરવામાં આવ્યું છે.`,
          userNotificationCategory: "admit_card",
        });
      } else if (
        (upd.category === "results" || upd.category === "result") &&
        prefs.results
      ) {
        candidates.push({
          category: "call_letter_result",
          dateIso,
          title: `Result published: ${upd.title}`,
          titleGu: upd.titleGu ?? null,
          body: `${authorityCode} published a result update for ${rec.title}.`,
          bodyGu: `${authorityCode} દ્વારા પરિણામ જાહેર કરવામાં આવ્યું છે.`,
          userNotificationCategory: "result",
        });
      } else if (
        (upd.category === "corrigendum" || upd.category === "corrigenda") &&
        prefs.corrigenda
      ) {
        candidates.push({
          category: "date_change",
          dateIso,
          title: `Corrigendum: ${upd.title}`,
          titleGu: upd.titleGu ?? null,
          body: `${authorityCode} issued a corrigendum for ${rec.title}.`,
          bodyGu: `${authorityCode} દ્વારા સુધારો જાહેર કરવામાં આવ્યો છે.`,
          userNotificationCategory: "corrigendum",
        });
      }
    }

    if (prefs.results) {
      for (const res of rec.results) {
        const dateIso = toIstDateIso(res.publishedAt);
        candidates.push({
          category: "call_letter_result",
          dateIso,
          title: `Result published: ${res.title}`,
          titleGu: null,
          body: `${authorityCode} published a result for ${rec.title}.`,
          bodyGu: `${authorityCode} દ્વારા પરિણામ જાહેર કરવામાં આવ્યું છે.`,
          userNotificationCategory: "result",
        });
      }
    }

    for (const candidate of candidates) {
      const dedupKey = `workspace:${userId}:${rec.id}:${candidate.category}:${candidate.dateIso}`;
      const queueRes = await queueNotificationEvent({
        dedupKey,
        category: candidate.category,
        authorityCode,
        title: candidate.title,
        titleGu: candidate.titleGu,
        body: candidate.body,
        bodyGu: candidate.bodyGu,
        targetUrl,
        isUnpublished: unpublished,
      });

      if (queueRes.queued) {
        queuedCount += 1;
      } else if (queueRes.duplicate) {
        duplicateCount += 1;
      } else if (queueRes.suppressed) {
        suppressedCount += 1;
        continue;
      }

      const clippedTitle = candidate.title.slice(0, 140);
      const clippedTitleGu = candidate.titleGu?.slice(0, 140) ?? null;
      const notifKey = `${candidate.userNotificationCategory}::${rec.slug}::${clippedTitle}`;
      if (!existingNotifKeys.has(notifKey)) {
        await prisma.userNotification.create({
          data: {
            userId,
            category: candidate.userNotificationCategory,
            title: clippedTitle,
            titleGu: clippedTitleGu,
            recruitmentSlug: rec.slug,
            unread: true,
          },
        });
        existingNotifKeys.add(notifKey);
        createdUserNotifications += 1;
      }
    }
  }

  return {
    evaluatedRecruitments,
    queuedCount,
    duplicateCount,
    suppressedCount,
    createdUserNotifications,
  };
}
