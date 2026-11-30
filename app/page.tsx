import Link from "next/link";
import { prisma } from "@/lib/prisma";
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

// Ensure the page fetches fresh data from the database
export const dynamic = "force-dynamic";

const DEFAULT_ROOM_PHOTOS = [
  "https://images.unsplash.com/photo-1522708323590-d24dbb6b0267?auto=format&fit=crop&w=900&q=80",
  "https://images.unsplash.com/photo-1505693416388-ac5ce068fe85?auto=format&fit=crop&w=900&q=80",
  "https://images.unsplash.com/photo-1595526114035-0d45ed16cfbf?auto=format&fit=crop&w=900&q=80",
  "https://images.unsplash.com/photo-1560448204-e02f11c3d0e2?auto=format&fit=crop&w=900&q=80",
];

export default async function Home() {
  let houses: any[] = [];
  let listings: any[] = [];
  let testimonials: any[] = [];
  let galleryImages: any[] = [];
  let settingsMap: Record<string, string> = {};

  try {
    houses = await prisma.house.findMany({ where: { isActive: true }, orderBy: { name: "asc" } });
    listings = await prisma.listing.findMany({
      where: { isPublished: true },
      include: { house: true },
      orderBy: { price: "asc" },
    });
    testimonials = await prisma.testimonial.findMany({
      where: { isActive: true },
      orderBy: { createdAt: "desc" },
    });

    const settings = await prisma.setting.findMany();
    settings.forEach((s) => {
      settingsMap[s.key] = s.value;
    });

    galleryImages = await prisma.galleryImage.findMany({
      include: { house: true },
      orderBy: { createdAt: "desc" },
    });
  } catch {
    // Database might not be connected yet (build time)
  }

  const whatsapp = settingsMap["whatsapp_number"] || "+2348145416775";
  const whatsappLink = `https://wa.me/${whatsapp.replace(/[^0-9]/g, "")}`;
  const globalIntro =
    settingsMap["hostel_intro"] ||
    "House of Jesse Hostel isn't just a place to sleep — it's your comfortable, affordable, and conveniently located accommodation with flexible payment.";
  const heroImageUrl =
    settingsMap["hero_image_url"] ||
    "https://images.unsplash.com/photo-1522708323590-d24dbb6b0267?auto=format&fit=crop&w=1200&q=80";

  const displayListings =
    listings.length > 0
      ? listings
      : [
          {
            title: "7 Bed Spaces",
            price: 30000,
            amenities: ["Shared accommodation", "Storage included", "All amenities access"],
            isFeatured: false,
          },
          {
            title: "14 Bed Spaces",
            price: 40000,
            amenities: ["Premium shared space", "Extra ventilation", "All amenities access"],
            isFeatured: false,
          },
          {
            title: "Single Room A",
            price: 40000,
            amenities: ["Private convenience", "Standard size", "All amenities included"],
            isFeatured: false,
          },
          {
            title: "Single Room B",
            price: 70000,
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
            location: "Olokonla, Ajah, Lagos",
            description:
              "Our primary operational location. Fully fitted with CCTV, steady electricity, and all premium amenities.",
          },
          {
            name: "HOJ 2: Greenland Estate",
            location: "Olokonla Ajah, Lagos",
            description:
              "Our second location. We are currently finalizing our premium setup to offer the highest level of comfort.",
          },
        ];

  const todayStr = new Date().toISOString().split("T")[0];

  return (
    <div className="pb-24">
      {/* ── ENHANCED CHRISTMAS HOSPITALITY HERO ── */}
      <section
        id="home"
        className="relative bg-[#0e2820] text-white overflow-hidden border-b border-[#14352b]"
      >
        {/* Background photograph with rich evergreen overlay */}
        <div
          className="absolute inset-0 bg-cover bg-center opacity-25"
          style={{ backgroundImage: `url('${heroImageUrl}')` }}
          aria-hidden="true"
        />
        <div
          className="absolute inset-0 bg-gradient-to-r from-[#0e2820] via-[#0e2820]/95 to-[#14352b]/80"
          aria-hidden="true"
        />

        <div className="relative mx-auto w-[min(1200px,100%-2rem)] pt-12 pb-20 md:pt-16 md:pb-24">
          <div className="grid grid-cols-1 lg:grid-cols-[1.15fr_0.85fr] gap-10 items-center">
            {/* Hero Left Content */}
            <div>
              <div className="inline-flex items-center gap-2 px-4 py-1.5 rounded-full bg-[#c9a15a]/20 border border-[#c9a15a]/45 text-[#f3dfb8] text-xs sm:text-sm font-semibold mb-5">
                <Sparkles size={15} className="text-[#c9a15a]" />
                <span>This Christmas, stay in comfort · Safe · Clean · Ajah, Lagos</span>
              </div>

              <h1 className="font-display font-medium text-[clamp(2.5rem,5.6vw,4.6rem)] leading-[1.04] tracking-tight text-white mb-5">
                A Home Away{" "}
                <span className="block text-[#c9a15a]">From Home in Lagos.</span>
              </h1>

              <p className="text-[#f0ebe2] text-base md:text-lg leading-relaxed max-w-xl mb-8">
                {globalIntro}
              </p>

              <div className="flex flex-wrap gap-3.5 mb-8">
                <Link
                  href="/book"
                  className="inline-flex items-center justify-center gap-2 px-7 py-3.5 rounded-full font-semibold bg-[#c9a15a] hover:bg-[#d6b06c] text-[#0e2820] shadow-lg transition-colors"
                >
                  <Calendar size={17} />
                  Book Your Room
                </Link>
                <Link
                  href="/book?mode=renew"
                  className="inline-flex items-center justify-center gap-2 px-6 py-3.5 rounded-full font-semibold bg-white/10 hover:bg-white/20 border border-[#c9a15a]/50 text-white transition-colors"
                >
                  <RefreshCw size={16} className="text-[#c9a15a]" />
                  Extend / Renew Stay
                </Link>
                <Link
                  href="/availability"
                  className="inline-flex items-center justify-center gap-2 px-6 py-3.5 rounded-full font-semibold bg-white/10 hover:bg-white/15 border border-white/25 text-white transition-colors"
                >
                  Check Availability
                </Link>
                <Link
                  href={whatsappLink}
                  target="_blank"
                  className="inline-flex items-center justify-center gap-2 px-6 py-3.5 rounded-full font-semibold bg-transparent hover:bg-white/10 border border-white/25 text-[#f0ebe2] transition-colors"
                >
                  <Phone size={15} className="text-[#c9a15a]" />
                  Book via WhatsApp
                </Link>
              </div>

              {/* Quick Highlights Pills */}
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5">
                {[
                  "🎥 24/7 CCTV Security",
                  "⚡ Steady Power & Solar",
                  "📶 High-Speed Wi-Fi",
                  "📅 Daily · Weekly · Monthly",
                ].map((trust) => (
                  <div
                    key={trust}
                    className="px-3.5 py-2.5 rounded-xl bg-[#14352b]/90 border border-white/15 text-xs text-[#f7f1ea] font-semibold text-center"
                  >
                    {trust}
                  </div>
                ))}
              </div>
            </div>

            {/* Hero Right Visual Showcase */}
            <div className="bg-[#14352b]/90 border border-[#c9a15a]/35 rounded-3xl p-4 shadow-2xl flex flex-col gap-3.5">
              <div
                className="min-h-[300px] md:min-h-[360px] rounded-2xl overflow-hidden relative border border-white/15 bg-cover bg-center"
                style={{ backgroundImage: `url('${heroImageUrl}')` }}
              >
                <div className="absolute inset-0 bg-gradient-to-t from-[#0e2820] via-[#0e2820]/30 to-transparent" />
                <div className="absolute top-3.5 left-3.5 px-3.5 py-1.5 rounded-full bg-[#0e2820]/90 border border-[#c9a15a]/50 text-[#c9a15a] text-xs font-semibold">
                  HOJ 1 &amp; HOJ 2 · Olokonla, Ajah
                </div>
                <div className="absolute bottom-3.5 left-3.5 right-3.5 p-4 rounded-xl bg-[#0e2820]/95 border border-white/15">
                  <strong className="text-base font-display text-white block mb-1">
                    Modern &amp; Secure Layout
                  </strong>
                  <span className="text-[#e9e2d6] text-xs sm:text-sm leading-relaxed block">
                    CCTV surveillance, parking space, constant water supply, and backup solar support.
                  </span>
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div className="p-3.5 rounded-xl bg-[#0e2820]/85 border border-white/10">
                  <strong className="block text-sm text-[#c9a15a] mb-0.5">
                    Daily, Weekly, Monthly
                  </strong>
                  <span className="text-[#e9e2d6] text-xs leading-relaxed block">
                    Flexible stay options tailored to your schedule and duration needs.
                  </span>
                </div>
                <div className="p-3.5 rounded-xl bg-[#0e2820]/85 border border-white/10">
                  <strong className="block text-sm text-[#c9a15a] mb-0.5">
                    Premium Amenities
                  </strong>
                  <span className="text-[#e9e2d6] text-xs leading-relaxed block">
                    Wardrobes, kitchen, cleaning services, and high-speed Wi-Fi included.
                  </span>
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
            className="bg-white rounded-[22px] shadow-[0_14px_35px_rgba(14,40,32,0.14)] border border-[#ddd3c6] p-3.5 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-[1.3fr_1fr_1fr_auto] gap-3 items-center"
          >
            <div className="flex items-center gap-3 px-3.5 py-2 border-b sm:border-b-0 sm:border-r border-[#ddd3c6]">
              <BedDouble size={20} className="text-[#14352b] shrink-0" />
              <div className="w-full">
                <label
                  htmlFor="quick-listing"
                  className="block text-[0.74rem] font-bold uppercase tracking-wider text-[#4a5750]"
                >
                  Room / Bed Space
                </label>
                <select
                  id="quick-listing"
                  name="listingId"
                  className="w-full bg-transparent text-[#1b2420] font-semibold text-sm py-0.5 focus:outline-none"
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
              <Calendar size={20} className="text-[#14352b] shrink-0" />
              <div className="w-full">
                <label
                  htmlFor="quick-checkin"
                  className="block text-[0.74rem] font-bold uppercase tracking-wider text-[#4a5750]"
                >
                  Check-in Date
                </label>
                <input
                  id="quick-checkin"
                  type="date"
                  defaultValue={todayStr}
                  min={todayStr}
                  className="w-full bg-transparent text-[#1b2420] font-semibold text-sm py-0.5 focus:outline-none"
                />
              </div>
            </div>

            <div className="flex items-center gap-3 px-3.5 py-2">
              <Clock size={20} className="text-[#14352b] shrink-0" />
              <div className="w-full">
                <label
                  htmlFor="quick-mode"
                  className="block text-[0.74rem] font-bold uppercase tracking-wider text-[#4a5750]"
                >
                  Booking Type
                </label>
                <select
                  id="quick-mode"
                  name="mode"
                  className="w-full bg-transparent text-[#1b2420] font-semibold text-sm py-0.5 focus:outline-none"
                >
                  <option value="new">New Booking</option>
                  <option value="renew">Extend / Renew Stay (3 Clicks)</option>
                </select>
              </div>
            </div>

            <button
              type="submit"
              className="w-full lg:w-auto px-7 py-4 rounded-full bg-[#14352b] hover:bg-[#0e2820] text-white font-semibold text-sm transition-colors whitespace-nowrap"
            >
              Proceed to Booking
            </button>
          </form>
        </div>
      </section>

      {/* ── TRUST STRIP ── */}
      <section aria-label="Why stay with us" className="pt-10 pb-4">
        <div className="mx-auto w-[min(1200px,100%-2rem)]">
          <ul className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-5 gap-4 bg-white/75 border border-[#ddd3c6] rounded-2xl p-5">
            <li className="flex items-center gap-3 font-semibold text-sm text-[#1b2420]">
              <ShieldCheck size={26} className="text-[#14352b] shrink-0" />
              <span>Safe &amp; secure environment</span>
            </li>
            <li className="flex items-center gap-3 font-semibold text-sm text-[#1b2420] lg:border-l lg:border-[#ddd3c6] lg:pl-4">
              <Zap size={26} className="text-[#14352b] shrink-0" />
              <span>Steady power &amp; solar</span>
            </li>
            <li className="flex items-center gap-3 font-semibold text-sm text-[#1b2420] lg:border-l lg:border-[#ddd3c6] lg:pl-4">
              <Wifi size={26} className="text-[#14352b] shrink-0" />
              <span>Free high-speed Wi-Fi</span>
            </li>
            <li className="flex items-center gap-3 font-semibold text-sm text-[#1b2420] lg:border-l lg:border-[#ddd3c6] lg:pl-4">
              <Sparkles size={26} className="text-[#14352b] shrink-0" />
              <span>Modern clean facilities</span>
            </li>
            <li className="flex items-center gap-3 font-semibold text-sm text-[#1b2420] lg:border-l lg:border-[#ddd3c6] lg:pl-4">
              <MapPin size={26} className="text-[#14352b] shrink-0" />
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
              <span className="inline-block text-xs font-bold uppercase tracking-widest text-[#a8803c] mb-2">
                Weekly &amp; Monthly Stays
              </span>
              <h2 className="font-display font-medium text-[clamp(2rem,3.6vw,2.8rem)] leading-[1.1] text-[#14352b] mb-4">
                Comfortable rooms for every stay
              </h2>
              <p className="text-[#4a5750] text-base leading-relaxed mb-6">
                Clean, quiet bed spaces and private rooms across our Ajah locations with power,
                water, Wi-Fi, and security done right.
              </p>
              <div className="flex flex-wrap gap-3">
                <Link
                  href="/availability"
                  className="inline-flex items-center gap-2 px-6 py-3 rounded-full bg-[#14352b] hover:bg-[#0e2820] text-white font-semibold text-sm transition-colors"
                >
                  View live availability
                </Link>
                <Link
                  href="/pricing"
                  className="inline-flex items-center gap-2 px-5 py-3 rounded-full border border-[#14352b] text-[#14352b] hover:bg-[#14352b]/5 font-semibold text-sm transition-colors"
                >
                  Full pricing details
                </Link>
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-5">
              {displayListings.map((item: any, idx: number) => {
                const photo =
                  (Array.isArray(item.images) && item.images[0]) ||
                  DEFAULT_ROOM_PHOTOS[idx % DEFAULT_ROOM_PHOTOS.length];
                return (
                  <article
                    key={item.id || item.title}
                    className={`bg-white rounded-2xl overflow-hidden border flex flex-col shadow-[0_10px_28px_rgba(14,40,32,0.06)] transition-transform hover:-translate-y-1 ${
                      item.isFeatured ? "border-[#c9a15a] ring-1 ring-[#c9a15a]/40" : "border-[#ddd3c6]"
                    }`}
                  >
                    <div
                      className="aspect-[16/10] bg-[#cfc3b2] bg-cover bg-center relative"
                      style={{ backgroundImage: `url('${photo}')` }}
                    >
                      {item.isFeatured && (
                        <span className="absolute top-3 right-3 bg-[#c9a15a] text-[#0e2820] text-xs font-bold px-3 py-1 rounded-full shadow">
                          Premium Choice
                        </span>
                      )}
                      {item.house && (
                        <span className="absolute bottom-3 left-3 bg-[#0e2820]/90 text-white text-xs font-medium px-3 py-1 rounded-full">
                          {item.house.name}
                        </span>
                      )}
                    </div>

                    <div className="p-6 flex-1 flex flex-col">
                      <div className="flex items-baseline justify-between gap-2 mb-2">
                        <h3 className="font-display font-semibold text-xl text-[#14352b]">
                          {item.title}
                        </h3>
                        <p className="text-[#14352b] font-bold text-lg whitespace-nowrap">
                          ₦{item.price.toLocaleString()}
                          <span className="text-xs text-[#4a5750] font-normal"> / week</span>
                        </p>
                      </div>

                      <ul className="space-y-1.5 my-3 text-sm text-[#4a5750] flex-1">
                        {(item.amenities && item.amenities.length > 0
                          ? item.amenities
                          : ["Access to all amenities", "Flexible duration"]
                        )
                          .slice(0, 4)
                          .map((f: string) => (
                            <li key={f} className="flex items-center gap-2 text-[#1b2420]">
                              <CheckCircle2 size={15} className="text-[#14352b] shrink-0" />
                              <span>{f}</span>
                            </li>
                          ))}
                      </ul>

                      <div className="pt-4 mt-2 border-t border-[#ddd3c6] flex items-center justify-between">
                        <Link
                          href={item.id ? `/book?listingId=${item.id}` : "/book"}
                          className="font-semibold text-sm text-[#14352b] border-b-2 border-[#c9a15a] pb-0.5 hover:text-[#a8803c] inline-flex items-center gap-1.5"
                        >
                          Book or Inquire <ArrowRight size={14} />
                        </Link>
                        <Link
                          href="/availability"
                          className="text-xs font-semibold text-[#4a5750] hover:text-[#14352b]"
                        >
                          Check rooms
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
              <span className="inline-block text-xs font-bold uppercase tracking-widest text-[#a8803c] mb-2">
                Our Story &amp; Standard
              </span>
              <h2 className="font-display text-2xl md:text-3xl text-[#14352b] mb-4">
                About House of Jesse
              </h2>
              <p className="text-[#1b2420] leading-relaxed mb-4">
                House of Jesse (HOJ) Hostel is a bed space hostel providing safe, clean, and
                comfortable accommodation in the Ajah axis of Lagos. We operate across
                well-structured properties with all essential amenities for modern living.
              </p>
              <p className="text-[#4a5750] leading-relaxed mb-4">
                Our hostel model offers affordable bed spaces and private rooms, making quality
                accommodation accessible to a wider range of guests. Whether you need a space for a
                night, a week, or several months, HOJ is designed for comfort and trust.
              </p>
              <p className="text-[#4a5750] leading-relaxed">
                We cater to starters, NYSC members, students, young professionals, and travelers
                who value clean spaces, security, and a welcoming environment at an honest price.
              </p>
            </div>

            <div className="bg-white border border-[#ddd3c6] rounded-2xl p-8 md:p-10 shadow-sm">
              <span className="inline-block text-xs font-bold uppercase tracking-widest text-[#a8803c] mb-2">
                Tailored For You
              </span>
              <h2 className="font-display text-2xl md:text-3xl text-[#14352b] mb-4">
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
                    className="p-3.5 rounded-xl bg-[#f7f1ea] border border-[#ddd3c6] text-[#1b2420] font-medium text-sm leading-relaxed"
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
            <span className="inline-block text-xs font-bold uppercase tracking-widest text-[#a8803c] mb-2">
              Included With Your Stay
            </span>
            <h2 className="font-display text-3xl md:text-4xl text-[#14352b] tracking-tight mb-2">
              Premium Amenities
            </h2>
            <p className="text-[#4a5750] max-w-2xl">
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
                <div className="w-12 h-12 mx-auto rounded-2xl bg-[#14352b] text-white flex items-center justify-center text-xl mb-3 shadow-sm">
                  {a.icon}
                </div>
                <h3 className="font-bold text-sm text-[#14352b] mb-1">{a.title}</h3>
                <p className="text-xs text-[#4a5750]">{a.desc}</p>
              </div>
            ))}
          </div>
        </section>

        {/* ── OUR LOCATIONS ── */}
        <section id="locations" className="scroll-mt-24">
          <div className="mb-8 flex flex-col sm:flex-row sm:items-end justify-between gap-4">
            <div>
              <span className="inline-block text-xs font-bold uppercase tracking-widest text-[#a8803c] mb-2">
                Ajah Axis, Lagos
              </span>
              <h2 className="font-display text-3xl md:text-4xl text-[#14352b] tracking-tight mb-2">
                Our Locations
              </h2>
              <p className="text-[#4a5750] max-w-2xl">
                Well-located properties in the Olokonla, Ajah axis of Lagos.
              </p>
            </div>
            <Link
              href="/locations"
              className="inline-flex items-center gap-1.5 text-sm font-semibold text-[#14352b] hover:text-[#a8803c]"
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
                <div className="inline-flex items-center gap-1.5 text-xs font-bold text-[#14352b] bg-[#f7f1ea] border border-[#ddd3c6] px-3 py-1 rounded-full w-fit mb-3">
                  <MapPin size={13} className="text-[#a8803c]" />
                  {house.location}
                </div>
                <h3 className="font-display text-2xl text-[#14352b] mb-3">{house.name}</h3>
                <p className="text-[#4a5750] leading-relaxed mb-6 flex-1">{house.description}</p>
                <div className="flex flex-wrap gap-4 items-center pt-4 border-t border-[#ddd3c6]">
                  <Link
                    href="/availability"
                    className="inline-flex items-center gap-1.5 text-[#14352b] font-bold hover:text-[#a8803c] transition-colors text-sm"
                  >
                    Check Availability <ArrowRight size={15} />
                  </Link>
                  <Link
                    href="#gallery"
                    className="inline-flex items-center text-[#4a5750] font-semibold hover:text-[#14352b] transition-colors text-sm"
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
            <span className="inline-block text-xs font-bold uppercase tracking-widest text-[#a8803c] mb-2">
              Inside HOJ Hostel
            </span>
            <h2 className="font-display text-3xl md:text-4xl text-[#14352b] tracking-tight mb-2">
              Gallery
            </h2>
            <p className="text-[#4a5750] max-w-2xl">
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
                    <div className="absolute bottom-0 left-0 right-0 p-3 bg-gradient-to-t from-[#0e2820]/90 to-transparent">
                      <span className="text-white text-sm font-medium">{img.caption}</span>
                    </div>
                  )}
                </div>
              ))}
            </div>
          ) : (
            <div className="grid grid-cols-1 lg:grid-cols-[1.15fr_0.85fr] gap-5">
              <div className="rounded-3xl overflow-hidden relative border border-[#ddd3c6] min-h-[380px] bg-[url('https://images.unsplash.com/photo-1522708323590-d24dbb6b0267?auto=format&fit=crop&w=1200&q=80')] bg-cover bg-center shadow-lg">
                <div className="absolute inset-0 bg-gradient-to-t from-[#0e2820]/80 to-transparent" />
                <div className="absolute bottom-5 left-5 right-5 p-4 rounded-2xl bg-[#0e2820]/90 border border-white/15 text-white">
                  <strong className="block mb-1 font-display text-lg">
                    HOJ 1 — Golden Rays Estate
                  </strong>
                  <span className="text-[#e9e2d6] text-sm">
                    Clean, spacious, and welcoming accommodation spaces.
                  </span>
                </div>
              </div>
              <div className="grid gap-5">
                <div className="rounded-3xl overflow-hidden relative border border-[#ddd3c6] min-h-[180px] bg-[url('https://images.unsplash.com/photo-1505693416388-ac5ce068fe85?auto=format&fit=crop&w=1000&q=80')] bg-cover bg-center shadow-lg">
                  <div className="absolute inset-0 bg-gradient-to-t from-[#0e2820]/80 to-transparent" />
                  <div className="absolute bottom-4 left-4 right-4 p-3.5 rounded-xl bg-[#0e2820]/90 border border-white/15 text-white">
                    <strong className="text-sm block font-display">Comfortable Room Setup</strong>
                    <span className="text-[#e9e2d6] text-xs">
                      Built for rest and productivity.
                    </span>
                  </div>
                </div>
                <div className="rounded-3xl overflow-hidden relative border border-[#ddd3c6] min-h-[180px] bg-[#14352b] text-white flex items-center justify-center shadow-lg">
                  <div className="text-center px-6">
                    <div className="w-14 h-14 mx-auto rounded-2xl bg-[#c9a15a]/20 border border-[#c9a15a]/40 flex items-center justify-center text-2xl mb-3">
                      🏗️
                    </div>
                    <p className="font-display font-semibold text-base mb-1">
                      HOJ 2 — Greenland Estate
                    </p>
                    <p className="text-xs text-[#e9e2d6]">More pictures coming soon</p>
                  </div>
                </div>
              </div>
            </div>
          )}
        </section>

        {/* ── FAQ ── */}
        <FAQSection />

        {/* ── TESTIMONIALS ── */}
        <section id="testimonials" className="scroll-mt-24">
          <div className="mb-8">
            <span className="inline-block text-xs font-bold uppercase tracking-widest text-[#a8803c] mb-2">
              Resident Reviews
            </span>
            <h2 className="font-display text-3xl md:text-4xl text-[#14352b] tracking-tight mb-2">
              What Our Guests Say
            </h2>
            <p className="text-[#4a5750] max-w-2xl">Real experiences from real residents.</p>
          </div>

          {testimonials.length > 0 ? (
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
              {testimonials.map((t: any) => (
                <div
                  key={t.id}
                  className="bg-white border border-[#ddd3c6] rounded-2xl p-8 relative shadow-sm flex flex-col"
                >
                  <div className="flex items-center gap-1 text-[#a8803c] mb-4 text-base">
                    {Array(t.rating).fill("★").join("")}
                  </div>
                  <p className="text-[#1b2420] text-sm leading-relaxed mb-6 italic flex-1">
                    &ldquo;{t.content}&rdquo;
                  </p>
                  <div className="border-t border-[#ddd3c6] pt-4 mt-auto">
                    <strong className="block text-[#14352b] text-sm">{t.authorName}</strong>
                    {t.role && <span className="text-xs text-[#4a5750]">{t.role}</span>}
                  </div>
                </div>
              ))}
            </div>
          ) : (
            <div className="bg-white border border-[#ddd3c6] rounded-2xl p-10 text-center shadow-sm">
              <div className="w-14 h-14 mx-auto rounded-full bg-[#14352b] text-[#c9a15a] flex items-center justify-center text-2xl mb-4">
                💬
              </div>
              <h3 className="font-display text-xl text-[#14352b] mb-2">Client Testimonials</h3>
              <p className="text-[#4a5750] text-sm max-w-lg mx-auto">
                Reviews from our residents will be showcased here.
              </p>
            </div>
          )}
        </section>

        {/* ── BOOKING / 3-CLICK RENEWAL CTA BANNER ── */}
        <section id="book">
          <div className="rounded-3xl p-8 md:p-12 bg-[#14352b] text-white border border-[#0e2820] shadow-xl">
            <div className="flex flex-col lg:flex-row items-start lg:items-center justify-between gap-8">
              <div>
                <span className="inline-block text-xs font-bold uppercase tracking-widest text-[#c9a15a] mb-2">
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
                  className="px-7 py-3.5 rounded-full bg-[#c9a15a] hover:bg-[#d6b06c] text-[#0e2820] font-bold text-center transition-colors"
                >
                  Book Online
                </Link>
                <Link
                  href="/book?mode=renew"
                  className="px-7 py-3.5 rounded-full bg-white/10 hover:bg-white/20 border border-[#c9a15a]/50 text-white font-semibold text-center transition-colors"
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
              <span className="inline-block text-xs font-bold uppercase tracking-widest text-[#a8803c] mb-2">
                Front Desk &amp; Inquiries
              </span>
              <h2 className="font-display text-2xl md:text-3xl text-[#14352b] mb-6">
                Get in Touch
              </h2>
              <div className="space-y-3.5">
                {[
                  { label: "Brand", value: "HOJ Hostel / House of Jesse" },
                  { label: "WhatsApp / Booking", value: whatsapp },
                  {
                    label: "Email",
                    value: settingsMap["contact_email"] || "houseofjessehostel@gmail.com",
                  },
                  {
                    label: "HOJ 1",
                    value: displayHouses[0]?.location || "Golden Rays Estate, Olokonla, Ajah",
                  },
                  {
                    label: "HOJ 2",
                    value: displayHouses[1]?.location || "Greenland Estate, Olokonla Ajah",
                  },
                  {
                    label: "Suitable For",
                    value: "Students, NYSC members, professionals, travelers",
                  },
                ].map((c) => (
                  <div
                    key={c.label}
                    className="p-4 rounded-xl bg-[#f7f1ea] border border-[#ddd3c6]"
                  >
                    <strong className="block text-xs uppercase tracking-wider text-[#14352b] mb-1">
                      {c.label}
                    </strong>
                    <span className="text-[#1b2420] text-sm font-medium">{c.value}</span>
                  </div>
                ))}
              </div>
              <Link
                href={whatsappLink}
                target="_blank"
                className="inline-flex items-center justify-center mt-6 px-7 py-3.5 rounded-full bg-[#14352b] hover:bg-[#0e2820] text-white font-semibold text-sm transition-colors"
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
