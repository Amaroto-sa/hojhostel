import { NextResponse } from "next/server";
import { getServerSession } from "next-auth/next";
import { authOptions } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { isIpRateLimited } from "@/lib/rate-limit";

export const dynamic = "force-dynamic";

export async function GET() {
  try {
    const session = await getServerSession(authOptions);
    if (!session || (session.user.role !== "ADMIN" && session.user.role !== "SUPER_ADMIN")) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 403 });
    }

    const guests = await prisma.guestVisit.findMany({
      orderBy: { createdAt: "desc" },
      take: 500,
    });

    return NextResponse.json(guests);
  } catch (error) {
    console.error("[Guests GET] Error:", error);
    return NextResponse.json({ error: "Internal server error" }, { status: 500 });
  }
}

export async function POST(request: Request) {
  try {
    const ip = request.headers.get("x-forwarded-for") || "unknown";
    if (isIpRateLimited(ip, 15, 60000)) {
      return NextResponse.json(
        { error: "Too many sign-in attempts. Please wait a moment." },
        { status: 429 }
      );
    }

    const body = await request.json();
    const guestName = String(body.guestName || "").trim();
    const hostName = String(body.hostName || "").trim();

    if (guestName.length < 2) {
      return NextResponse.json(
        { error: "Please enter the guest's full name." },
        { status: 400 }
      );
    }

    if (hostName.length < 2) {
      return NextResponse.json(
        { error: "Please enter the name of the resident you are visiting." },
        { status: 400 }
      );
    }

    const visit = await prisma.guestVisit.create({
      data: {
        guestName: guestName.slice(0, 120),
        hostName: hostName.slice(0, 120),
      },
    });

    return NextResponse.json(visit, { status: 201 });
  } catch (error) {
    console.error("[Guests POST] Error:", error);
    return NextResponse.json({ error: "Internal server error" }, { status: 500 });
  }
}

export async function DELETE(request: Request) {
  try {
    const session = await getServerSession(authOptions);
    if (!session || (session.user.role !== "ADMIN" && session.user.role !== "SUPER_ADMIN")) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 403 });
    }

    const { searchParams } = new URL(request.url);
    const id = searchParams.get("id");

    if (!id) {
      return NextResponse.json({ error: "Missing guest entry id" }, { status: 400 });
    }

    await prisma.guestVisit.delete({ where: { id } });
    return NextResponse.json({ message: "Guest entry removed" });
  } catch (error) {
    console.error("[Guests DELETE] Error:", error);
    return NextResponse.json({ error: "Internal server error" }, { status: 500 });
  }
}
