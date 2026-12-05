import { getServerSession } from "next-auth/next";
import { authOptions } from "@/lib/auth";
import { redirect } from "next/navigation";
import { prisma } from "@/lib/prisma";
import Link from "next/link";
import { LogOut, Calendar, User, Clock, Award, RefreshCw } from "lucide-react";
import CancelBookingButton from "@/components/CancelBookingButton";
import { getResidentLoyaltyStats } from "@/lib/loyalty";

export const dynamic = "force-dynamic";
export default async function CustomerDashboard() {
  const session = await getServerSession(authOptions);

  if (!session) {
    redirect("/login");
  }

  if (session.user.role === "ADMIN" || session.user.role === "SUPER_ADMIN") {
    redirect("/admin");
  }

  let profile: any = null;
  let bookings: any[] = [];
  let globals: any[] = [];
  let contactEmail = "info@hojhostel.com";
  let whatsappDisplay = "+234 814 541 6775";
  let whatsappLink = "https://wa.me/2348145416775";
  let loyalty = { renewalCount: 0, threshold: 5, eligible: false, discountPercent: 0 };

  try {
    profile = await prisma.customerProfile.findUnique({
      where: { userId: session.user.id },
      include: {
        residents: {
          include: {
            listing: { include: { house: true } },
            room: true,
          },
        },
      },
    });

    bookings = await prisma.booking.findMany({
      where: { userId: session.user.id },
      include: { listing: { include: { house: true } }, room: true },
      orderBy: { createdAt: "desc" },
    });

    globals = await prisma.notice.findMany({
      where: { isActive: true },
      orderBy: { createdAt: "desc" },
      take: 3,
    });

    const contactEmailSetting = await prisma.setting.findUnique({
      where: { key: "contact_email" },
    });
    if (contactEmailSetting?.value) {
      contactEmail = contactEmailSetting.value;
    }

    const whatsappSetting = await prisma.setting.findUnique({ where: { key: "whatsapp_number" } });
    if (whatsappSetting?.value) {
      whatsappDisplay = whatsappSetting.value;
      whatsappLink = `https://wa.me/${whatsappSetting.value.replace(/\D/g, "")}`;
    }

    loyalty = await getResidentLoyaltyStats({
      email: session.user.email,
      phone: profile?.phone,
    });
  } catch {
    // Database not ready yet
  }

  const statusColors: Record<string, string> = {
    PENDING: "bg-amber-50 text-amber-800 border-amber-300",
    APPROVED: "bg-[#FFF6E5] text-[#854400] border-[#FFD166]",
    REJECTED: "bg-red-50 text-red-800 border-red-300",
    CANCELLED: "bg-stone-100 text-stone-700 border-stone-300",
    COMPLETED: "bg-blue-50 text-blue-800 border-blue-300",
  };

  const loyaltyPct = Math.min(100, Math.round((loyalty.renewalCount / loyalty.threshold) * 100));

  return (
    <div className="mx-auto w-[min(1200px,100%-2rem)] py-10">
      {/* Header */}
      <div className="flex flex-col md:flex-row justify-between items-start md:items-end mb-10 gap-4">
        <div>
          <span className="inline-block text-xs font-bold uppercase tracking-widest text-[#E04600] mb-1">
            Resident Portal
          </span>
          <h1 className="font-display text-4xl text-[#111111] mb-1">My Dashboard</h1>
          <p className="text-[#57534e]">
            Welcome back, <strong className="text-[#1c1917]">{session.user.name || session.user.email}</strong>
          </p>
        </div>
        <Link
          href="/api/auth/signout"
          className="inline-flex items-center gap-2 text-sm font-semibold text-[#111111] hover:text-red-700 px-4 py-2 rounded-full bg-white border border-[#ddd3c6] transition-colors"
        >
          <LogOut size={16} /> Sign Out
        </Link>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
        <div className="md:col-span-2 space-y-6">
          {/* Broadcast Board */}
          {globals.length > 0 && (
            <div className="space-y-4 mb-6">
              {globals.map((n) => (
                <div
                  key={n.id}
                  className="relative overflow-hidden bg-white border border-[#ddd3c6] rounded-2xl p-5 border-l-4 pr-12 shadow-sm"
                  style={{
                    borderLeftColor:
                      n.type === "URGENT"
                        ? "#dc2626"
                        : n.type === "WARNING"
                        ? "#d97706"
                        : "#FF5A00",
                  }}
                >
                  <div
                    className={`absolute top-0 right-0 px-3 py-1 text-[10px] font-black uppercase text-white rounded-bl-lg ${
                      n.type === "URGENT"
                        ? "bg-red-600"
                        : n.type === "WARNING"
                        ? "bg-amber-600"
                        : "bg-[#111111]"
                    }`}
                  >
                    {n.type}
                  </div>
                  <h3 className="font-bold text-[#111111] mb-1.5">{n.title}</h3>
                  <p className="text-[#1c1917] text-sm">{n.content}</p>
                  <p className="text-xs text-[#57534e] mt-2 font-medium">
                    {new Date(n.createdAt).toLocaleDateString()}
                  </p>
                </div>
              ))}
            </div>
          )}

          {/* Current Stay */}
          <div className="bg-white border border-[#ddd3c6] rounded-2xl p-8 shadow-sm">
            <div className="flex items-center justify-between mb-6">
              <h2 className="font-display text-2xl text-[#111111] flex items-center gap-2">
                <Clock size={20} className="text-[#E04600]" /> Current Stay
              </h2>
              <Link
                href="/book?mode=renew"
                className="inline-flex items-center gap-1.5 text-xs font-bold px-4 py-2 rounded-full bg-[#111111] text-white hover:bg-[#000000] transition-colors"
              >
                <RefreshCw size={13} /> Extend Stay
              </Link>
            </div>
            {profile?.residents?.filter(
              (r: any) => r.status === "ACTIVE" || r.status === "OVERDUE"
            ).length ? (
              profile.residents
                .filter((r: any) => r.status === "ACTIVE" || r.status === "OVERDUE")
                .map((res: any) => (
                  <div
                    key={res.id}
                    className="p-5 bg-[#f7f1ea] border border-[#ddd3c6] rounded-2xl mb-4"
                  >
                    <div className="flex justify-between items-start mb-4">
                      <div>
                        <h3 className="font-display font-semibold text-lg text-[#111111]">
                          {res.listing?.house?.name} — {res.listing?.title}
                          {res.room?.roomNumber ? ` (${res.room.roomNumber})` : ""}
                        </h3>
                        <p className="text-sm text-[#57534e]">{res.listing?.house?.location}</p>
                      </div>
                      <span
                        className={`px-3 py-1 text-xs font-bold rounded-full border ${
                          res.status === "OVERDUE"
                            ? "bg-red-100 text-red-800 border-red-300"
                            : "bg-[#FFF6E5] text-[#854400] border-[#FFD166]"
                        }`}
                      >
                        {res.status === "ACTIVE" ? "Active Resident" : res.status}
                      </span>
                    </div>
                    <div className="grid grid-cols-2 gap-4 text-sm mt-4 pt-4 border-t border-[#ddd3c6]">
                      <div>
                        <span className="text-[#57534e] block mb-1 text-xs font-semibold uppercase">
                          Check-in
                        </span>
                        <strong className="text-[#1c1917]">
                          {new Date(res.checkInDate).toLocaleDateString()}
                        </strong>
                      </div>
                      <div>
                        <span className="text-[#57534e] block mb-1 text-xs font-semibold uppercase">
                          Due Date
                        </span>
                        <strong className="text-[#111111]">
                          {new Date(res.dueDate).toLocaleDateString()}
                        </strong>
                      </div>
                    </div>
                  </div>
                ))
            ) : (
              <div className="text-center py-10 bg-[#f7f1ea] border-[#ddd3c6] border rounded-2xl border-dashed">
                <p className="text-[#57534e] mb-4 font-medium">
                  You have no active stays currently.
                </p>
                <Link
                  href="/book"
                  className="inline-flex px-6 py-2.5 bg-[#111111] hover:bg-[#000000] text-white font-semibold rounded-full text-sm transition-colors"
                >
                  Book a Space
                </Link>
              </div>
            )}
          </div>

          {/* Booking History */}
          <div className="bg-white border border-[#ddd3c6] rounded-2xl p-8 shadow-sm">
            <h2 className="font-display text-2xl text-[#111111] mb-6 flex items-center gap-2">
              <Calendar size={20} className="text-[#E04600]" /> My Bookings
            </h2>
            {bookings.length > 0 ? (
              <div className="space-y-4">
                {bookings.map((booking: any) => (
                  <div
                    key={booking.id}
                    className="p-5 bg-[#f7f1ea] border border-[#ddd3c6] rounded-2xl"
                  >
                    <div className="flex justify-between items-start mb-3">
                      <div>
                        <h3 className="font-bold text-[#111111]">
                          {booking.listing?.title}
                          {booking.room?.roomNumber ? ` (${booking.room.roomNumber})` : ""}
                        </h3>
                        <p className="text-xs text-[#57534e]">
                          {booking.listing?.house?.name} · {booking.listing?.house?.location}
                        </p>
                      </div>
                      <span
                        className={`px-3 py-1 text-xs font-bold rounded-full border ${
                          statusColors[booking.status] || ""
                        }`}
                      >
                        {booking.status}
                      </span>
                    </div>
                    <div className="grid grid-cols-3 gap-3 text-sm mt-3 pt-3 border-t border-[#ddd3c6]">
                      <div>
                        <span className="text-[#57534e] block text-xs font-medium">Check-in</span>
                        <span className="text-[#1c1917] font-semibold text-sm">
                          {new Date(booking.checkInDate).toLocaleDateString()}
                        </span>
                      </div>
                      <div>
                        <span className="text-[#57534e] block text-xs font-medium">Duration</span>
                        <span className="text-[#1c1917] font-semibold text-sm">
                          {booking.durationCount} {booking.duration?.toLowerCase()}
                        </span>
                      </div>
                      {booking.totalPrice !== null && booking.totalPrice !== undefined && (
                        <div>
                          <span className="text-[#57534e] block text-xs font-medium">
                            Est. Total
                          </span>
                          <span className="text-[#111111] text-sm font-bold">
                            ₦{booking.totalPrice.toLocaleString()}
                          </span>
                        </div>
                      )}
                    </div>
                    <p className="text-xs text-[#57534e] mt-3">
                      Submitted {new Date(booking.createdAt).toLocaleDateString()}
                    </p>
                    {booking.status === "PENDING" && <CancelBookingButton bookingId={booking.id} />}
                  </div>
                ))}
              </div>
            ) : (
              <div className="text-center py-8 text-[#57534e] text-sm">
                No booking requests submitted yet.
              </div>
            )}
          </div>
        </div>

        {/* Sidebar */}
        <div className="space-y-6">
          {/* Loyalty Rewards Progress */}
          <div className="bg-[#111111] text-white rounded-2xl p-6 shadow-sm">
            <h2 className="font-display text-xl mb-2 flex items-center gap-2 text-[#FF5A00]">
              <Award size={18} /> Loyalty Status
            </h2>
            <p className="text-xs text-[#e9e2d6] mb-3 leading-relaxed">
              {loyalty.eligible
                ? "VIP Unlocked! You enjoy 3% off every stay renewal."
                : `${loyalty.renewalCount} of ${loyalty.threshold} renewals toward your 3% VIP discount.`}
            </p>
            <div className="w-full h-2.5 bg-white/15 rounded-full overflow-hidden mb-2">
              <div
                className="h-full bg-[#FF5A00] transition-all"
                style={{ width: `${loyaltyPct}%` }}
              />
            </div>
            <div className="flex justify-between text-[11px] font-bold">
              <span className="text-[#FF5A00]">{loyalty.renewalCount} renewals</span>
              <span className={loyalty.eligible ? "text-[#FFB400]" : "text-[#e9e2d6]"}>
                {loyalty.eligible
                  ? "3% OFF ACTIVE"
                  : `${Math.max(0, loyalty.threshold - loyalty.renewalCount)} left`}
              </span>
            </div>
          </div>

          {/* Profile Card */}
          <div className="bg-white border border-[#ddd3c6] rounded-2xl p-6 shadow-sm">
            <h2 className="font-display text-xl text-[#111111] mb-4 flex items-center gap-2">
              <User size={18} className="text-[#E04600]" /> Profile
            </h2>
            <div className="space-y-3 text-sm">
              <div className="flex justify-between">
                <span className="text-[#57534e]">Name</span>
                <span className="text-[#1c1917] font-semibold">
                  {session.user.name || "Not set"}
                </span>
              </div>
              <div className="flex justify-between">
                <span className="text-[#57534e]">Email</span>
                <span className="text-[#1c1917] font-semibold truncate max-w-[160px]">
                  {session.user.email}
                </span>
              </div>
              <div className="flex justify-between">
                <span className="text-[#57534e]">Phone</span>
                <span className="text-[#1c1917] font-semibold">
                  {profile?.phone || "Not set"}
                </span>
              </div>
            </div>
          </div>

          {/* Quick Actions */}
          <div className="bg-white border border-[#ddd3c6] rounded-2xl p-6 shadow-sm">
            <h2 className="font-display text-xl text-[#111111] mb-4">Quick Actions</h2>
            <div className="space-y-3">
              <Link
                href="/book?mode=renew"
                className="block text-center w-full py-3 rounded-full bg-[#111111] hover:bg-[#000000] text-white font-semibold text-sm transition-colors"
              >
                Extend / Renew Stay (3 Clicks)
              </Link>
              <Link
                href="/book"
                className="block text-center w-full py-3 rounded-full bg-[#f7f1ea] border border-[#ddd3c6] text-[#111111] font-semibold text-sm hover:bg-[#111111]/10 transition-colors"
              >
                New Booking Request
              </Link>
              <Link
                href="/availability"
                className="block text-center w-full py-3 rounded-full bg-[#f7f1ea] border border-[#ddd3c6] text-[#111111] font-semibold text-sm hover:bg-[#111111]/10 transition-colors"
              >
                Check Availability
              </Link>
              <Link
                href={whatsappLink}
                target="_blank"
                className="block text-center w-full py-3 rounded-full bg-[#FF5A00] hover:bg-[#FFB400] text-[#000000] font-bold text-sm transition-colors"
              >
                WhatsApp Support
              </Link>
              <Link
                href="/complaint"
                className="block text-center w-full py-3 rounded-full bg-red-50 border border-red-300 text-red-800 font-semibold text-sm hover:bg-red-100 transition-colors"
              >
                Report an Issue / Complaint
              </Link>
            </div>
          </div>

          <div className="bg-white border border-[#ddd3c6] rounded-2xl p-6 shadow-sm">
            <h2 className="font-display text-xl text-[#111111] mb-2">Need Help?</h2>
            <p className="text-sm text-[#57534e] mb-3">
              Contact us directly for any questions about your stay or account.
            </p>
            <div className="space-y-2 text-sm">
              <p className="text-[#1c1917] font-medium">📞 {whatsappDisplay}</p>
              <p className="text-[#1c1917] font-medium text-xs break-all">📧 {contactEmail}</p>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
