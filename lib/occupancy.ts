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

export function deriveListingStatus(
  occupied: number,
  capacity: number
): "AVAILABLE" | "LIMITED" | "OCCUPIED" {
  if (occupied <= 0) return "AVAILABLE";
  return occupied >= capacity ? "OCCUPIED" : "LIMITED";
}

/**
 * Recomputes a listing's `occupied` count and `status` from live ACTIVE/OVERDUE
 * residents while preserving `MAINTENANCE` status if set by admin.
 */
export async function syncListingOccupancy(listingId: string | null | undefined) {
  if (!listingId) return;

  const [activeCount, listing] = await Promise.all([
    prisma.resident.count({
      where: {
        listingId,
        status: { in: [...ACTIVE_STATUSES] },
      },
    }),
    prisma.listing.findUnique({
      where: { id: listingId },
      select: { capacity: true, status: true },
    }),
  ]);

  if (!listing) return;

  const nextStatus =
    listing.status === "MAINTENANCE"
      ? "MAINTENANCE"
      : deriveListingStatus(activeCount, listing.capacity);

  await prisma.listing.update({
    where: { id: listingId },
    data: {
      occupied: activeCount,
      status: nextStatus,
    },
  });
}

/**
 * Recomputes a room's OCCUPIED/VACANT status from live ACTIVE/OVERDUE residents
 * while preserving `MAINTENANCE`.
 */
export async function syncRoomOccupancy(roomId: string | null | undefined) {
  if (!roomId) return;

  const room = await prisma.room.findUnique({
    where: { id: roomId },
    select: { status: true },
  });
  if (!room || room.status === "MAINTENANCE") return;

  const activeInRoom = await prisma.resident.count({
    where: {
      roomId,
      status: { in: [...ACTIVE_STATUSES] },
    },
  });

  await prisma.room.update({
    where: { id: roomId },
    data: { status: activeInRoom > 0 ? "OCCUPIED" : "VACANT" },
  });
}
