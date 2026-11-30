import Link from "next/link";
import { prisma } from "@/lib/prisma";
import { RefreshCw, ArrowRight } from "lucide-react";

export const dynamic = "force-dynamic";
export const metadata = {
  title: "Availability | HOJ Hostel",
  description:
    "Check current availability of bed spaces and rooms at House of Jesse Hostel, Ajah Lagos.",
};

export default async function AvailabilityPage() {
  let listings: any[] = [];
  let whatsappLink = "https://wa.me/2348145416775";

  try {
    listings = await prisma.listing.findMany({
      where: { isPublished: true },
      include: {
        house: true,
        rooms: { orderBy: { roomNumber: "asc" } },
      },
      orderBy: { createdAt: "desc" },
    });

    const settings = await prisma.setting.findMany();
    const settingsMap: Record<string, string> = {};
    settings.forEach((s) => {
      settingsMap[s.key] = s.value;
    });
    const whatsapp = settingsMap["whatsapp_number"] || "2348145416775";
    const whatsappLinkNumber = whatsapp.replace(/\D/g, "");
    whatsappLink = `https://wa.me/${whatsappLinkNumber}`;
  } catch {
    // Database not connected yet — show static data
  }

  const staticListings = [
    {
      id: "1",
      title: "7 Bed Spaces",
      type: "BED_SPACE",
      price: 30000,
      capacity: 7,
      occupied: 0,
      status: "AVAILABLE",
      rooms: [],
      house: { name: "HOJ 1", location: "Golden Rays Estate, Olokonla" },
    },
    {
      id: "2",
      title: "14 Bed Spaces",
      type: "BED_SPACE",
      price: 40000,
      capacity: 14,
      occupied: 0,
      status: "AVAILABLE",
      rooms: [],
      house: { name: "HOJ 1", location: "Golden Rays Estate, Olokonla" },
    },
    {
      id: "3",
      title: "Single Room A",
      type: "SINGLE_ROOM",
      price: 40000,
      capacity: 1,
      occupied: 0,
      status: "AVAILABLE",
      rooms: [],
      house: { name: "HOJ 1", location: "Golden Rays Estate, Olokonla" },
    },
    {
      id: "4",
      title: "Single Room B",
      type: "SINGLE_ROOM",
      price: 70000,
      capacity: 1,
      occupied: 0,
      status: "AVAILABLE",
      rooms: [],
      house: { name: "HOJ 2", location: "Greenland Estate, Olokonla Ajah" },
    },
  ];

  const displayListings = listings.length > 0 ? listings : staticListings;

  const statusColors: Record<string, string> = {
    AVAILABLE: "bg-emerald-50 text-emerald-800 border-emerald-300",
    LIMITED: "bg-amber-50 text-amber-800 border-amber-300",
    OCCUPIED: "bg-stone-100 text-stone-700 border-stone-300",
    MAINTENANCE: "bg-gray-100 text-gray-700 border-gray-300",
  };

  return (
    <div className="mx-auto w-[min(1200px,100%-2rem)] py-14">
      <div className="flex flex-col md:flex-row md:items-end justify-between gap-4 mb-10">
        <div>
          <span className="inline-block text-xs font-bold uppercase tracking-widest text-[#a8803c] mb-2">
            Real-Time Room Map
          </span>
          <h1 className="font-display text-4xl md:text-5xl text-[#14352b] tracking-tight mb-3">
            Current Availability
          </h1>
          <p className="text-[#4a5750] text-lg max-w-2xl">
            View real-time availability of bed spaces and labeled room numbers across our Ajah
            locations.
          </p>
        </div>
        <Link
          href="/book?mode=renew"
          className="inline-flex items-center gap-2 px-5 py-3 rounded-full bg-white border border-[#14352b]/30 hover:bg-[#14352b] hover:text-white text-[#14352b] text-sm font-semibold shrink-0 transition-colors shadow-sm"
        >
          <RefreshCw size={15} />
          Returning Resident? Extend Stay <ArrowRight size={15} />
        </Link>
      </div>

      {/* Room Status Legend Banner */}
      <div className="bg-white border border-[#ddd3c6] rounded-2xl px-5 py-3.5 mb-8 flex flex-wrap items-center justify-between gap-3 text-xs font-semibold text-[#1b2420] shadow-sm">
        <span className="text-[#14352b] font-bold uppercase tracking-wider">
          Room Number Color Key:
        </span>
        <div className="flex flex-wrap items-center gap-4">
          <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-green-100 border border-green-400 text-green-900 font-bold">
            <span className="w-2.5 h-2.5 rounded-full bg-green-600" />
            Green = Occupied Room
          </span>
          <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-red-100 border border-red-400 text-red-900 font-bold">
            <span className="w-2.5 h-2.5 rounded-full bg-red-600" />
            Red = Vacant Room
          </span>
        </div>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
        {displayListings.map((listing: any) => (
          <div
            key={listing.id}
            className="bg-white border border-[#ddd3c6] rounded-2xl p-6 shadow-sm hover:-translate-y-1 transition-all duration-300 flex flex-col"
          >
            <div className="flex items-start justify-between gap-3 mb-4">
              <div>
                <h3 className="font-display text-xl font-semibold text-[#14352b]">
                  {listing.title}
                </h3>
                <p className="text-sm text-[#4a5750] mt-1 font-medium">
                  {listing.house?.name} · {listing.house?.location}
                </p>
              </div>
              <span
                className={`px-3 py-1 rounded-full text-xs font-bold border shrink-0 ${
                  statusColors[listing.status] || statusColors.AVAILABLE
                }`}
              >
                {listing.status === "AVAILABLE"
                  ? "Spaces Open"
                  : listing.status === "LIMITED"
                  ? "Limited Spaces"
                  : listing.status === "OCCUPIED"
                  ? "Fully Booked"
                  : "Maintenance"}
              </span>
            </div>

            <div className="flex items-baseline gap-1 mb-4">
              <span className="text-[#14352b] text-2xl font-bold">
                ₦{listing.price.toLocaleString()}
              </span>
              <span className="text-[#4a5750] text-sm font-medium">/ week</span>
            </div>

            <div className="flex items-center justify-between text-sm text-[#1b2420] font-medium mb-4 pb-4 border-b border-[#ddd3c6]">
              <span>Total Capacity: {listing.capacity}</span>
              <span className="text-[#14352b] font-bold">
                Open Spaces: {Math.max(0, listing.capacity - (listing.occupied || 0))}
              </span>
            </div>

            {/* Labeled Room Numbers (Green = Occupied, Red = Vacant) */}
            {listing.rooms && listing.rooms.length > 0 && (
              <div className="mb-5 p-3.5 rounded-xl bg-[#f7f1ea] border border-[#ddd3c6]">
                <div className="flex items-center justify-between text-[11px] text-[#1b2420] mb-2.5">
                  <span className="font-bold uppercase tracking-wider text-[#14352b]">
                    Room / Unit Numbers
                  </span>
                  <span className="flex items-center gap-2.5 font-semibold">
                    <span className="inline-flex items-center gap-1 text-green-800">
                      <span className="w-2 h-2 rounded-full bg-green-600" />
                      Occupied
                    </span>
                    <span className="inline-flex items-center gap-1 text-red-800">
                      <span className="w-2 h-2 rounded-full bg-red-600" />
                      Vacant
                    </span>
                  </span>
                </div>
                <div className="flex flex-wrap gap-1.5">
                  {listing.rooms.map((room: any) => (
                    <span
                      key={room.id}
                      title={
                        room.label
                          ? `${room.roomNumber} — ${room.label} (${room.status})`
                          : `${room.roomNumber} (${room.status})`
                      }
                      className={`px-2.5 py-1 rounded-lg text-xs font-bold border ${
                        room.status === "OCCUPIED"
                          ? "bg-green-100 border-green-400 text-green-900"
                          : room.status === "MAINTENANCE"
                          ? "bg-gray-200 border-gray-400 text-gray-700"
                          : "bg-red-100 border-red-400 text-red-900"
                      }`}
                    >
                      {room.roomNumber}
                      {room.label ? ` · ${room.label}` : ""}
                    </span>
                  ))}
                </div>
              </div>
            )}

            <div className="flex gap-3 mt-auto pt-2">
              {listing.status !== "OCCUPIED" ? (
                <>
                  <Link
                    href={`/book?listingId=${listing.id}`}
                    className="flex-1 text-center py-3 rounded-full bg-[#14352b] hover:bg-[#0e2820] text-white font-semibold text-sm transition-colors"
                  >
                    Book Now
                  </Link>
                  <Link
                    href={`${whatsappLink}?text=${encodeURIComponent(
                      `Hi, I want to inquire about ${listing.title}`
                    )}`}
                    target="_blank"
                    className="px-5 py-3 rounded-full bg-[#f7f1ea] border border-[#ddd3c6] text-[#14352b] hover:bg-[#14352b]/10 text-sm font-semibold transition-colors"
                  >
                    WhatsApp
                  </Link>
                </>
              ) : (
                <span className="flex-1 text-center py-3 rounded-full bg-[#f7f1ea] border border-[#ddd3c6] text-[#4a5750] text-sm font-semibold">
                  Currently Full
                </span>
              )}
            </div>
          </div>
        ))}
      </div>

      <div className="mt-14 bg-[#14352b] text-white rounded-3xl p-8 md:p-10 text-center shadow-lg">
        <h2 className="font-display text-2xl md:text-3xl mb-3">
          Need help choosing the right room?
        </h2>
        <p className="text-[#e9e2d6] mb-6 max-w-lg mx-auto">
          Reach out to our front desk on WhatsApp for personalized assistance with your
          accommodation needs.
        </p>
        <Link
          href={whatsappLink}
          target="_blank"
          className="inline-flex px-7 py-3.5 rounded-full bg-[#c9a15a] hover:bg-[#d6b06c] text-[#0e2820] font-bold transition-colors"
        >
          Chat on WhatsApp
        </Link>
      </div>
    </div>
  );
}
