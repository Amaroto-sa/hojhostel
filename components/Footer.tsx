"use client";

import Link from "next/link";
import {
  MessageCircle,
  Instagram,
  Facebook,
  HelpCircle,
  X,
  Send,
  ArrowRight,
  MapPin,
  Phone,
  Mail,
} from "lucide-react";
import { useState, useEffect } from "react";
import { usePathname } from "next/navigation";

function TikTokIcon({ size = 18 }: { size?: number }) {
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 24 24"
      fill="currentColor"
      xmlns="http://www.w3.org/2000/svg"
    >
      <path d="M19.59 6.69a4.83 4.83 0 0 1-3.77-4.25V2h-3.45v13.67a2.89 2.89 0 0 1-2.88 2.5 2.89 2.89 0 0 1-2.89-2.89 2.89 2.89 0 0 1 2.89-2.89c.3 0 .59.04.86.12V9.01a6.16 6.16 0 0 0-.86-.06 6.29 6.29 0 0 0-6.29 6.29A6.29 6.29 0 0 0 9.49 21.5a6.29 6.29 0 0 0 6.29-6.29V8.86a8.28 8.28 0 0 0 3.81.94V6.69Z" />
    </svg>
  );
}

interface ChatMessage {
  sender: "assistant" | "guest";
  text: string;
  ctaLabel?: string;
  ctaHref?: string;
}

const QUICK_TOPICS: { label: string; question: string }[] = [
  { label: "Room Rates & Pricing", question: "What are your weekly room rates?" },
  { label: "3-Click Stay Renewal", question: "How do I extend or renew my stay?" },
  { label: "3% Loyalty Discount", question: "How does the 3% loyalty discount work?" },
  { label: "Locations in Ajah", question: "Where are your hostels located?" },
  { label: "House Rules & Check-in", question: "What are the check-in requirements and rules?" },
];

function getAutomatedReply(input: string): {
  text: string;
  ctaLabel?: string;
  ctaHref?: string;
} {
  const q = input.toLowerCase();

  if (q.includes("price") || q.includes("rate") || q.includes("cost") || q.includes("how much") || q.includes("room") || q.includes("bed")) {
    return {
      text: "Our weekly accommodation rates include power, Wi-Fi, water, cleaning, and CCTV security:\n• 7 Bed Spaces (Shared): ₦30,000 / week\n• 14 Bed Spaces (Shared): ₦40,000 / week\n• Single Room A (Private): ₦40,000 / week\n• Single Room B (Premium Private): ₦70,000 / week\n(For monthly stays, multiply the weekly rate by 4).",
      ctaLabel: "View Rooms & Pricing",
      ctaHref: "/pricing",
    };
  }

  if (q.includes("renew") || q.includes("extend") || q.includes("returning") || q.includes("qr")) {
    return {
      text: "Returning residents can renew in 3 clicks: go to the Booking page, select 'Extend / Renew Stay', and enter your phone number or email to auto-fill your profile. You do not need to re-upload your ID or emergency contact.",
      ctaLabel: "Extend / Renew Now",
      ctaHref: "/book?mode=renew",
    };
  }

  if (q.includes("discount") || q.includes("loyalty") || q.includes("3%") || q.includes("5")) {
    return {
      text: "Residents who have extended or renewed their stay 5 times automatically receive a 3% loyalty discount on subsequent renewals. The system calculates and applies your discount automatically when you look up your phone or email.",
      ctaLabel: "Check Loyalty & Renew",
      ctaHref: "/book?mode=renew",
    };
  }

  if (q.includes("location") || q.includes("where") || q.includes("address") || q.includes("ajah") || q.includes("estate")) {
    return {
      text: "We operate two properties in Olokonla, Ajah, Lagos:\n• HOJ 1: Golden Rays Estate, Olokonla, Ajah\n• HOJ 2: Greenland Estate, Olokonla, Ajah",
      ctaLabel: "Explore Locations",
      ctaHref: "/locations",
    };
  }

  if (q.includes("rule") || q.includes("id") || q.includes("document") || q.includes("check")) {
    return {
      text: "First-time guests need a valid government-issued ID and an emergency contact. Once your booking is approved, our system automatically delivers your welcome guide, payment instructions, and house rules via email and WhatsApp.",
      ctaLabel: "Book a Space",
      ctaHref: "/book",
    };
  }

  if (q.includes("available") || q.includes("vacant") || q.includes("space")) {
    return {
      text: "You can inspect live room and bed-space availability across our houses in real time. Occupied rooms are marked Green and vacant rooms are marked Red.",
      ctaLabel: "Check Live Availability",
      ctaHref: "/availability",
    };
  }

  if (q.includes("issue") || q.includes("complaint") || q.includes("repair") || q.includes("maintenance")) {
    return {
      text: "Need maintenance or want to report a facility issue? Submit a report online and our management team will be alerted immediately.",
      ctaLabel: "Report an Issue",
      ctaHref: "/complaint",
    };
  }

  return {
    text: "Thank you for reaching out to House of Jesse (HOJ Hostel). You can book a new stay, extend an existing stay in 3 clicks, check live room availability, or speak directly with our manager on WhatsApp.",
    ctaLabel: "Go to Bookings",
    ctaHref: "/book",
  };
}

export default function Footer() {
  const [settings, setSettings] = useState<Record<string, string>>({});
  const [helpOpen, setHelpOpen] = useState(false);
  const [questionInput, setQuestionInput] = useState("");
  const [messages, setMessages] = useState<ChatMessage[]>([
    {
      sender: "assistant",
      text: "Welcome to House of Jesse (HOJ Hostel), Ajah, Lagos. Tap a topic below or type a question for an instant answer.",
    },
  ]);
  const pathname = usePathname();

  useEffect(() => {
    fetch("/api/settings")
      .then((r) => r.json())
      .then((data) => {
        setSettings(data);
      })
      .catch(() => {});
  }, []);

  if (pathname?.startsWith("/admin")) return null;

  const whatsappDigits = (settings.whatsapp_number || "2348145416775").replace(/\D/g, "");
  const contactEmail = settings.contact_email || "houseofjessehostel@gmail.com";

  function handleAsk(questionText: string) {
    const trimmed = questionText.trim();
    if (!trimmed) return;
    const reply = getAutomatedReply(trimmed);
    setMessages((prev) => [
      ...prev,
      { sender: "guest", text: trimmed },
      {
        sender: "assistant",
        text: reply.text,
        ctaLabel: reply.ctaLabel,
        ctaHref: reply.ctaHref,
      },
    ]);
    setQuestionInput("");
  }

  return (
    <>
      <footer className="bg-[#14352b] text-[#e9e2d6] pt-14 pb-10 border-t border-[#0e2820] relative z-10">
        <div className="mx-auto w-[min(1200px,100%-2rem)]">
          <div className="grid grid-cols-1 md:grid-cols-3 gap-10 pb-10 border-b border-[#2b5245]">
            {/* Brand */}
            <div>
              <div className="flex items-center gap-3 mb-4">
                {settings.logo_url ? (
                  <div className="w-11 h-11 rounded-xl bg-white p-1 flex items-center justify-center overflow-hidden">
                    <img src={settings.logo_url} alt="HOJ Hostel" className="w-full h-full object-contain" />
                  </div>
                ) : (
                  <div className="w-11 h-11 rounded-xl bg-[#0e2820] border border-[#c9a15a]/40 flex items-center justify-center">
                    <span className="font-display font-bold text-[#c9a15a] text-base">HOJ</span>
                  </div>
                )}
                <div>
                  <strong className="font-display text-white text-lg block leading-tight">
                    HOJ HOSTEL
                  </strong>
                  <small className="text-xs text-[#c9a15a] font-medium">
                    House of Jesse · Ajah, Lagos
                  </small>
                </div>
              </div>
              <p className="text-sm text-[#d9d2c5] leading-relaxed max-w-sm mb-5">
                {settings.footer_text ||
                  "Safe, clean, and comfortable accommodation in Olokonla, Ajah, Lagos. Flexible daily, weekly, and monthly stays for students, NYSC members, professionals, and travelers."}
              </p>
              <div className="flex gap-3">
                {settings.social_instagram && (
                  <Link
                    href={settings.social_instagram}
                    target="_blank"
                    aria-label="Instagram"
                    className="w-10 h-10 rounded-full bg-[#0e2820] text-[#c9a15a] flex items-center justify-center hover:bg-[#c9a15a] hover:text-[#0e2820] transition-colors border border-[#c9a15a]/30"
                  >
                    <Instagram size={18} />
                  </Link>
                )}
                {settings.social_facebook && (
                  <Link
                    href={settings.social_facebook}
                    target="_blank"
                    aria-label="Facebook"
                    className="w-10 h-10 rounded-full bg-[#0e2820] text-[#c9a15a] flex items-center justify-center hover:bg-[#c9a15a] hover:text-[#0e2820] transition-colors border border-[#c9a15a]/30"
                  >
                    <Facebook size={18} />
                  </Link>
                )}
                {settings.social_tiktok && (
                  <Link
                    href={settings.social_tiktok}
                    target="_blank"
                    aria-label="TikTok"
                    className="w-10 h-10 rounded-full bg-[#0e2820] text-[#c9a15a] flex items-center justify-center hover:bg-[#c9a15a] hover:text-[#0e2820] transition-colors border border-[#c9a15a]/30"
                  >
                    <TikTokIcon size={18} />
                  </Link>
                )}
              </div>
            </div>

            {/* Quick Links */}
            <div>
              <h4 className="font-display text-white font-semibold mb-4 text-base">
                Navigation &amp; Resident Services
              </h4>
              <div className="grid grid-cols-2 gap-y-2.5 gap-x-4 text-sm text-[#d9d2c5]">
                <Link href="/" className="hover:text-[#c9a15a] transition-colors">
                  Home
                </Link>
                <Link href="/availability" className="hover:text-[#c9a15a] transition-colors">
                  Check Availability
                </Link>
                <Link href="/pricing" className="hover:text-[#c9a15a] transition-colors">
                  Rooms &amp; Pricing
                </Link>
                <Link href="/locations" className="hover:text-[#c9a15a] transition-colors">
                  Our Locations
                </Link>
                <Link href="/book" className="hover:text-[#c9a15a] transition-colors">
                  New Booking
                </Link>
                <Link href="/book?mode=renew" className="hover:text-[#c9a15a] transition-colors">
                  Extend / Renew Stay
                </Link>
                <Link href="/complaint" className="hover:text-[#c9a15a] transition-colors">
                  Report an Issue
                </Link>
                <Link href="/login" className="hover:text-[#c9a15a] transition-colors">
                  Resident Login
                </Link>
              </div>
            </div>

            {/* Contact */}
            <div>
              <h4 className="font-display text-white font-semibold mb-4 text-base">
                Contact &amp; Locations
              </h4>
              <div className="space-y-2.5 text-sm text-[#d9d2c5]">
                <p className="flex items-center gap-2">
                  <Phone size={15} className="text-[#c9a15a] shrink-0" />
                  <a href={`tel:+${whatsappDigits}`} className="text-white hover:text-[#c9a15a]">
                    {settings.whatsapp_number || "+234 814 541 6775"}
                  </a>
                </p>
                <p className="flex items-center gap-2">
                  <Mail size={15} className="text-[#c9a15a] shrink-0" />
                  <a href={`mailto:${contactEmail}`} className="text-white hover:text-[#c9a15a] break-all">
                    {contactEmail}
                  </a>
                </p>
                <p className="flex items-start gap-2">
                  <MapPin size={15} className="text-[#c9a15a] shrink-0 mt-0.5" />
                  <span>HOJ 1: Golden Rays Estate, Olokonla, Ajah, Lagos</span>
                </p>
                <p className="flex items-start gap-2">
                  <MapPin size={15} className="text-[#c9a15a] shrink-0 mt-0.5" />
                  <span>HOJ 2: Greenland Estate, Olokonla, Ajah, Lagos</span>
                </p>
              </div>
              <div className="flex flex-wrap gap-2.5 mt-5">
                <Link
                  href={`https://wa.me/${whatsappDigits}`}
                  target="_blank"
                  className="inline-flex items-center gap-2 px-5 py-2.5 rounded-full bg-[#c9a15a] hover:bg-[#d6b06c] text-[#0e2820] font-semibold text-xs transition-colors"
                >
                  Chat on WhatsApp
                </Link>
                <button
                  type="button"
                  onClick={() => setHelpOpen(true)}
                  className="inline-flex items-center gap-1.5 px-4 py-2.5 rounded-full border border-[#6f8b80] hover:border-[#c9a15a] text-white text-xs font-semibold transition-colors"
                >
                  <HelpCircle size={14} />
                  Instant Help
                </button>
              </div>
            </div>
          </div>

          <div className="pt-6 flex flex-wrap justify-between gap-4 text-xs text-[#d9d2c5]">
            <div>
              &copy; {new Date().getFullYear()} House of Jesse (HOJ Hostel), Ajah, Lagos State. All rights reserved.
            </div>
            <div>
              <a href={`tel:+${whatsappDigits}`} className="hover:text-[#c9a15a]">
                {settings.whatsapp_number || "+234 814 541 6775"}
              </a>{" "}
              &nbsp;|&nbsp;{" "}
              <a href={`mailto:${contactEmail}`} className="hover:text-[#c9a15a]">
                {contactEmail}
              </a>
            </div>
          </div>
        </div>
      </footer>

      {/* On-Site Automated Response & Concierge Drawer */}
      {helpOpen && (
        <div className="fixed bottom-24 right-5 z-50 w-[min(370px,calc(100vw-2.5rem))] bg-white border border-[#ddd3c6] rounded-2xl shadow-[0_20px_50px_rgba(14,40,32,0.25)] overflow-hidden flex flex-col max-h-[520px]">
          <div className="bg-[#14352b] text-white px-5 py-4 flex items-center justify-between">
            <div>
              <h4 className="font-display font-semibold text-base leading-tight">
                HOJ Hostel Instant Help
              </h4>
              <p className="text-[11px] text-[#c9a15a] font-medium mt-0.5">
                Automated Front Desk · 24/7 Answers
              </p>
            </div>
            <button
              type="button"
              onClick={() => setHelpOpen(false)}
              aria-label="Close help window"
              className="w-8 h-8 rounded-full bg-white/10 hover:bg-white/20 flex items-center justify-center text-white"
            >
              <X size={16} />
            </button>
          </div>

          <div className="p-4 overflow-y-auto space-y-3 flex-1 bg-[#f7f1ea]/60">
            {messages.map((m, i) => (
              <div
                key={i}
                className={`flex flex-col ${
                  m.sender === "guest" ? "items-end" : "items-start"
                }`}
              >
                <div
                  className={`rounded-2xl px-4 py-3 text-xs leading-relaxed whitespace-pre-line max-w-[90%] ${
                    m.sender === "guest"
                      ? "bg-[#14352b] text-white rounded-br-sm"
                      : "bg-white text-[#1b2420] border border-[#ddd3c6] rounded-bl-sm shadow-sm"
                  }`}
                >
                  {m.text}
                  {m.ctaLabel && m.ctaHref && (
                    <div className="mt-2.5 pt-2 border-t border-[#ddd3c6]">
                      <Link
                        href={m.ctaHref}
                        onClick={() => setHelpOpen(false)}
                        className="inline-flex items-center gap-1 text-[#14352b] font-bold hover:text-[#a8803c]"
                      >
                        {m.ctaLabel} <ArrowRight size={12} />
                      </Link>
                    </div>
                  )}
                </div>
              </div>
            ))}

            <div className="pt-1">
              <p className="text-[11px] font-semibold text-[#4a5750] mb-1.5">
                Quick questions:
              </p>
              <div className="flex flex-wrap gap-1.5">
                {QUICK_TOPICS.map((t) => (
                  <button
                    key={t.label}
                    type="button"
                    onClick={() => handleAsk(t.question)}
                    className="text-left text-[11px] font-medium px-2.5 py-1.5 rounded-full bg-white border border-[#ddd3c6] text-[#14352b] hover:border-[#14352b] hover:bg-[#14352b] hover:text-white transition-colors"
                  >
                    {t.label}
                  </button>
                ))}
              </div>
            </div>
          </div>

          <form
            onSubmit={(e) => {
              e.preventDefault();
              handleAsk(questionInput);
            }}
            className="p-3 bg-white border-t border-[#ddd3c6] flex items-center gap-2"
          >
            <input
              type="text"
              value={questionInput}
              onChange={(e) => setQuestionInput(e.target.value)}
              placeholder="Ask about rates, renewals, locations..."
              className="flex-1 text-xs px-3.5 py-2.5 rounded-full bg-[#f7f1ea] border border-[#ddd3c6] text-[#1b2420] placeholder:text-[#5d6a63] focus:outline-none focus:border-[#14352b]"
            />
            <button
              type="submit"
              aria-label="Send question"
              className="w-9 h-9 rounded-full bg-[#14352b] hover:bg-[#0e2820] text-white flex items-center justify-center shrink-0"
            >
              <Send size={14} />
            </button>
          </form>
        </div>
      )}

      {/* Floating Action Buttons (Instant Help + WhatsApp) */}
      <div className="fixed right-5 bottom-5 z-50 flex items-center gap-2.5">
        <button
          type="button"
          onClick={() => setHelpOpen(!helpOpen)}
          aria-label="Instant Help & Answers"
          className="h-12 px-4 rounded-full bg-[#14352b] hover:bg-[#0e2820] text-white border border-[#c9a15a]/40 shadow-[0_12px_30px_rgba(14,40,32,0.3)] flex items-center gap-2 text-xs font-semibold transition-transform hover:-translate-y-0.5"
        >
          <HelpCircle size={18} className="text-[#c9a15a]" />
          <span className="hidden sm:inline">Instant Help</span>
        </button>

        <Link
          href={`https://wa.me/${whatsappDigits}`}
          target="_blank"
          aria-label="WhatsApp booking"
          className="w-14 h-14 rounded-full flex items-center justify-center bg-[#25d366] hover:bg-[#1ebe5d] text-white shadow-[0_15px_35px_rgba(37,211,102,0.35)] hover:-translate-y-0.5 transition-transform"
        >
          <MessageCircle size={26} />
        </Link>
      </div>
    </>
  );
}
