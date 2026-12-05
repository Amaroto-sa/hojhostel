import Link from "next/link";
import { prisma } from "@/lib/prisma";
import { MapPin } from "lucide-react";

export const dynamic = "force-dynamic";

export const metadata = {
  title: "Our Locations | HOJ Hostel",
  description: "Find House of Jesse Hostel locations in Olokonla and Ajah, Lagos State.",
};

export default async function LocationsPage() {
  let houses: any[] = [];
  try {
    const fetchedHouses = await prisma.house.findMany({
      where: { isActive: true },
      include: { galleryImages: { orderBy: { createdAt: "desc" } } },
      orderBy: { name: "asc" },
    });

    const settings = await prisma.setting.findMany();
    const settingsMap: Record<string, string> = {};
    settings.forEach((s) => {
      settingsMap[s.key] = s.value;
    });
    const whatsapp = settingsMap["whatsapp_number"] || "2348145416775";
    const whatsappLinkNumber = whatsapp.replace(/\D/g, "");

    houses = fetchedHouses.map((h) => ({
      ...h,
      displayPhotos:
        h.galleryImages.length > 0 ? h.galleryImages.map((g) => g.url) : h.images,
      whatsappLink: `https://wa.me/${whatsappLinkNumber}?text=${encodeURIComponent(
        "Hi, I want to inquire about " + h.name
      )}`,
    }));
  } catch {}

  const displayHouses =
    houses.length > 0
      ? houses
      : [
          {
            id: "1",
            name: "HOJ 1: Golden Rays Estate",
            location: "Golden Rays Estate, Olokonla, Ajah, Lagos",
            description:
              "Our primary, fully operational hostel location. Equipped with CCTV surveillance, steady electricity, backup generator, inverter/solar support, constant water supply, high-speed Wi-Fi, wardrobes, cleaning services, kitchen access, and parking space.",
            images: [],
          },
          {
            id: "2",
            name: "HOJ 2: Greenland Estate",
            location: "Greenland Estate, Olokonla, Ajah, Lagos",
            description:
              "Fully launched and operational location in Greenland Estate offering shared bed spaces and private rooms to the trusted HOJ standard.",
            images: [],
          },
          {
            id: "3",
            name: "HOJ 3: Golden Rays Estate",
            location: "Golden Rays Estate, Olokonla-Ajah, Lagos",
            description:
              "New expansion property currently completing final interior setup.",
            images: [],
          },
          {
            id: "4",
            name: "HOJ Garden",
            location: "Jubril Estate, off DKK Bus Stop, Ajah, Lagos",
            description:
              "Upcoming Ajah location designed for quiet, comfortable, and convenient living.",
            images: [],
          },
        ];

  return (
    <div className="mx-auto w-[min(1200px,100%-2rem)] py-14">
      <div className="mb-10">
        <span className="inline-block text-xs font-bold uppercase tracking-widest text-[#E04600] mb-2">
          Ajah Axis, Lagos
        </span>
        <h1 className="font-display text-4xl md:text-5xl text-[#111111] tracking-tight mb-3">
          Our Locations
        </h1>
        <p className="text-[#57534e] text-lg max-w-2xl">
          House of Jesse operates across multiple well-located properties in the Olokonla and Ajah
          axis of Lagos.
        </p>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6 mb-14">
        {displayHouses.map((house: any) => {
          const displayPhotos = house.displayPhotos || house.images || [];
          const hasImage = displayPhotos.length > 0;
          return (
            <div
              key={house.id}
              className="bg-white border border-[#ddd3c6] rounded-2xl overflow-hidden shadow-sm flex flex-col"
            >
              {hasImage ? (
                <div
                  className="h-[260px] bg-cover bg-center relative"
                  style={{ backgroundImage: `url('${displayPhotos[0]}')` }}
                >
                  <div className="absolute inset-0 bg-gradient-to-t from-[#0B0907]/80 to-transparent" />
                  <div className="absolute bottom-4 left-5 right-5">
                    <span className="px-3.5 py-1 bg-[#FF5A00] text-[#000000] text-xs font-bold rounded-full shadow">
                      Active Property
                    </span>
                  </div>
                </div>
              ) : (
                <div className="h-[220px] bg-[#111111] text-white flex items-center justify-center relative border-b border-[#ddd3c6]">
                  <div className="text-center px-6">
                    <div className="w-14 h-14 mx-auto rounded-2xl bg-[#FF5A00]/20 border border-[#FF5A00]/40 flex items-center justify-center text-2xl mb-3">
                      🏠
                    </div>
                    <p className="text-[#e9e2d6] text-sm font-medium">
                      Photos coming soon
                    </p>
                  </div>
                </div>
              )}

              <div className="p-7 flex-1 flex flex-col">
                <div className="inline-flex items-center gap-1.5 text-xs font-bold text-[#111111] bg-[#f7f1ea] border border-[#ddd3c6] px-3 py-1 rounded-full w-fit mb-3">
                  <MapPin size={13} className="text-[#E04600]" />
                  {house.location}
                </div>
                <h2 className="font-display text-2xl text-[#111111] mb-2">{house.name}</h2>
                <p className="text-[#57534e] leading-relaxed mt-2 mb-6 flex-1">
                  {house.description}
                </p>
                <div className="flex gap-3 mt-auto">
                  <Link
                    href="/availability"
                    className="flex-1 text-center py-3 rounded-full bg-[#111111] hover:bg-[#000000] text-white font-semibold text-sm transition-colors"
                  >
                    Check Availability
                  </Link>
                  <Link
                    href={house.whatsappLink || `https://wa.me/2348145416775`}
                    target="_blank"
                    className="px-6 py-3 rounded-full bg-[#f7f1ea] border border-[#ddd3c6] text-[#111111] hover:bg-[#111111]/10 font-semibold text-sm transition-colors"
                  >
                    WhatsApp
                  </Link>
                </div>
              </div>
            </div>
          );
        })}
      </div>

      {/* Amenities across all locations */}
      <div className="bg-white border border-[#ddd3c6] rounded-2xl p-8 md:p-10 shadow-sm">
        <h2 className="font-display text-2xl text-[#111111] mb-6">
          Amenities Across All Locations
        </h2>
        <div className="grid grid-cols-2 md:grid-cols-5 gap-4">
          {[
            { icon: "🎥", label: "CCTV Surveillance" },
            { icon: "⚡", label: "Steady Electricity" },
            { icon: "🔋", label: "Backup Generator" },
            { icon: "☀️", label: "Solar/Inverter" },
            { icon: "💧", label: "Water Supply" },
            { icon: "📶", label: "High-Speed Wi-Fi" },
            { icon: "🗄️", label: "Wardrobes & Storage" },
            { icon: "🧹", label: "Cleaning Services" },
            { icon: "🍳", label: "Kitchen Access" },
            { icon: "🅿️", label: "Parking Space" },
          ].map((a) => (
            <div
              key={a.label}
              className="p-4 rounded-xl bg-[#f7f1ea] border border-[#ddd3c6] text-center transition hover:-translate-y-0.5"
            >
              <div className="text-2xl mb-2">{a.icon}</div>
              <p className="text-sm text-[#1c1917] font-semibold">{a.label}</p>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}
