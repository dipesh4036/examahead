import "server-only";
import { redirect } from "next/navigation";
import { auth } from "@/auth";
import { prisma } from "@/lib/db";
import { isDatabaseConfigured, getAdminEmails } from "@/lib/env";
import { sanitizeCallbackUrl } from "@/lib/security";
import type { OnboardingPayload, ProfileUpdatePayload } from "@/features/onboarding/schema";

export interface ShellCapabilities {
  authenticated: boolean;
  onboardingCompleted: boolean;
  isAdmin: boolean;
  userName: string | null;
  userEmail: string | null;
}

export interface AuthenticatedSessionUser {
  id: string;
  name: string | null;
  email: string | null;
  image: string | null;
  onboardingCompleted: boolean;
}

/**
 * Safely returns the current session user or null if unauthenticated.
 */
export async function getOptionalSessionUser(): Promise<AuthenticatedSessionUser | null> {
  try {
    const session = await auth();
    if (!session?.user?.id) return null;
    return {
      id: session.user.id,
      name: session.user.name ?? null,
      email: session.user.email ?? null,
      image: session.user.image ?? null,
      onboardingCompleted: Boolean(session.user.onboardingCompleted),
    };
  } catch {
    return null;
  }
}

/**
 * Enforces server-side authentication on private routes.
 * Redirects unauthenticated users to /login with a sanitized callbackUrl.
 */
export async function requireAuthenticatedUser(
  callbackPath: string = "/dashboard"
): Promise<AuthenticatedSessionUser> {
  const user = await getOptionalSessionUser();
  if (!user) {
    const safeNext = sanitizeCallbackUrl(callbackPath, "/dashboard");
    redirect(`/login?callbackUrl=${encodeURIComponent(safeNext)}`);
  }
  return user;
}

/**
 * Enforces both authentication and completed onboarding for workspace/dashboard routes.
 */
export async function requireOnboardedUser(
  callbackPath: string = "/dashboard"
): Promise<AuthenticatedSessionUser> {
  const user = await requireAuthenticatedUser(callbackPath);
  if (!user.onboardingCompleted) {
    redirect("/onboarding");
  }
  return user;
}

/**
 * Enforces admin-only access for internal monitoring routes.
 */
export async function requireAdminUser(
  callbackPath: string = "/admin/data-health"
): Promise<AuthenticatedSessionUser> {
  const user = await requireAuthenticatedUser(callbackPath);
  const adminEmails = getAdminEmails();
  const isEmailAdmin =
    user.email !== null && adminEmails.includes(user.email.toLowerCase());

  if (isDatabaseConfigured()) {
    const dbUser = await prisma.user.findUnique({
      where: { id: user.id },
      select: { role: true },
    });
    if (dbUser?.role !== "admin" && !isEmailAdmin) {
      redirect("/dashboard");
    }
  } else if (!isEmailAdmin) {
    redirect("/dashboard");
  }

  return user;
}

/**
 * Derives read-only UI shell capabilities strictly from the verified server session and DB role.
 * Never used as a substitute for route/API authorization checks.
 */
export async function getShellCapabilities(): Promise<ShellCapabilities> {
  const user = await getOptionalSessionUser();
  if (!user) {
    return {
      authenticated: false,
      onboardingCompleted: false,
      isAdmin: false,
      userName: null,
      userEmail: null,
    };
  }

  const adminEmails = getAdminEmails();
  let isAdmin =
    user.email !== null && adminEmails.includes(user.email.toLowerCase());

  if (!isAdmin && isDatabaseConfigured()) {
    try {
      const dbUser = await prisma.user.findUnique({
        where: { id: user.id },
        select: { role: true },
      });
      isAdmin = dbUser?.role === "admin";
    } catch {
      isAdmin = false;
    }
  }

  return {
    authenticated: true,
    onboardingCompleted: user.onboardingCompleted,
    isAdmin,
    userName: user.name,
    userEmail: user.email,
  };
}

/**
 * Fetches strictly the authenticated user's own CandidateProfile and UserPreferences.
 * Enforces user-level data isolation via `where: { userId }`.
 */
export async function getCurrentCandidateProfile(userId: string) {
  if (!isDatabaseConfigured()) return null;

  return prisma.candidateProfile.findUnique({
    where: { userId },
    include: {
      educations: true,
      workExperiences: true,
      certifications: true,
      user: {
        select: {
          id: true,
          name: true,
          email: true,
          image: true,
          onboardingCompleted: true,
          preferences: true,
        },
      },
    },
  });
}

/**
 * Atomically persists onboarding/profile data for the authenticated user only.
 */
export async function upsertCandidateProfileForUser(
  userId: string,
  data: OnboardingPayload | ProfileUpdatePayload
) {
  if (!isDatabaseConfigured()) {
    throw new Error("DATABASE_NOT_CONFIGURED");
  }

  return prisma.$transaction(async (tx) => {
    const existing = await tx.candidateProfile.findUnique({
      where: { userId },
      select: { id: true },
    });

    const profile = existing
      ? await tx.candidateProfile.update({
          where: { userId },
          data: {
            fullName: data.fullName,
            dateOfBirth: data.dateOfBirth || null,
            gender: data.gender || null,
            reservationCategory: data.reservationCategory,
            gujaratDomicile: data.gujaratDomicile,
            computerQualification: data.computerQualification || null,
            languages: data.languages || null,
          },
        })
      : await tx.candidateProfile.create({
          data: {
            userId,
            fullName: data.fullName,
            dateOfBirth: data.dateOfBirth || null,
            gender: data.gender || null,
            reservationCategory: data.reservationCategory,
            gujaratDomicile: data.gujaratDomicile,
            computerQualification: data.computerQualification || null,
            languages: data.languages || null,
          },
        });

    await tx.education.deleteMany({ where: { profileId: profile.id } });
    if (data.educations.length > 0) {
      await tx.education.createMany({
        data: data.educations.map((ed) => ({
          profileId: profile.id,
          level: ed.level,
          degree: ed.degree,
          specialization: ed.specialization || null,
          passingYear: ed.passingYear || null,
        })),
      });
    }

    await tx.workExperience.deleteMany({ where: { profileId: profile.id } });
    if (data.workExperiences.length > 0) {
      await tx.workExperience.createMany({
        data: data.workExperiences.map((wx) => ({
          profileId: profile.id,
          role: wx.role,
          organization: wx.organization || null,
          years: wx.years ?? null,
          isCurrent: wx.isCurrent,
        })),
      });
    }

    await tx.certification.deleteMany({ where: { profileId: profile.id } });
    if (data.certifications.length > 0) {
      await tx.certification.createMany({
        data: data.certifications.map((cert) => ({
          profileId: profile.id,
          name: cert.name,
          issuer: cert.issuer || null,
          year: cert.year || null,
        })),
      });
    }

    await tx.userPreferences.upsert({
      where: { userId },
      create: {
        userId,
        preferredAuthorities: data.preferredAuthorities,
        examCategories: data.examCategories,
        jobClasses: data.jobClasses,
        preferredLocations: data.preferredLocations,
      },
      update: {
        preferredAuthorities: data.preferredAuthorities,
        examCategories: data.examCategories,
        jobClasses: data.jobClasses,
        preferredLocations: data.preferredLocations,
      },
    });

    await tx.user.update({
      where: { id: userId },
      data: {
        name: data.fullName,
        onboardingCompleted: true,
      },
    });

    return profile;
  });
}

/**
 * Exports all personal data held for the authenticated user (DPDP Act Section 11).
 */
export async function exportUserPersonalData(userId: string) {
  if (!isDatabaseConfigured()) {
    throw new Error("DATABASE_NOT_CONFIGURED");
  }

  const [
    user,
    profile,
    preferences,
    applications,
    savedResources,
    trackedExams,
    notificationPreference,
    userNotifications,
    topicProgress,
    documentChecklists,
    pushSubscriptions,
  ] = await Promise.all([
    prisma.user.findUnique({
      where: { id: userId },
      select: {
        id: true,
        name: true,
        email: true,
        image: true,
        role: true,
        onboardingCompleted: true,
        createdAt: true,
        updatedAt: true,
      },
    }),
    prisma.candidateProfile.findUnique({
      where: { userId },
      include: {
        educations: true,
        workExperiences: true,
        certifications: true,
      },
    }),
    prisma.userPreferences.findUnique({ where: { userId } }),
    prisma.userApplication.findMany({
      where: { userId },
      include: { history: true },
    }),
    prisma.savedResource.findMany({ where: { userId } }),
    prisma.trackedExam.findMany({ where: { userId } }),
    prisma.notificationPreference.findUnique({ where: { userId } }),
    prisma.userNotification.findMany({ where: { userId } }),
    prisma.topicProgress.findMany({ where: { userId } }),
    prisma.documentChecklist.findMany({ where: { userId } }),
    prisma.pushSubscription.findMany({
      where: { userId },
      select: {
        id: true,
        language: true,
        boards: true,
        newRecruitments: true,
        appDeadlines: true,
        examReminders: true,
        callLettersAndResults: true,
        dateChanges: true,
        active: true,
        createdAt: true,
      },
    }),
  ]);

  return {
    exportedAt: new Date().toISOString(),
    user,
    profile,
    preferences,
    applications,
    savedResources,
    trackedExams,
    notificationPreference,
    userNotifications,
    topicProgress,
    documentChecklists,
    pushSubscriptions,
  };
}

/**
 * Withdraws eligibility/personalization consent and clears optional profile attributes.
 */
export async function withdrawUserConsent(userId: string) {
  if (!isDatabaseConfigured()) {
    throw new Error("DATABASE_NOT_CONFIGURED");
  }

  return prisma.$transaction(async (tx) => {
    const profile = await tx.candidateProfile.findUnique({
      where: { userId },
      select: { id: true },
    });

    if (profile) {
      await tx.education.deleteMany({ where: { profileId: profile.id } });
      await tx.workExperience.deleteMany({ where: { profileId: profile.id } });
      await tx.certification.deleteMany({ where: { profileId: profile.id } });
      await tx.candidateProfile.delete({ where: { userId } });
    }

    await tx.user.update({
      where: { id: userId },
      data: { onboardingCompleted: false },
    });

    return { withdrawnAt: new Date().toISOString() };
  });
}

/**
 * Permanently deletes the authenticated user's account and cascading personal data.
 */
export async function deleteUserAccount(userId: string) {
  if (!isDatabaseConfigured()) {
    throw new Error("DATABASE_NOT_CONFIGURED");
  }

  return prisma.$transaction(async (tx) => {
    await tx.pushSubscription.deleteMany({ where: { userId } });
    await tx.materialReport.deleteMany({ where: { reporterId: userId } });
    await tx.materialUploadReservation.deleteMany({ where: { ownerId: userId } });
    await tx.communityMaterial.deleteMany({ where: { uploaderId: userId } });
    await tx.session.deleteMany({ where: { userId } });
    await tx.account.deleteMany({ where: { userId } });
    await tx.user.delete({ where: { id: userId } });
    return { deletedAt: new Date().toISOString() };
  });
}
