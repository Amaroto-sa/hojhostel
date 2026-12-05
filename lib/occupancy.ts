import { prisma } from "@/lib/prisma";

/**
 * Single source of truth for occupancy.
 * Occupancy is ALWAYS derived from active residents (ACTIVE / OVERDUE), never from
 * a stored counter, so the public availability page, the admin dashboard and the
 * booking capacity check can never drift apart.
 */
const ACTIVE_STATUSES = ["ACTIVE", "OVERDUE"] as const;

export async function getActiveCounts() {
  const [byListingRows, byRoomRows] = await Promise.all([
    prisma.resident.groupBy({
      by: ["listingId"],
      where: { status: { in: [...ACTIVE_STATUSES] } },
      _count: { id: true },
    }),
    prisma.resident.groupBy({
      by: ["roomId"],
      where: { status: { in: [...ACTIVE_STATUSES] }, roomId: { not: null } },
      _count: { id: true },
    }),
  ]);

  const byListing = new Map<string, number>();
  byListingRows.forEach((r) => {
    if (r.listingId) byListing.set(r.listingId, r._count.id);
  });

  const byRoom = new Map<string, number>();
  byRoomRows.forEach((r) => {
    if (r.roomId) byRoom.set(r.roomId, r._count.id);
  });

  return { byListing, byRoom };
}

export function deriveListingStatus(occupied: number, capacity: number): "AVAILABLE" | "LIMITED" | "OCCUPIED" {
  if (occupied <= 0) return "AVAILABLE";
  return occupied >= capacity ? "OCCUPIED" : "LIMITED";
}
