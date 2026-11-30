import { prisma } from "@/lib/prisma";
import Link from "next/link";

export const dynamic = "force-dynamic";

export default async function AdminDashboardOverview() {
  let totalListings = 0;
  let activeBookings = 0;
  let pendingRequests = 0;
  let totalResidents = 0;
  let pendingComplaints = 0;
  let unreadInquiries = 0;
  let estimatedRevenue = 0;

  let recentPending: any[] = [];
  let recentInquiries: any[] = [];
  let upcomingRenewals: any[] = [];
  let expectedCheckins: any[] = [];
  let occupiedRooms = 0;
  let vacantRooms = 0;
  let referralBreakdown: { source: string; count: number }[] = [];

  try {
    totalListings = await prisma.listing.count();
    activeBookings = await prisma.booking.count({
      where: { status: "APPROVED" },
    });
    pendingRequests = await prisma.booking.count({
      where: { status: "PENDING" },
    });
    totalResidents = await prisma.resident.count({
      where: { status: "ACTIVE" },
    });

    [occupiedRooms, vacantRooms] = await Promise.all([
      prisma.room.count({ where: { status: "OCCUPIED" } }),
      prisma.room.count({ where: { status: "VACANT" } }),
    ]);

    const refBookings = await prisma.booking.findMany({
      where: { referralSource: { not: null } },
      select: { referralSource: true },
    });
    const refMap = new Map<string, number>();
    refBookings.forEach((b) => {
      if (b.referralSource) {
        const key = b.referralSource.split(":")[0].trim();
        refMap.set(key, (refMap.get(key) || 0) + 1);
      }
    });
    referralBreakdown = Array.from(refMap.entries())
      .map(([source, count]) => ({ source, count }))
      .sort((a, b) => b.count - a.count)
      .slice(0, 6);

    pendingComplaints =
      (await prisma.complaint.count({ where: { status: "OPEN" } })) +
      (await prisma.complaint.count({ where: { status: "PENDING" } }));

    unreadInquiries = await prisma.inquiry.count({
      where: { status: "UNREAD" },
    });

    const revenueBookings = await prisma.booking.findMany({
      where: { status: { in: ["APPROVED", "COMPLETED"] } },
      select: { totalPrice: true },
    });

    estimatedRevenue = revenueBookings.reduce(
      (sum, booking) => sum + Number(booking.totalPrice ?? 0),
      0
    );

    recentPending = await prisma.booking.findMany({
      where: { status: "PENDING" },
      take: 5,
      orderBy: { createdAt: "desc" },
      include: { listing: { include: { house: true } } },
    });

    recentInquiries = await prisma.inquiry.findMany({
      take: 4,
      orderBy: { createdAt: "desc" },
    });

    const nextWeek = new Date();
    nextWeek.setDate(nextWeek.getDate() + 14);

    upcomingRenewals = await prisma.resident.findMany({
      where: {
        status: "ACTIVE",
        dueDate: {
          lte: nextWeek,
        },
      },
      take: 5,
      orderBy: { dueDate: "asc" },
      include: { listing: true },
    });

    const today = new Date();
    today.setHours(0, 0, 0, 0);

    expectedCheckins = await prisma.booking.findMany({
      where: {
        status: "APPROVED",
        checkInDate: {
          gte: today,
          lte: nextWeek,
        },
      },
      take: 4,
      orderBy: { checkInDate: "asc" },
      include: { listing: true },
    });
  } catch {
    // Tables may not exist yet on first deploy
  }

  return (
    <div>
      <span className="inline-block text-xs font-bold uppercase tracking-widest text-[#a8803c] mb-1">
        Management Overview
      </span>
      <h1 className="font-display text-3xl md:text-4xl mb-2 text-[#14352b]">Admin Dashboard</h1>
      <p className="text-[#4a5750] mb-8">
        Overview of houses, listings, room occupancy, and resident activity.
      </p>

      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-5 mb-8">
        <StatCard
          title="Total Revenue"
          value={`₦${estimatedRevenue.toLocaleString()}`}
          description="From approved bookings"
        />
        <StatCard
          title="Total Listings"
          value={totalListings}
          description="Apartments & bed spaces"
        />
        <StatCard
          title="Active Residents"
          value={totalResidents}
          description="Currently checked in"
        />
        <StatCard
          title="Pending Bookings"
          value={pendingRequests}
          description="Requires approval"
          alert={pendingRequests > 0}
        />
        <StatCard
          title="Pending Tickets"
          value={pendingComplaints}
          description="Reported issues"
          alert={pendingComplaints > 0}
        />
        <StatCard
          title="Unread Messages"
          value={unreadInquiries}
          description="New contact messages"
          alert={unreadInquiries > 0}
        />
      </div>

      {/* Quick Operational Bar: Green/Red Room Status + Referral Channels + QR Shortcut */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-5 mb-8">
        <div className="glass p-5 flex items-center justify-between">
          <div>
            <p className="text-xs text-[#14352b] uppercase tracking-wider font-bold mb-2">
              Room Status Map
            </p>
            <div className="flex items-center gap-2.5 flex-wrap">
              <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-green-100 border border-green-400 text-green-900 text-xs font-bold">
                <span className="w-2 h-2 rounded-full bg-green-600" /> {occupiedRooms} Occupied
              </span>
              <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-red-100 border border-red-400 text-red-900 text-xs font-bold">
                <span className="w-2 h-2 rounded-full bg-red-600" /> {vacantRooms} Vacant
              </span>
            </div>
          </div>
          <Link
            href="/admin/listings"
            className="text-xs font-bold text-[#14352b] hover:text-[#a8803c] underline"
          >
            Room Map →
          </Link>
        </div>

        <div className="glass p-5">
          <div className="flex items-center justify-between mb-2">
            <p className="text-xs text-[#14352b] uppercase tracking-wider font-bold">
              How Guests Found Us
            </p>
            <Link
              href="/admin/bookings"
              className="text-xs font-bold text-[#14352b] hover:text-[#a8803c] underline"
            >
              Bookings
            </Link>
          </div>
          {referralBreakdown.length > 0 ? (
            <div className="flex flex-wrap gap-1.5">
              {referralBreakdown.map((item) => (
                <span
                  key={item.source}
                  className="text-xs px-2.5 py-1 rounded-full bg-[#f7f1ea] border border-[#ddd3c6] text-[#1b2420] font-medium"
                >
                  {item.source}: <strong className="text-[#14352b]">{item.count}</strong>
                </span>
              ))}
            </div>
          ) : (
            <p className="text-xs text-[#4a5750]">
              Referral stats appear as new bookings arrive.
            </p>
          )}
        </div>

        <div className="glass p-5 flex items-center justify-between gap-3">
          <div>
            <p className="text-xs text-[#14352b] uppercase tracking-wider font-bold mb-1">
              Reception Express Tools
            </p>
            <p className="text-xs text-[#4a5750]">
              Print QR Check-In Poster or Send Broadcast
            </p>
          </div>
          <div className="flex gap-2 shrink-0">
            <Link
              href="/admin/qr"
              className="px-3.5 py-2 rounded-full bg-[#14352b] hover:bg-[#0e2820] text-white text-xs font-semibold transition-colors"
            >
              QR Poster
            </Link>
            <Link
              href="/admin/broadcast"
              className="px-3.5 py-2 rounded-full bg-[#c9a15a] hover:bg-[#d6b06c] text-[#0e2820] text-xs font-bold transition-colors"
            >
              Broadcast
            </Link>
          </div>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        <div className="lg:col-span-2 space-y-6">
          <div className="glass p-6">
            <div className="flex justify-between items-center mb-4">
              <h2 className="font-display text-xl text-[#14352b]">Recent Pending Bookings</h2>
              <Link
                href="/admin/bookings"
                className="text-sm font-semibold text-[#14352b] hover:text-[#a8803c] underline"
              >
                View all
              </Link>
            </div>

            <div className="border border-[#ddd3c6] rounded-xl overflow-hidden bg-white">
              <table className="w-full text-sm text-left">
                <thead className="bg-[#f7f1ea] text-[#14352b] border-b border-[#ddd3c6]">
                  <tr>
                    <th className="py-3 px-4 font-bold">Customer</th>
                    <th className="py-3 px-4 font-bold">Requested Space</th>
                    <th className="py-3 px-4 font-bold">Check-In</th>
                    <th className="py-3 px-4 font-bold text-right">Action</th>
                  </tr>
                </thead>
                <tbody>
                  {recentPending.length > 0 ? (
                    recentPending.map((booking) => (
                      <tr
                        key={booking.id}
                        className="border-b border-[#ddd3c6]/60 hover:bg-[#f7f1ea]/50"
                      >
                        <td className="py-3 px-4 text-[#1b2420]">
                          <div className="font-semibold">{booking.residentName}</div>
                          <div className="text-xs text-[#4a5750]">{booking.residentPhone}</div>
                        </td>
                        <td className="py-3 px-4 text-[#1b2420] font-medium">
                          {booking.listing?.title}
                          <div className="text-xs text-[#4a5750]">
                            {booking.durationCount} {booking.duration}
                          </div>
                        </td>
                        <td className="py-3 px-4 text-[#1b2420]">
                          {new Date(booking.checkInDate).toLocaleDateString()}
                        </td>
                        <td className="py-3 px-4 text-right">
                          <Link
                            href="/admin/bookings"
                            className="text-xs px-3.5 py-1.5 rounded-full bg-[#14352b] text-white hover:bg-[#0e2820] font-semibold transition"
                          >
                            Review
                          </Link>
                        </td>
                      </tr>
                    ))
                  ) : (
                    <tr>
                      <td colSpan={4} className="py-8 text-center text-[#4a5750]">
                        No pending bookings at the moment.
                      </td>
                    </tr>
                  )}
                </tbody>
              </table>
            </div>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            <div className="glass p-6">
              <div className="flex justify-between items-center mb-4">
                <h2 className="font-display text-xl text-[#14352b]">Recent Inquiries</h2>
                <Link
                  href="/admin/inquiries"
                  className="text-sm font-semibold text-[#14352b] hover:text-[#a8803c] underline"
                >
                  View all
                </Link>
              </div>

              <div className="flex flex-col gap-3.5">
                {recentInquiries.length > 0 ? (
                  recentInquiries.map((inq) => (
                    <div
                      key={inq.id}
                      className={`p-4 rounded-xl border ${
                        inq.status === "UNREAD"
                          ? "border-[#c9a15a] bg-[#f7f1ea]"
                          : "border-[#ddd3c6] bg-white"
                      }`}
                    >
                      <div className="flex justify-between mb-1">
                        <strong className="text-[#14352b] text-sm truncate">{inq.name}</strong>
                        {inq.status === "UNREAD" && (
                          <span className="text-[10px] bg-[#14352b] text-white font-bold px-2 py-0.5 rounded-full">
                            NEW
                          </span>
                        )}
                      </div>
                      <div className="text-[#1b2420] font-medium text-xs mb-1.5">
                        {inq.subject}
                      </div>
                      <p className="text-[#4a5750] text-xs line-clamp-2 italic">
                        &ldquo;{inq.message}&rdquo;
                      </p>
                    </div>
                  ))
                ) : (
                  <div className="py-8 text-center text-[#4a5750] text-sm italic">
                    No inquiries received yet.
                  </div>
                )}
              </div>
            </div>

            <div className="glass p-6">
              <div className="flex justify-between items-center mb-4">
                <h2 className="font-display text-xl text-[#14352b]">Expected Check-Ins</h2>
                <Link
                  href="/admin/bookings"
                  className="text-sm font-semibold text-[#14352b] hover:text-[#a8803c] underline"
                >
                  View all
                </Link>
              </div>

              <div className="flex flex-col gap-3.5">
                {expectedCheckins.length > 0 ? (
                  expectedCheckins.map((booking) => {
                    const isToday =
                      new Date(booking.checkInDate).toDateString() ===
                      new Date().toDateString();

                    return (
                      <div
                        key={booking.id}
                        className={`p-4 rounded-xl border flex flex-col ${
                          isToday
                            ? "border-emerald-400 bg-emerald-50"
                            : "border-[#ddd3c6] bg-[#f7f1ea]"
                        }`}
                      >
                        <div className="flex justify-between mb-1">
                          <strong className="text-[#14352b] text-sm truncate">
                            {booking.residentName}
                          </strong>
                          {isToday && (
                            <span className="text-[10px] bg-emerald-700 text-white font-bold px-2 py-0.5 rounded-full">
                              ARRIVING TODAY
                            </span>
                          )}
                        </div>

                        <div className="text-xs text-[#4a5750] mb-2">
                          {booking.listing?.title} • {booking.durationCount} {booking.duration}
                        </div>

                        <div className="mt-auto pt-2 justify-between flex items-center border-t border-[#ddd3c6] w-full text-xs">
                          <span className="text-[#1b2420] font-semibold">
                            Date: {new Date(booking.checkInDate).toLocaleDateString()}
                          </span>
                          <span className="text-[#4a5750]">{booking.residentPhone}</span>
                        </div>
                      </div>
                    );
                  })
                ) : (
                  <div className="py-8 text-center text-[#4a5750] text-sm italic border border-dashed border-[#ddd3c6] rounded-xl">
                    No upcoming check-ins scheduled.
                  </div>
                )}
              </div>
            </div>
          </div>
        </div>

        <div className="glass p-6">
          <div className="flex justify-between items-center mb-4">
            <h2 className="font-display text-xl text-[#14352b]">Upcoming Due Dates</h2>
            <Link
              href="/admin/residents"
              className="text-sm font-semibold text-[#14352b] hover:text-[#a8803c] underline"
            >
              View all
            </Link>
          </div>

          <div className="space-y-3.5">
            {upcomingRenewals.length > 0 ? (
              upcomingRenewals.map((resident) => {
                const isOverdue = new Date(resident.dueDate) < new Date();

                return (
                  <div
                    key={resident.id}
                    className={`p-4 rounded-xl border ${
                      isOverdue
                        ? "border-red-300 bg-red-50"
                        : "border-amber-300 bg-amber-50/70"
                    } flex flex-col`}
                  >
                    <div className="flex justify-between items-start mb-1.5">
                      <strong className="text-[#14352b] text-sm">{resident.name}</strong>
                      <span
                        className={`text-xs px-2 py-0.5 rounded-full font-bold ${
                          isOverdue
                            ? "bg-red-200 text-red-900"
                            : "bg-amber-200 text-amber-900"
                        }`}
                      >
                        {isOverdue ? "OVERDUE" : "DUE SOON"}
                      </span>
                    </div>

                    <div className="text-xs text-[#4a5750] mb-2">
                      {resident.listing?.title} • {resident.durationCount} {resident.duration}
                    </div>

                    <div className="mt-auto pt-2 border-t border-[#ddd3c6] flex justify-between items-center">
                      <span className="text-xs font-semibold text-[#1b2420]">
                        {new Date(resident.dueDate).toLocaleDateString()}
                      </span>
                      <Link
                        href="/admin/residents"
                        className="text-xs font-bold text-[#14352b] hover:text-[#a8803c]"
                      >
                        Manage &rarr;
                      </Link>
                    </div>
                  </div>
                );
              })
            ) : (
              <div className="text-sm text-[#4a5750] text-center py-6 border border-dashed border-[#ddd3c6] rounded-xl">
                No renewals due in the next 14 days.
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}

function StatCard({
  title,
  value,
  description,
  alert = false,
}: {
  title: string;
  value: string | number;
  description: string;
  alert?: boolean;
}) {
  const numericValue =
    typeof value === "number" ? value : Number(String(value).replace(/[^\d.-]/g, ""));

  const showAlert = alert && !Number.isNaN(numericValue) && numericValue > 0;

  return (
    <div
      className={`p-6 rounded-2xl border ${
        showAlert
          ? "border-[#c9a15a] bg-[#14352b] text-white"
          : "border-[#ddd3c6] bg-white text-[#1b2420]"
      } relative overflow-hidden flex flex-col justify-center shadow-sm`}
    >
      <h3
        className={`text-xs font-bold uppercase tracking-wider mb-1 ${
          showAlert ? "text-[#c9a15a]" : "text-[#4a5750]"
        }`}
      >
        {title}
      </h3>
      <div
        className={`text-3xl lg:text-4xl font-display font-bold ${
          showAlert ? "text-white" : "text-[#14352b]"
        } mb-1.5 truncate`}
        title={String(value)}
      >
        {value}
      </div>
      <p className={`text-xs ${showAlert ? "text-[#e9e2d6]" : "text-[#4a5750]"}`}>
        {description}
      </p>
      {showAlert && (
        <div className="absolute top-4 right-4 w-3 h-3 rounded-full bg-[#c9a15a] animate-pulse" />
      )}
    </div>
  );
}
