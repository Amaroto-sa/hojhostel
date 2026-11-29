import { prisma } from "@/lib/prisma";

export const LOYALTY_MIN_RENEWALS = 5;
export const LOYALTY_DISCOUNT_RATE = 0.03; // 3%

export function calculateStayPrice(
  weeklyPrice: number,
  duration: "DAILY" | "WEEKLY" | "MONTHLY",
  durationCount: number
): number {
  const count = Math.max(1, Number(durationCount) || 1);
  if (duration === "MONTHLY") return weeklyPrice * 4 * count;
  if (duration === "DAILY") return (weeklyPrice / 7) * count;
  return weeklyPrice * count;
}

export function applyLoyaltyDiscount(
  rawAmount: number,
  completedRenewalsCount: number
): {
  rawAmount: number;
  discountApplied: number;
  finalAmount: number;
  loyaltyEligible: boolean;
  discountPercent: number;
} {
  const roundedRaw = Math.round(rawAmount);
  const loyaltyEligible = completedRenewalsCount >= LOYALTY_MIN_RENEWALS;
  const discountApplied = loyaltyEligible
    ? Math.round(roundedRaw * LOYALTY_DISCOUNT_RATE)
    : 0;

  return {
    rawAmount: roundedRaw,
    discountApplied,
    finalAmount: Math.max(0, roundedRaw - discountApplied),
    loyaltyEligible,
    discountPercent: loyaltyEligible ? 3 : 0,
  };
}

export function normalizeDigits(phone: string): string {
  const d = String(phone || "").replace(/\D/g, "");
  if (d.startsWith("234") && d.length >= 13) return d.slice(3);
  if (d.startsWith("0") && d.length === 11) return d.slice(1);
  return d;
}

/**
 * Counts how many times a resident has extended/renewed across all matching
 * resident records (matched by residentId, normalized phone suffix, or email).
 */
export async function getResidentLoyaltyStats(params: {
  residentId?: string | null;
  phone?: string | null;
  email?: string | null;
}): Promise<{
  renewalCount: number;
  threshold: number;
  eligible: boolean;
  discountPercent: number;
}> {
  const { residentId, phone, email } = params;
  const orConditions: any[] = [];

  if (residentId) orConditions.push({ id: residentId });
  if (email && email.trim()) {
    orConditions.push({ email: { equals: email.trim(), mode: "insensitive" } });
  }
  if (phone && phone.trim()) {
    const suffix = normalizeDigits(phone).slice(-10);
    if (suffix.length >= 7) {
      orConditions.push({ phone: { endsWith: suffix } });
    }
  }

  if (orConditions.length === 0) {
    return {
      renewalCount: 0,
      threshold: LOYALTY_MIN_RENEWALS,
      eligible: false,
      discountPercent: 0,
    };
  }

  const matchingResidents = await prisma.resident.findMany({
    where: { OR: orConditions },
    select: {
      id: true,
      _count: { select: { renewals: true } },
    },
  });

  const renewalCount = matchingResidents.reduce((sum, r) => sum + r._count.renewals, 0);

  return {
    renewalCount,
    threshold: LOYALTY_MIN_RENEWALS,
    eligible: renewalCount >= LOYALTY_MIN_RENEWALS,
    discountPercent: renewalCount >= LOYALTY_MIN_RENEWALS ? 3 : 0,
  };
}
