import { NextResponse } from "next/server";
import { getServerSession } from "next-auth/next";
import { authOptions } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { z } from "zod";
import { deriveListingStatus } from "@/lib/occupancy";

const patchListingSchema = z.object({
  title: z.string().min(2).optional(),
  type: z.enum(["BED_SPACE", "SINGLE_ROOM", "PREMIUM_SINGLE_ROOM", "APARTMENT"]).optional(),
  price: z.number().min(0).optional(),
  capacity: z.number().min(1).optional(),
  description: z.string().optional(),
  amenities: z.array(z.string()).optional(),
  isFeatured: z.boolean().optional(),
  isPublished: z.boolean().optional(),
  status: z.enum(["AVAILABLE", "LIMITED", "OCCUPIED", "MAINTENANCE"]).optional(),
  images: z.array(z.string()).optional(),
});

export async function GET(
  request: Request,
  { params }: { params: { id: string } }
) {
  try {
    const listing = await prisma.listing.findUnique({
      where: { id: params.id },
      include: { house: true },
    });

    if (!listing) {
      return NextResponse.json({ error: "Listing not found" }, { status: 404 });
    }

    return NextResponse.json(listing);
  } catch {
    return NextResponse.json({ error: "Internal server error" }, { status: 500 });
  }
}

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
    const validated = patchListingSchema.safeParse(body);

    if (!validated.success) {
      return NextResponse.json(
        { error: validated.error.errors[0].message },
        { status: 400 }
      );
    }

    const currentListing = await prisma.listing.findUnique({ where: { id: params.id } });
    if (!currentListing) {
      return NextResponse.json({ error: "Listing not found" }, { status: 404 });
    }

    const activeCount = await prisma.resident.count({
      where: {
        listingId: params.id,
        status: { in: ["ACTIVE", "OVERDUE"] },
      },
    });

    const requestedStatus = validated.data.status;
    let newStatus = requestedStatus || currentListing.status;
    if (validated.data.capacity !== undefined && newStatus !== "MAINTENANCE") {
      newStatus = deriveListingStatus(activeCount, validated.data.capacity);
    }

    const listing = await prisma.listing.update({
      where: { id: params.id },
      data: {
        ...validated.data,
        occupied: activeCount,
        status: newStatus,
      },
    });

    return NextResponse.json(listing);
  } catch (error) {
    console.error("[Listing PATCH] Error:", error);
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

    const [bookingCount, residentCount] = await Promise.all([
      prisma.booking.count({ where: { listingId: params.id } }),
      prisma.resident.count({ where: { listingId: params.id } }),
    ]);

    if (bookingCount > 0 || residentCount > 0) {
      await prisma.listing.update({
        where: { id: params.id },
        data: { isPublished: false },
      });
      return NextResponse.json({
        message: "Listing has booking/resident history so it was hidden from the public site.",
        hidden: true,
      });
    }

    await prisma.listing.delete({ where: { id: params.id } });
    return NextResponse.json({ message: "Listing deleted", hidden: false });
  } catch (error) {
    console.error("[Listing DELETE] Error:", error);
    return NextResponse.json({ error: "Internal server error" }, { status: 500 });
  }
}
