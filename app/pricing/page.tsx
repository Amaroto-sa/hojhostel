import Link from "next/link";
import { prisma } from "@/lib/prisma";
import { CheckCircle2, Award } from "lucide-react";

export const dynamic = "force-dynamic";

export const metadata = {
  title: "Pricing | HOJ Hostel",
  description:
    "View pricing for bed spaces and rooms at House of Jesse Hostel, Ajah Lagos. Flexible daily, weekly, and monthly plans.",
};

export default async function PricingPage() {
  let listings: any[] = [];

  try {
    listings = await prisma.listing.findMany({
      where: { isPublished: true },
      include: { house: true },
      orderBy: { price: "asc" },
    });
  } catch {
    // DB not ready yet
  }

  const plans =
    listings.length > 0
      ? listings
      : [
          {
            title: "7 Bed Spaces",
            price: 30000,
            amenities: [
              "Shared accommodation",
              "Access to all amenities",
              "CCTV security",
              "Storage & wardrobe",
              "Cleaning services",
              "High-speed Wi-Fi",
            ],
            isFeatured: false,
          },
          {
            title: "14 Bed Spaces",
            price: 40000,
            amenities: [
              "Premium shared space",
              "Extra ventilation",
              "Access to all amenities",
              "CCTV security",
              "Storage & wardrobe",
              "Kitchen access",
            ],
            isFeatured: false,
          },
          {
            title: "Single Room A",
            price: 40000,
            amenities: [
              "Private room",
              "Standard size",
              "Personal space",
              "All amenities included",
              "Steady electricity",
              "Parking space",
            ],
            isFeatured: false,
          },
          {
            title: "Single Room B",
            price: 70000,
            amenities: [
              "Premium private room",
              "Maximum privacy",
              "Enhanced features",
              "All amenities included",
              "Priority support",
              "Best-in-class comfort",
            ],
            isFeatured: true,
          },
        ];

  return (
    <div className="mx-auto w-[min(1200px,100%-2rem)] py-14">
      <div className="text-center mb-12">
        <span className="inline-block text-xs font-bold uppercase tracking-widest text-[#E04600] mb-2">
          Honest Rates · All Amenities Included
        </span>
        <h1 className="font-display text-4xl md:text-5xl text-[#111111] tracking-tight mb-3">
          Simple, Transparent Pricing
        </h1>
        <p className="text-[#57534e] text-lg max-w-2xl mx-auto">
          Affordable accommodation options across our Ajah locations. All prices include power,
          water, Wi-Fi, cleaning, and security.
        </p>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6 mb-12">
        {plans.map((plan: any) => (
          <div
            key={plan.id || plan.title}
            className={`bg-white rounded-2xl p-7 relative overflow-hidden transition-transform hover:-translate-y-1 flex flex-col shadow-sm border ${
              plan.isFeatured
                ? "border-[#FF5A00] ring-2 ring-[#FF5A00]/40"
                : "border-[#ddd3c6]"
            }`}
          >
            {plan.isFeatured && (
              <div className="absolute top-0 right-0 bg-[#FF5A00] text-[#000000] text-xs font-bold px-4 py-1.5 rounded-bl-2xl">
                Premium
              </div>
            )}
            <h3 className="font-display text-xl text-[#111111] font-semibold mb-1">
              {plan.title}
            </h3>
            {plan.house && (
              <p className="text-xs text-[#57534e] font-medium mb-3">
                {plan.house.name} — {plan.house.location}
              </p>
            )}
            <div className="flex items-baseline gap-1 mb-6 pt-2">
              <span className="text-[#111111] text-3xl font-bold">
                ₦{plan.price.toLocaleString()}
              </span>
              <span className="text-[#57534e] text-sm font-medium">/ week</span>
            </div>

            <ul className="space-y-3 mb-8 flex-1">
              {(plan.amenities && plan.amenities.length > 0
                ? plan.amenities
                : ["Shared space", "All amenities", "Flexible stays"]
              )
                .slice(0, 6)
                .map((f: string) => (
                  <li key={f} className="text-sm text-[#1c1917] flex items-start gap-2.5">
                    <CheckCircle2 size={16} className="text-[#E04600] mt-0.5 shrink-0" />
                    <span>{f}</span>
                  </li>
                ))}
            </ul>

            <Link
              href={plan.id ? `/book?listingId=${plan.id}` : "/book"}
              className={`block text-center w-full py-3 rounded-full font-semibold text-sm transition mt-auto ${
                plan.isFeatured
                  ? "bg-[#FF5A00] hover:bg-[#FFB400] text-[#000000] font-bold shadow-sm"
                  : "bg-[#111111] hover:bg-[#000000] text-white"
              }`}
            >
              Book Now
            </Link>
          </div>
        ))}
      </div>

      {/* Loyalty Discount Banner */}
      <div className="bg-[#111111] text-white rounded-2xl p-6 md:p-8 mb-12 flex flex-col md:flex-row items-start md:items-center justify-between gap-4 shadow-md">
        <div className="flex items-start gap-3.5">
          <div className="w-11 h-11 rounded-xl bg-[#FF5A00]/20 border border-[#FF5A00]/40 flex items-center justify-center text-[#FF5A00] shrink-0">
            <Award size={22} />
          </div>
          <div>
            <h2 className="font-display text-xl text-white mb-1">
              3% Resident Loyalty Discount
            </h2>
            <p className="text-sm text-[#e9e2d6]">
              Residents who extend or renew their stay 5 times automatically receive 3% off every
              subsequent renewal.
            </p>
          </div>
        </div>
        <Link
          href="/book?mode=renew"
          className="px-6 py-3 rounded-full bg-[#FF5A00] hover:bg-[#FFB400] text-[#000000] font-bold text-sm shrink-0 transition-colors"
        >
          Extend / Renew Stay
        </Link>
      </div>

      {/* Stay Duration Info */}
      <div className="bg-white border border-[#ddd3c6] rounded-2xl p-8 md:p-10 shadow-sm">
        <h2 className="font-display text-2xl text-[#111111] mb-6">Flexible Stay Durations</h2>
        <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
          <div className="p-6 rounded-2xl bg-[#f7f1ea] border border-[#ddd3c6]">
            <h3 className="font-display font-semibold text-lg text-[#111111] mb-2">Daily</h3>
            <p className="text-sm text-[#57534e] leading-relaxed">
              Perfect for visitors, travelers, and short stopovers who need quick, comfortable
              accommodation.
            </p>
          </div>
          <div className="p-6 rounded-2xl bg-[#f7f1ea] border border-[#ddd3c6]">
            <h3 className="font-display font-semibold text-lg text-[#111111] mb-2">Weekly</h3>
            <p className="text-sm text-[#57534e] leading-relaxed">
              Great for trainees, temporary assignments, and guests staying for several days with
              flexible schedules.
            </p>
          </div>
          <div className="p-6 rounded-2xl bg-[#f7f1ea] border border-[#ddd3c6]">
            <h3 className="font-display font-semibold text-lg text-[#111111] mb-2">Monthly</h3>
            <p className="text-sm text-[#57534e] leading-relaxed">
              Ideal for students, NYSC members, young professionals, and long-term guests seeking
              affordable stability.
            </p>
          </div>
        </div>
      </div>
    </div>
  );
}
