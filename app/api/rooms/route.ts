import { NextResponse } from "next/server";
import { getServerSession } from "next-auth/next";
import { authOptions } from "@/lib/auth";
import { prisma } from "@/lib/prisma";

export async function GET(request: Request) {
  try {
    const session = await getServerSession(authOptions);
    const isAdmin = session?.user?.role === "ADMIN" || session?.user?.role === "SUPER_ADMIN";
    const { searchParams } = new URL(request.url);
    const listingId = searchParams.get("listingId");

    const rooms = await prisma.room.findMany({
      where: listingId ? { listingId } : undefined,
      include: {
        listing: { include: { house: true } },
        residents: isAdmin
          ? {
              where: { status: { in: ["ACTIVE", "OVERDUE"] } },
              select: { id: true, name: true, phone: true, dueDate: true, status: true },
            }
          : {
              where: { status: { in: ["ACTIVE", "OVERDUE"] } },
              select: { id: true },
            },
      },
      orderBy: [{ listingId: "asc" }, { roomNumber: "asc" }],
    });

    // Self-heal room status from active/overdue resident assignment (unless in MAINTENANCE)
    const syncedRooms = await Promise.all(
      rooms.map(async (room) => {
        if (room.status !== "MAINTENANCE") {
          const expectedStatus = room.residents.length > 0 ? "OCCUPIED" : "VACANT";
          if (room.status !== expectedStatus) {
            await prisma.room.update({
              where: { id: room.id },
              data: { status: expectedStatus },
            });
            room.status = expectedStatus;
          }
        }

        if (!isAdmin) {
          return {
            id: room.id,
            listingId: room.listingId,
            roomNumber: room.roomNumber,
            label: room.label,
            status: room.status,
          };
        }

        return room;
      })
    );

    return NextResponse.json(syncedRooms);
  } catch (error) {
    console.error("[Rooms GET] Error:", error);
    return NextResponse.json({ error: "Internal server error" }, { status: 500 });
  }
}

export async function POST(request: Request) {
  try {
    const session = await getServerSession(authOptions);
    if (!session || (session.user.role !== "ADMIN" && session.user.role !== "SUPER_ADMIN")) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 403 });
    }

    const body = await request.json();
    const { listingId, roomNumber, label, bulkCount, prefix, startNumber } = body;

    if (!listingId) {
      return NextResponse.json({ error: "Listing ID is required" }, { status: 400 });
    }

    const listing = await prisma.listing.findUnique({ where: { id: listingId } });
    if (!listing) {
      return NextResponse.json({ error: "Listing not found" }, { status: 404 });
    }

    // Bulk creation (e.g., Room 1 .. Room 7 or Bed 1 .. Bed 4)
    if (bulkCount && Number(bulkCount) > 0) {
      const count = Math.min(50, Math.max(1, Number(bulkCount)));
      const start = Math.max(1, Number(startNumber) || 1);
      const labelPrefix = String(prefix || "Room ").trimEnd();
      const createdRooms = [];

      for (let i = 0; i < count; i++) {
        const numStr = `${labelPrefix} ${start + i}`.trim();
        const existing = await prisma.room.findUnique({
          where: { listingId_roomNumber: { listingId, roomNumber: numStr } },
        });
        if (!existing) {
          const room = await prisma.room.create({
            data: {
              listingId,
              roomNumber: numStr,
              label: label || null,
              status: "VACANT",
            },
          });
          createdRooms.push(room);
        }
      }

      return NextResponse.json({ created: createdRooms.length, rooms: createdRooms }, { status: 201 });
    }

    if (!String(roomNumber || "").trim()) {
      return NextResponse.json({ error: "Room number/label is required" }, { status: 400 });
    }

    const room = await prisma.room.create({
      data: {
        listingId,
        roomNumber: String(roomNumber).trim(),
        label: label ? String(label).trim() : null,
        status: "VACANT",
      },
    });

    return NextResponse.json(room, { status: 201 });
  } catch (error: any) {
    if (error?.code === "P2002") {
      return NextResponse.json({ error: "That room number already exists in this listing." }, { status: 409 });
    }
    console.error("[Rooms POST] Error:", error);
    return NextResponse.json({ error: "Internal server error" }, { status: 500 });
  }
}
