import Link from "next/link";
import { prisma } from "@/lib/prisma";
import { MapPin } from "lucide-react";

export const dynamic = "force-dynamic";

export const metadata = {
  title: "Our Locations | HOJ Hostel",
  description: "Find House of Jesse Hostel locations in Olokonla and Olokonla Ajah, Lagos State.",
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
            location: "Olokonla, Ajah, Lagos",
            description:
              "Our primary, fully operational hostel location. Equipped with CCTV surveillance, steady electricity, backup generator, inverter/solar support, constant water supply, high-speed Wi-Fi, wardrobes, cleaning services, kitchen access, and parking space.",
            images: [
              "https://images.unsplash.com/photo-1522708323590-d24dbb6b0267?auto=format&fit=crop&w=1200&q=80",
            ],
          },
          {
            id: "2",
            name: "HOJ 2: Greenland Estate",
            location: "Olokonla Ajah, Lagos",
            description:
              "Our second location in Greenland Estate. We are currently finalizing our premium setup to offer the highest level of comfort. Same trusted HOJ standards applied.",
            images: [],
          },
        ];

  return (
    <div className="mx-auto w-[min(1200px,100%-2rem)] py-14">
      <div className="mb-10">
        <span className="inline-block text-xs font-bold uppercase tracking-widest text-[#a8803c] mb-2">
          Ajah Axis, Lagos
        </span>
        <h1 className="font-display text-4xl md:text-5xl text-[#14352b] tracking-tight mb-3">
          Our Locations
        </h1>
        <p className="text-[#4a5750] text-lg max-w-2xl">
          House of Jesse operates across multiple well-located properties in the Olokonla, Ajah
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
                  <div className="absolute inset-0 bg-gradient-to-t from-[#0e2820]/80 to-transparent" />
                  <div className="absolute bottom-4 left-5 right-5">
                    <span className="px-3.5 py-1 bg-[#c9a15a] text-[#0e2820] text-xs font-bold rounded-full shadow">
                      Active Property
                    </span>
                  </div>
                </div>
              ) : (
                <div className="h-[260px] bg-[#14352b] text-white flex items-center justify-center relative border-b border-[#ddd3c6]">
                  <div className="text-center px-6">
                    <div className="w-16 h-16 mx-auto rounded-2xl bg-[#c9a15a]/20 border border-[#c9a15a]/40 flex items-center justify-center text-2xl mb-3">
                      🏗️
                    </div>
                    <p className="text-[#e9e2d6] text-sm font-medium">
                      More pictures coming soon
                    </p>
                  </div>
                </div>
              )}

              <div className="p-7 flex-1 flex flex-col">
                <div className="inline-flex items-center gap-1.5 text-xs font-bold text-[#14352b] bg-[#f7f1ea] border border-[#ddd3c6] px-3 py-1 rounded-full w-fit mb-3">
                  <MapPin size={13} className="text-[#a8803c]" />
                  {house.location}
                </div>
                <h2 className="font-display text-2xl text-[#14352b] mb-2">{house.name}</h2>
                <p className="text-[#4a5750] leading-relaxed mt-2 mb-6 flex-1">
                  {house.description}
                </p>
                <div className="flex gap-3 mt-auto">
                  <Link
                    href="/availability"
                    className="flex-1 text-center py-3 rounded-full bg-[#14352b] hover:bg-[#0e2820] text-white font-semibold text-sm transition-colors"
                  >
                    Check Availability
                  </Link>
                  <Link
                    href={house.whatsappLink || `https://wa.me/2348145416775`}
                    target="_blank"
                    className="px-6 py-3 rounded-full bg-[#f7f1ea] border border-[#ddd3c6] text-[#14352b] hover:bg-[#14352b]/10 font-semibold text-sm transition-colors"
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
        <h2 className="font-display text-2xl text-[#14352b] mb-6">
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
              <p className="text-sm text-[#1b2420] font-semibold">{a.label}</p>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}
