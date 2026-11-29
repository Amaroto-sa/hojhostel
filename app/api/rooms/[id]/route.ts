import { NextResponse } from "next/server";
import { getServerSession } from "next-auth/next";
import { authOptions } from "@/lib/auth";
import { prisma } from "@/lib/prisma";

export async function PATCH(
  request: Request,
  { params }: { params: { id: string } }
) {
  try {
    const session = await getServerSession(authOptions);
    if (!session || (session.user.role !== "ADMIN" && session.user.role !== "SUPER_ADMIN")) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 403 });
    }

    const body = await request.json();
    const { roomNumber, label, status, residentId } = body;

    const existing = await prisma.room.findUnique({ where: { id: params.id } });
    if (!existing) {
      return NextResponse.json({ error: "Room not found" }, { status: 404 });
    }

    // Assign or unassign resident if residentId key is explicitly sent
    if (residentId !== undefined) {
      // Clear any previous resident currently occupying this room
      await prisma.resident.updateMany({
        where: { roomId: params.id, status: { in: ["ACTIVE", "OVERDUE"] } },
        data: { roomId: null },
      });

      if (residentId) {
        // Assign new resident to this room (and free their previous room if any)
        const targetResident = await prisma.resident.findUnique({ where: { id: residentId } });
        if (targetResident?.roomId && targetResident.roomId !== params.id) {
          const oldRoomActive = await prisma.resident.count({
            where: {
              roomId: targetResident.roomId,
              status: { in: ["ACTIVE", "OVERDUE"] },
              id: { not: residentId },
            },
          });
          await prisma.room.update({
            where: { id: targetResident.roomId },
            data: { status: oldRoomActive > 0 ? "OCCUPIED" : "VACANT" },
          });
        }

        await prisma.resident.update({
          where: { id: residentId },
          data: { roomId: params.id },
        });
      }
    }

    const activeCount = await prisma.resident.count({
      where: { roomId: params.id, status: { in: ["ACTIVE", "OVERDUE"] } },
    });

    let nextStatus = status || existing.status;
    if (residentId !== undefined && nextStatus !== "MAINTENANCE") {
      nextStatus = activeCount > 0 ? "OCCUPIED" : "VACANT";
    }

    const updated = await prisma.room.update({
      where: { id: params.id },
      data: {
        roomNumber: roomNumber !== undefined ? String(roomNumber).trim() : existing.roomNumber,
        label: label !== undefined ? (label ? String(label).trim() : null) : existing.label,
        status: nextStatus,
      },
      include: {
        residents: {
          where: { status: { in: ["ACTIVE", "OVERDUE"] } },
          select: { id: true, name: true, dueDate: true, status: true },
        },
      },
    });

    return NextResponse.json(updated);
  } catch (error: any) {
    if (error?.code === "P2002") {
      return NextResponse.json({ error: "Room number already exists in this listing." }, { status: 409 });
    }
    console.error("[Room PATCH] Error:", error);
    return NextResponse.json({ error: "Internal server error" }, { status: 500 });
  }
}

export async function DELETE(
  request: Request,
  { params }: { params: { id: string } }
) {
  try {
    const session = await getServerSession(authOptions);
    if (!session || (session.user.role !== "ADMIN" && session.user.role !== "SUPER_ADMIN")) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 403 });
    }

    await prisma.room.delete({ where: { id: params.id } });
    return NextResponse.json({ message: "Room deleted" });
  } catch (error) {
    console.error("[Room DELETE] Error:", error);
    return NextResponse.json({ error: "Internal server error" }, { status: 500 });
  }
}
