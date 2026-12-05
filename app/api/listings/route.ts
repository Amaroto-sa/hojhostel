import { NextResponse } from "next/server";
import { getServerSession } from "next-auth/next";
import { authOptions } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { listingSchema } from "@/lib/validations";
import { getActiveCounts, deriveListingStatus } from "@/lib/occupancy";

export async function GET() {
  try {
    const session = await getServerSession(authOptions);
    const isAdmin = session?.user?.role === "ADMIN" || session?.user?.role === "SUPER_ADMIN";

    const [listings, liveCounts] = await Promise.all([
      prisma.listing.findMany({
        where: isAdmin ? undefined : { isPublished: true },
        include: {
          house: true,
          rooms: { orderBy: { roomNumber: "asc" } },
        },
        orderBy: { createdAt: "desc" },
      }),
      getActiveCounts(),
    ]);

    for (const listing of listings) {
      const realCount = liveCounts.byListing.get(listing.id) || 0;
      const expectedStatus =
        listing.status === "MAINTENANCE"
          ? "MAINTENANCE"
          : deriveListingStatus(realCount, listing.capacity);

      if (listing.occupied !== realCount || listing.status !== expectedStatus) {
        await prisma.listing.update({
          where: { id: listing.id },
          data: { occupied: realCount, status: expectedStatus },
        });

        listing.occupied = realCount;
        listing.status = expectedStatus;
      }
    }

    return NextResponse.json(listings);
  } catch {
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
    const validated = listingSchema.safeParse(body);

    if (!validated.success) {
      return NextResponse.json(
        { error: validated.error.errors[0].message },
        { status: 400 }
      );
    }

    const data = validated.data;

    const listing = await prisma.listing.create({
      data: {
        houseId: data.houseId,
        title: data.title,
        type: data.type,
        price: data.price,
        capacity: data.capacity,
        description: data.description || null,
        amenities: data.amenities || [],
        isFeatured: data.isFeatured || false,
        isPublished: data.isPublished ?? true,
        images: body.images || [],
      },
    });

    return NextResponse.json(listing, { status: 201 });
  } catch (error) {
    console.error("[Listing] Error:", error);
    return NextResponse.json({ error: "Internal server error" }, { status: 500 });
  }
}
