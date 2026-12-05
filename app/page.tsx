import Link from "next/link";
import { prisma } from "@/lib/prisma";
import { getActiveCounts, deriveListingStatus } from "@/lib/occupancy";
import ContactForm from "@/components/ContactForm";
import FAQSection from "@/components/FAQSection";
import {
  ShieldCheck,
  Wifi,
  Zap,
  Sparkles,
  MapPin,
  Calendar,
  BedDouble,
  Clock,
  RefreshCw,
  ArrowRight,
  CheckCircle2,
  Phone,
} from "lucide-react";

export const dynamic = "force-dynamic";

export default async function Home() {
  let houses: any[] = [];
  let listings: any[] = [];
  let testimonials: any[] = [];
  let galleryImages: any[] = [];
  let settingsMap: Record<string, string> = {};
  let liveCounts: { byListing: Map<string, number>; byRoom: Map<string, number> } = {
    byListing: new Map(),
    byRoom: new Map(),
  };

  try {
    const [housesRes, listingsRes, testimonialsRes, settingsRes, galleryRes, countsRes] =
      await Promise.all([
        prisma.house.findMany({ where: { isActive: true }, orderBy: { name: "asc" } }),
        prisma.listing.findMany({
          where: { isPublished: true },
          include: { house: true },
          orderBy: { price: "asc" },
        }),
        prisma.testimonial.findMany({
          where: { isActive: true },
          orderBy: { createdAt: "desc" },
        }),
        prisma.setting.findMany(),
        prisma.galleryImage.findMany({
          include: { house: true },
          orderBy: { createdAt: "desc" },
        }),
        getActiveCounts(),
      ]);

    houses = housesRes;
    testimonials = testimonialsRes;
    galleryImages = galleryRes;
    liveCounts = countsRes;

    settingsRes.forEach((s) => {
      settingsMap[s.key] = s.value;
    });

    listings = listingsRes.map((l) => {
      const occ = liveCounts.byListing.get(l.id) ?? 0;
      const liveStatus =
        l.status === "MAINTENANCE" ? "MAINTENANCE" : deriveListingStatus(occ, l.capacity);
      return { ...l, occupied: occ, status: liveStatus };
    });
  } catch {
    // Database might not be connected yet (build time)
  }

  const whatsapp = settingsMap["whatsapp_number"] || "+2348145416775";
  const whatsappLink = `https://wa.me/${whatsapp.replace(/[^0-9]/g, "")}`;
  const contactEmail = settingsMap["contact_email"] || "info@hojhostel.com";
  const globalIntro =
    settingsMap["hostel_intro"] ||
    "House of Jesse Hostel isn't just a place to sleep — it's your comfortable, affordable, and conveniently located accommodation with flexible payment.";
  const heroImageUrl = settingsMap["hero_image_url"] || galleryImages[0]?.url || "";

  const displayListings =
    listings.length > 0
      ? listings
      : [
          {
            title: "7 Bed Spaces",
            price: 30000,
            capacity: 7,
            occupied: 0,
            status: "AVAILABLE",
            amenities: ["Shared accommodation", "Storage included", "All amenities access"],
            isFeatured: false,
          },
          {
            title: "14 Bed Spaces",
            price: 40000,
            capacity: 14,
            occupied: 0,
            status: "AVAILABLE",
            amenities: ["Premium shared space", "Extra ventilation", "All amenities access"],
            isFeatured: false,
          },
          {
            title: "Single Room A",
            price: 40000,
            capacity: 1,
            occupied: 0,
            status: "AVAILABLE",
            amenities: ["Private convenience", "Standard size", "All amenities included"],
            isFeatured: false,
          },
          {
            title: "Single Room B",
            price: 70000,
            capacity: 1,
            occupied: 0,
            status: "AVAILABLE",
            amenities: ["Maximum privacy", "Enhanced features", "Priority support"],
            isFeatured: true,
          },
        ];

  const displayHouses =
    houses.length > 0
      ? houses
      : [
          {
            name: "HOJ 1: Golden Rays Estate",
            location: "Golden Rays Estate, Olokonla, Ajah, Lagos",
            description:
              "Fully operational hostel fitted with CCTV surveillance, steady electricity, inverter/solar backup, and all essential amenities.",
          },
          {
            name: "HOJ 2: Greenland Estate",
            location: "Greenland Estate, Olokonla, Ajah, Lagos",
            description:
              "Fully launched and operational location offering shared bed spaces and private rooms to the trusted HOJ standard.",
          },
          {
            name: "HOJ 3: Golden Rays Estate",
            location: "Golden Rays Estate, Olokonla-Ajah, Lagos",
            description:
              "New expansion property currently completing final interior setup.",
          },
          {
            name: "HOJ Garden",
            location: "Jubril Estate, off DKK Bus Stop, Ajah, Lagos",
            description:
              "Upcoming Ajah location designed for quiet, comfortable, and convenient living.",
          },
        ];

  const lowestWeeklyPrice =
    displayListings.length > 0
      ? Math.min(...displayListings.map((l: any) => Number(l.price) || 30000))
      : 30000;

  const totalOpenBeds = displayListings.reduce((sum: number, l: any) => {
    if (l.status === "MAINTENANCE") return sum;
    return sum + Math.max(0, (l.capacity || 0) - (l.occupied || 0));
  }, 0);

  const todayStr = new Date().toISOString().split("T")[0];

  return (
    <div className="pb-24">
      {/* ── BLACK & ORANGE HERO ── */}
      <section
        id="home"
        className="relative bg-[#0B0907] text-white overflow-hidden border-b border-[#2A2420]"
      >
        <div className="relative mx-auto w-[min(1200px,100%-2rem)] pt-12 pb-20 md:pt-16 md:pb-24 animate-fade-in-up">
          <div className="grid grid-cols-1 lg:grid-cols-[1.15fr_0.85fr] gap-10 items-center">
            {/* Hero Left Content */}
            <div>
              <span className="inline-block text-xs font-bold uppercase tracking-widest text-[#FF5A00] mb-3">
                House of Jesse · Olokonla, Ajah, Lagos · From ₦
                {lowestWeeklyPrice.toLocaleString()}/wk
              </span>

              <h1 className="font-display font-bold text-[clamp(2.4rem,5.4vw,4.3rem)] leading-[1.04] tracking-tight text-white mb-5">
                A Home Away{" "}
                <span className="block text-[#FF5A00]">From Home in Lagos.</span>
              </h1>

              <p className="text-[#e9e2d6] text-base md:text-lg leading-relaxed max-w-xl mb-8">
                {globalIntro}
              </p>

              <div className="flex flex-wrap gap-3.5">
                <Link
                  href="/book"
                  className="inline-flex items-center justify-center gap-2 px-7 py-3.5 rounded-full font-bold bg-[#FF5A00] hover:bg-[#FFB400] text-[#000000] shadow-lg transition-colors"
                >
                  <Calendar size={17} />
                  Book Your Space
                </Link>
                <Link
                  href="/availability"
                  className="inline-flex items-center justify-center gap-2 px-6 py-3.5 rounded-full font-semibold bg-white/10 hover:bg-white/20 border border-[#FFB400]/50 text-white transition-colors"
                >
                  Check Availability
                </Link>
                <Link
                  href={whatsappLink}
                  target="_blank"
                  className="inline-flex items-center justify-center gap-2 px-6 py-3.5 rounded-full font-semibold bg-transparent hover:bg-white/10 border border-white/25 text-[#f0ebe2] transition-colors"
                >
                  <Phone size={15} className="text-[#FF5A00]" />
                  WhatsApp
                </Link>
              </div>
            </div>

            {/* Hero Right Live Panel + Real Photo (if uploaded) */}
            <div className="bg-[#16120F] border border-[#FF5A00]/30 rounded-3xl p-4 shadow-2xl flex flex-col gap-3.5">
              {heroImageUrl && (
                <div
                  className="min-h-[240px] md:min-h-[270px] rounded-2xl overflow-hidden relative border border-white/10 bg-cover bg-center"
                  style={{ backgroundImage: `url('${heroImageUrl}')` }}
                >
                  <div className="absolute inset-0 bg-gradient-to-t from-[#0B0907]/85 via-transparent to-transparent" />
                  <div className="absolute bottom-3 left-3.5 px-3 py-1 rounded-full bg-[#0B0907]/90 border border-[#FF5A00]/50 text-[#FFB400] text-xs font-semibold">
                    House of Jesse · Ajah, Lagos
                  </div>
                </div>
              )}

              <div className="p-4 rounded-2xl bg-[#0B0907] border border-white/10">
                <div className="flex items-center justify-between gap-3 mb-3 pb-3 border-b border-white/10">
                  <div>
                    <span className="text-[11px] uppercase tracking-widest font-bold text-[#FF5A00] block">
                      Live Availability
                    </span>
                    <strong className="font-display text-lg text-white">
                      Open beds right now
                    </strong>
                  </div>
                  <span className="px-3 py-1 rounded-full bg-[#FF5A00] text-[#000000] text-xs font-bold">
                    {totalOpenBeds} Open
                  </span>
                </div>

                <div className="space-y-2">
                  {displayListings.slice(0, 4).map((item: any) => {
                    const isMaint = item.status === "MAINTENANCE";
                    const open = isMaint
                      ? 0
                      : Math.max(0, (item.capacity || 0) - (item.occupied || 0));
                    return (
                      <div
                        key={item.id || item.title}
                        className="flex items-center justify-between gap-2 text-xs py-1.5 border-b border-white/5 last:border-0"
                      >
                        <div className="min-w-0">
                          <span className="text-white font-semibold truncate block">
                            {item.title}
                          </span>
                          <span className="text-[#a89f96]">
                            ₦{Number(item.price).toLocaleString()}/wk
                            {item.house?.name ? ` · ${item.house.name}` : ""}
                          </span>
                        </div>
                        <span
                          className={`px-2.5 py-0.5 rounded-full font-bold shrink-0 ${
                            isMaint
                              ? "bg-stone-700 text-stone-200"
                              : open > 0
                              ? "bg-[#FFB400]/20 text-[#FFB400] border border-[#FFB400]/40"
                              : "bg-red-500/20 text-red-300 border border-red-400/30"
                          }`}
                        >
                          {isMaint ? "Maint." : open > 0 ? `${open} open` : "Full"}
                        </span>
                      </div>
                    );
                  })}
                </div>

                <div className="mt-3 pt-2 flex items-center justify-between text-xs">
                  <Link
                    href="/book?mode=renew"
                    className="text-[#FFB400] hover:text-[#FF5A00] font-semibold inline-flex items-center gap-1"
                  >
                    <RefreshCw size={12} /> 3-Click Stay Renewal
                  </Link>
                  <Link
                    href="/availability"
                    className="text-white hover:text-[#FF5A00] font-semibold inline-flex items-center gap-1"
                  >
                    Room Map <ArrowRight size={12} />
                  </Link>
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* ── FLOATING QUICK BOOKING & AVAILABILITY BAR ── */}
      <section aria-label="Quick booking bar" className="relative z-20 -mt-10">
        <div className="mx-auto w-[min(1200px,100%-2rem)]">
          <form
            action="/book"
            method="GET"
            className="bg-white rounded-[22px] shadow-[0_14px_35px_rgba(26,20,16,0.14)] border border-[#ddd3c6] p-3.5 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-[1.3fr_1fr_1fr_auto] gap-3 items-center"
          >
            <div className="flex items-center gap-3 px-3.5 py-2 border-b sm:border-b-0 sm:border-r border-[#ddd3c6]">
              <BedDouble size={20} className="text-[#E04600] shrink-0" />
              <div className="w-full">
                <label
                  htmlFor="quick-listing"
                  className="block text-[0.74rem] font-bold uppercase tracking-wider text-[#57534e]"
                >
                  Room / Bed Space
                </label>
                <select
                  id="quick-listing"
                  name="listingId"
                  className="w-full bg-transparent text-[#1c1917] font-semibold text-sm py-0.5 focus:outline-none"
                >
                  <option value="">All Accommodations</option>
                  {displayListings.map((item: any) => (
                    <option key={item.id || item.title} value={item.id || ""}>
                      {item.title} — ₦{item.price.toLocaleString()}/wk
                    </option>
                  ))}
                </select>
              </div>
            </div>

            <div className="flex items-center gap-3 px-3.5 py-2 border-b sm:border-b-0 lg:border-r border-[#ddd3c6]">
              <Calendar size={20} className="text-[#E04600] shrink-0" />
              <div className="w-full">
                <label
                  htmlFor="quick-checkin"
                  className="block text-[0.74rem] font-bold uppercase tracking-wider text-[#57534e]"
                >
                  Check-in Date
                </label>
                <input
                  id="quick-checkin"
                  name="checkInDate"
                  type="date"
                  defaultValue={todayStr}
                  min={todayStr}
                  className="w-full bg-transparent text-[#1c1917] font-semibold text-sm py-0.5 focus:outline-none"
                />
              </div>
            </div>

            <div className="flex items-center gap-3 px-3.5 py-2">
              <Clock size={20} className="text-[#E04600] shrink-0" />
              <div className="w-full">
                <label
                  htmlFor="quick-mode"
                  className="block text-[0.74rem] font-bold uppercase tracking-wider text-[#57534e]"
                >
                  Booking Type
                </label>
                <select
                  id="quick-mode"
                  name="mode"
                  className="w-full bg-transparent text-[#1c1917] font-semibold text-sm py-0.5 focus:outline-none"
                >
                  <option value="new">New Booking</option>
                  <option value="renew">Extend / Renew Stay (3 Clicks)</option>
                </select>
              </div>
            </div>

            <button
              type="submit"
              className="w-full lg:w-auto px-7 py-4 rounded-full bg-[#111111] hover:bg-[#000000] text-white font-semibold text-sm transition-colors whitespace-nowrap"
            >
              Proceed to Booking
            </button>
          </form>
        </div>
      </section>

      {/* ── TRUST STRIP ── */}
      <section aria-label="Why stay with us" className="pt-10 pb-4">
        <div className="mx-auto w-[min(1200px,100%-2rem)]">
          <ul className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-5 gap-4 bg-white/80 border border-[#ddd3c6] rounded-2xl p-5">
            <li className="flex items-center gap-3 font-semibold text-sm text-[#1c1917]">
              <ShieldCheck size={26} className="text-[#E04600] shrink-0" />
              <span>Safe &amp; secure environment</span>
            </li>
            <li className="flex items-center gap-3 font-semibold text-sm text-[#1c1917] lg:border-l lg:border-[#ddd3c6] lg:pl-4">
              <Zap size={26} className="text-[#E04600] shrink-0" />
              <span>Steady power &amp; solar</span>
            </li>
            <li className="flex items-center gap-3 font-semibold text-sm text-[#1c1917] lg:border-l lg:border-[#ddd3c6] lg:pl-4">
              <Wifi size={26} className="text-[#E04600] shrink-0" />
              <span>Free high-speed Wi-Fi</span>
            </li>
            <li className="flex items-center gap-3 font-semibold text-sm text-[#1c1917] lg:border-l lg:border-[#ddd3c6] lg:pl-4">
              <Sparkles size={26} className="text-[#E04600] shrink-0" />
              <span>Modern clean facilities</span>
            </li>
            <li className="flex items-center gap-3 font-semibold text-sm text-[#1c1917] lg:border-l lg:border-[#ddd3c6] lg:pl-4">
              <MapPin size={26} className="text-[#E04600] shrink-0" />
              <span>Prime Ajah locations</span>
            </li>
          </ul>
        </div>
      </section>

      <div className="mx-auto w-[min(1200px,100%-2rem)] space-y-16 pt-10">
        {/* ── ROOMS / OUR ACCOMMODATIONS ── */}
        <section id="pricing" className="scroll-mt-24">
          <div className="grid grid-cols-1 lg:grid-cols-[1fr_2.4fr] gap-8 items-start">
            <div>
              <span className="inline-block text-xs font-bold uppercase tracking-widest text-[#E04600] mb-2">
                Weekly &amp; Monthly Stays
              </span>
              <h2 className="font-display font-medium text-[clamp(2rem,3.6vw,2.8rem)] leading-[1.1] text-[#111111] mb-4">
                Comfortable rooms for every stay
              </h2>
              <p className="text-[#57534e] text-base leading-relaxed mb-6">
                Clean, quiet bed spaces and private rooms across our Ajah locations with power,
                water, Wi-Fi, and security done right.
              </p>
              <div className="flex flex-wrap gap-3">
                <Link
                  href="/availability"
                  className="inline-flex items-center gap-2 px-6 py-3 rounded-full bg-[#111111] hover:bg-[#000000] text-white font-semibold text-sm transition-colors"
                >
                  View live availability
                </Link>
                <Link
                  href="/pricing"
                  className="inline-flex items-center gap-2 px-5 py-3 rounded-full border border-[#111111] text-[#111111] hover:bg-[#111111]/5 font-semibold text-sm transition-colors"
                >
                  Full pricing details
                </Link>
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-5">
              {displayListings.map((item: any) => {
                const uploadedPhoto =
                  Array.isArray(item.images) && item.images.length > 0 ? item.images[0] : null;
                return (
                  <article
                    key={item.id || item.title}
                    className={`bg-white rounded-2xl overflow-hidden border flex flex-col shadow-[0_10px_28px_rgba(26,20,16,0.06)] transition-transform hover:-translate-y-1 relative ${
                      item.isFeatured
                        ? "border-[#FF5A00] ring-1 ring-[#FF5A00]/40"
                        : "border-[#ddd3c6]"
                    }`}
                  >
                    {uploadedPhoto && (
                      <div
                        className="aspect-[16/10] bg-[#cfc3b2] bg-cover bg-center relative"
                        style={{ backgroundImage: `url('${uploadedPhoto}')` }}
                      />
                    )}

                    {item.isFeatured && (
                      <span className="absolute top-3 right-3 bg-[#FF5A00] text-[#000000] text-xs font-bold px-3 py-1 rounded-full shadow">
                        Premium
                      </span>
                    )}

                    <div className="p-6 flex-1 flex flex-col">
                      <h3 className="font-display font-semibold text-xl text-[#111111] mb-1">
                        {item.title}
                      </h3>
                      {item.house && (
                        <p className="text-xs text-[#57534e] font-medium mb-2">{item.house.name}</p>
                      )}
                      <p className="text-[#111111] font-bold text-xl mb-4">
                        ₦{item.price.toLocaleString()}
                        <span className="text-xs text-[#57534e] font-normal"> / week</span>
                      </p>

                      <ul className="space-y-2 mb-5 text-sm text-[#57534e] flex-1">
                        {(item.amenities && item.amenities.length > 0
                          ? item.amenities
                          : ["Access to all amenities", "Flexible duration"]
                        )
                          .slice(0, 4)
                          .map((f: string) => (
                            <li key={f} className="flex items-center gap-2 text-[#1c1917]">
                              <CheckCircle2 size={15} className="text-[#E04600] shrink-0" />
                              <span>{f}</span>
                            </li>
                          ))}
                      </ul>

                      <div className="pt-4 mt-auto border-t border-[#ddd3c6] flex items-center justify-between">
                        <Link
                          href={item.id ? `/book?listingId=${item.id}` : "/book"}
                          className="font-semibold text-sm text-[#111111] border-b-2 border-[#FF5A00] pb-0.5 hover:text-[#E04600] inline-flex items-center gap-1.5"
                        >
                          Inquire / Book <ArrowRight size={14} />
                        </Link>
                        <Link
                          href="/availability"
                          className="text-xs font-semibold text-[#57534e] hover:text-[#111111]"
                        >
                          Check availability
                        </Link>
                      </div>
                    </div>
                  </article>
                );
              })}
            </div>
          </div>
        </section>

        {/* ── ABOUT HOUSE OF JESSE & WHO IS IT FOR ── */}
        <section id="about" className="scroll-mt-24">
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
            <div className="bg-white border border-[#ddd3c6] rounded-2xl p-8 md:p-10 shadow-sm">
              <span className="inline-block text-xs font-bold uppercase tracking-widest text-[#E04600] mb-2">
                Our Story &amp; Standard
              </span>
              <h2 className="font-display text-2xl md:text-3xl text-[#111111] mb-4">
                About House of Jesse
              </h2>
              <p className="text-[#1c1917] leading-relaxed mb-4">
                House of Jesse (HOJ) Hostel is a bed space hostel providing safe, clean, and
                comfortable accommodation in the Ajah axis of Lagos. We operate across
                well-structured properties with all essential amenities for modern living.
              </p>
              <p className="text-[#57534e] leading-relaxed mb-4">
                Our hostel model offers affordable bed spaces and private rooms, making quality
                accommodation accessible to a wider range of guests. Whether you need a space for a
                night, a week, or several months, HOJ is designed for comfort and trust.
              </p>
              <p className="text-[#57534e] leading-relaxed">
                We cater to starters, NYSC members, students, young professionals, and travelers
                who value clean spaces, security, and a welcoming environment at an honest price.
              </p>
            </div>

            <div className="bg-white border border-[#ddd3c6] rounded-2xl p-8 md:p-10 shadow-sm">
              <span className="inline-block text-xs font-bold uppercase tracking-widest text-[#E04600] mb-2">
                Tailored For You
              </span>
              <h2 className="font-display text-2xl md:text-3xl text-[#111111] mb-4">
                Who Is It For?
              </h2>
              <div className="grid gap-3">
                {[
                  "🎓 Students seeking affordable accommodation near campus or work areas",
                  "🏅 NYSC members looking for a reliable, safe base during service year",
                  "💼 Young professionals who need a clean, convenient space in Lagos",
                  "✈️ Travelers and visitors needing short-term comfortable lodging",
                  "🌱 Starters beginning their Lagos journey who need an affordable base",
                ].map((item) => (
                  <div
                    key={item}
                    className="p-3.5 rounded-xl bg-[#f7f1ea] border border-[#ddd3c6] text-[#1c1917] font-medium text-sm leading-relaxed"
                  >
                    {item}
                  </div>
                ))}
              </div>
            </div>
          </div>
        </section>

        {/* ── PREMIUM AMENITIES ── */}
        <section id="amenities" className="scroll-mt-24">
          <div className="mb-8">
            <span className="inline-block text-xs font-bold uppercase tracking-widest text-[#E04600] mb-2">
              Included With Your Stay
            </span>
            <h2 className="font-display text-3xl md:text-4xl text-[#111111] tracking-tight mb-2">
              Premium Amenities
            </h2>
            <p className="text-[#57534e] max-w-2xl">
              Everything you need for a comfortable, productive, and secure stay.
            </p>
          </div>
          <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-5 gap-4">
            {[
              { icon: "🎥", title: "CCTV Surveillance", desc: "24/7 security monitoring" },
              { icon: "⚡", title: "Steady Electricity", desc: "Reliable power supply" },
              { icon: "🔋", title: "Backup Generator", desc: "Uninterrupted power" },
              { icon: "☀️", title: "Inverter / Solar", desc: "Renewable energy backup" },
              { icon: "💧", title: "Water Supply", desc: "Constant clean water" },
              { icon: "📶", title: "High-Speed Wi-Fi", desc: "Fast internet access" },
              { icon: "🗄️", title: "Wardrobes & Storage", desc: "Secure personal space" },
              { icon: "🧹", title: "Cleaning Services", desc: "Regular maintenance" },
              { icon: "🍳", title: "Kitchen Access", desc: "Self-catering available" },
              { icon: "🅿️", title: "Parking Space", desc: "Vehicle convenience" },
            ].map((a) => (
              <div
                key={a.title}
                className="bg-white border border-[#ddd3c6] rounded-2xl p-5 text-center shadow-sm hover:-translate-y-1 transition-transform"
              >
                <div className="w-12 h-12 mx-auto rounded-2xl bg-[#111111] text-[#FF5A00] flex items-center justify-center text-xl mb-3 shadow-sm">
                  {a.icon}
                </div>
                <h3 className="font-bold text-sm text-[#111111] mb-1">{a.title}</h3>
                <p className="text-xs text-[#57534e]">{a.desc}</p>
              </div>
            ))}
          </div>
        </section>

        {/* ── OUR LOCATIONS ── */}
        <section id="locations" className="scroll-mt-24">
          <div className="mb-8 flex flex-col sm:flex-row sm:items-end justify-between gap-4">
            <div>
              <span className="inline-block text-xs font-bold uppercase tracking-widest text-[#E04600] mb-2">
                Ajah Axis, Lagos
              </span>
              <h2 className="font-display text-3xl md:text-4xl text-[#111111] tracking-tight mb-2">
                Our Locations
              </h2>
              <p className="text-[#57534e] max-w-2xl">
                Well-located properties in the Olokonla and Ajah axis of Lagos.
              </p>
            </div>
            <Link
              href="/locations"
              className="inline-flex items-center gap-1.5 text-sm font-semibold text-[#111111] hover:text-[#E04600]"
            >
              View full location details <ArrowRight size={15} />
            </Link>
          </div>
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
            {displayHouses.map((house: any, idx: number) => (
              <div
                key={house.id || idx}
                className="bg-white border border-[#ddd3c6] rounded-2xl p-8 md:p-10 shadow-sm flex flex-col"
              >
                <div className="inline-flex items-center gap-1.5 text-xs font-bold text-[#111111] bg-[#f7f1ea] border border-[#ddd3c6] px-3 py-1 rounded-full w-fit mb-3">
                  <MapPin size={13} className="text-[#E04600]" />
                  {house.location}
                </div>
                <h3 className="font-display text-2xl text-[#111111] mb-3">{house.name}</h3>
                <p className="text-[#57534e] leading-relaxed mb-6 flex-1">{house.description}</p>
                <div className="flex flex-wrap gap-4 items-center pt-4 border-t border-[#ddd3c6]">
                  <Link
                    href="/availability"
                    className="inline-flex items-center gap-1.5 text-[#111111] font-bold hover:text-[#E04600] transition-colors text-sm"
                  >
                    Check Availability <ArrowRight size={15} />
                  </Link>
                  <Link
                    href="#gallery"
                    className="inline-flex items-center text-[#57534e] font-semibold hover:text-[#111111] transition-colors text-sm"
                  >
                    View Gallery
                  </Link>
                </div>
              </div>
            ))}
          </div>
        </section>

        {/* ── GALLERY ── */}
        <section id="gallery" className="scroll-mt-24">
          <div className="mb-8">
            <span className="inline-block text-xs font-bold uppercase tracking-widest text-[#E04600] mb-2">
              Inside HOJ Hostel
            </span>
            <h2 className="font-display text-3xl md:text-4xl text-[#111111] tracking-tight mb-2">
              Gallery
            </h2>
            <p className="text-[#57534e] max-w-2xl">
              A glimpse into the HOJ Hostel living experience.
            </p>
          </div>

          {galleryImages.length > 0 ? (
            <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-4">
              {galleryImages.map((img: any) => (
                <div
                  key={img.id}
                  className="rounded-2xl overflow-hidden border border-[#ddd3c6] bg-white relative shadow-md aspect-[4/3]"
                >
                  <img
                    src={img.url}
                    alt={img.caption || "HOJ Hostel gallery"}
                    className="w-full h-full object-cover transition-transform duration-500 hover:scale-105"
                  />
                  {img.caption && (
                    <div className="absolute bottom-0 left-0 right-0 p-3 bg-gradient-to-t from-[#0B0907]/90 to-transparent">
                      <span className="text-white text-sm font-medium">{img.caption}</span>
                    </div>
                  )}
                </div>
              ))}
            </div>
          ) : (
            <div className="bg-white border border-[#ddd3c6] rounded-2xl p-10 text-center shadow-sm">
              <div className="w-14 h-14 mx-auto rounded-2xl bg-[#111111] text-[#FF5A00] flex items-center justify-center text-2xl mb-4">
                🏠
              </div>
              <h3 className="font-display text-xl text-[#111111] mb-2">
                Hostel Photos Uploaded via Admin
              </h3>
              <p className="text-[#57534e] text-sm max-w-md mx-auto">
                Real property photos for HOJ locations will appear here as soon as they are
                uploaded in Admin &gt; Gallery.
              </p>
            </div>
          )}
        </section>

        {/* ── FAQ ── */}
        <FAQSection />

        {/* ── TESTIMONIALS ── */}
        <section id="testimonials" className="scroll-mt-24">
          <div className="mb-8">
            <span className="inline-block text-xs font-bold uppercase tracking-widest text-[#E04600] mb-2">
              Resident Reviews
            </span>
            <h2 className="font-display text-3xl md:text-4xl text-[#111111] tracking-tight mb-2">
              What Our Guests Say
            </h2>
            <p className="text-[#57534e] max-w-2xl">Real experiences from real residents.</p>
          </div>

          {testimonials.length > 0 ? (
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
              {testimonials.map((t: any) => (
                <div
                  key={t.id}
                  className="bg-white border border-[#ddd3c6] rounded-2xl p-8 relative shadow-sm flex flex-col"
                >
                  <div className="flex items-center gap-1 text-[#FF5A00] mb-4 text-base">
                    {Array(t.rating).fill("★").join("")}
                  </div>
                  <p className="text-[#1c1917] text-sm leading-relaxed mb-6 italic flex-1">
                    &ldquo;{t.content}&rdquo;
                  </p>
                  <div className="border-t border-[#ddd3c6] pt-4 mt-auto">
                    <strong className="block text-[#111111] text-sm">{t.authorName}</strong>
                    {t.role && <span className="text-xs text-[#57534e]">{t.role}</span>}
                  </div>
                </div>
              ))}
            </div>
          ) : (
            <div className="bg-white border border-[#ddd3c6] rounded-2xl p-10 text-center shadow-sm">
              <div className="w-14 h-14 mx-auto rounded-full bg-[#111111] text-[#FF5A00] flex items-center justify-center text-2xl mb-4">
                💬
              </div>
              <h3 className="font-display text-xl text-[#111111] mb-2">Client Testimonials</h3>
              <p className="text-[#57534e] text-sm max-w-lg mx-auto">
                Reviews from our residents will be showcased here.
              </p>
            </div>
          )}
        </section>

        {/* ── BOOKING / 3-CLICK RENEWAL CTA BANNER ── */}
        <section id="book">
          <div className="rounded-3xl p-8 md:p-12 bg-[#111111] text-white border border-[#000000] shadow-xl">
            <div className="flex flex-col lg:flex-row items-start lg:items-center justify-between gap-8">
              <div>
                <span className="inline-block text-xs font-bold uppercase tracking-widest text-[#FF5A00] mb-2">
                  Instant Booking &amp; 3-Click Resident Renewal · 3% Loyalty Discount on 5+ Renewals
                </span>
                <h2 className="font-display text-[clamp(1.8rem,3.2vw,2.6rem)] text-white tracking-tight mb-3">
                  Ready to book or extend your stay?
                </h2>
                <p className="text-[#e9e2d6] max-w-xl leading-relaxed">
                  Submit a new booking request online, renew your current stay in 3 clicks with
                  automatic detail autofill, or chat directly with our front desk on WhatsApp.
                </p>
              </div>
              <div className="flex flex-wrap gap-3 shrink-0">
                <Link
                  href="/book"
                  className="px-7 py-3.5 rounded-full bg-[#FF5A00] hover:bg-[#FFB400] text-[#000000] font-bold text-center transition-colors"
                >
                  Book Online
                </Link>
                <Link
                  href="/book?mode=renew"
                  className="px-7 py-3.5 rounded-full bg-white/10 hover:bg-white/20 border border-[#FFB400]/50 text-white font-semibold text-center transition-colors"
                >
                  Extend / Renew Stay
                </Link>
                <Link
                  href={whatsappLink}
                  target="_blank"
                  className="px-7 py-3.5 rounded-full bg-transparent hover:bg-white/10 border border-white/30 text-white font-semibold text-center transition-colors"
                >
                  Book via WhatsApp
                </Link>
              </div>
            </div>
          </div>
        </section>

        {/* ── CONTACT ── */}
        <section id="contact" className="scroll-mt-24">
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-6 items-start">
            <div className="bg-white border border-[#ddd3c6] rounded-2xl p-8 md:p-10 shadow-sm">
              <span className="inline-block text-xs font-bold uppercase tracking-widest text-[#E04600] mb-2">
                Front Desk &amp; Inquiries
              </span>
              <h2 className="font-display text-2xl md:text-3xl text-[#111111] mb-6">
                Get in Touch
              </h2>
              <div className="space-y-3.5">
                {[
                  { label: "Brand", value: "HOJ Hostel / House of Jesse" },
                  { label: "WhatsApp / Booking", value: whatsapp },
                  { label: "Email", value: contactEmail },
                  ...displayHouses.slice(0, 4).map((h: any) => ({
                    label: h.name,
                    value: h.location,
                  })),
                  {
                    label: "Suitable For",
                    value: "Students, NYSC members, professionals, travelers",
                  },
                ].map((c) => (
                  <div
                    key={c.label}
                    className="p-4 rounded-xl bg-[#f7f1ea] border border-[#ddd3c6]"
                  >
                    <strong className="block text-xs uppercase tracking-wider text-[#111111] mb-1">
                      {c.label}
                    </strong>
                    <span className="text-[#1c1917] text-sm font-medium">{c.value}</span>
                  </div>
                ))}
              </div>
              <Link
                href={whatsappLink}
                target="_blank"
                className="inline-flex items-center justify-center mt-6 px-7 py-3.5 rounded-full bg-[#111111] hover:bg-[#000000] text-white font-semibold text-sm transition-colors"
              >
                Chat on WhatsApp
              </Link>
            </div>
            <ContactForm />
          </div>
        </section>
      </div>
    </div>
  );
}
