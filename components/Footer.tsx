"use client";

import Link from "next/link";
import { MessageCircle, Instagram, Facebook, MapPin, Phone, Mail } from "lucide-react";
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

export default function Footer() {
  const [settings, setSettings] = useState<Record<string, string>>({});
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
                    <img
                      src={settings.logo_url}
                      alt="HOJ Hostel"
                      className="w-full h-full object-contain"
                    />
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
                  "Comfortable, affordable accommodation in Lagos. Flexible stays for students, NYSC members, and professionals."}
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
              <h4 className="font-display text-white font-semibold mb-4 text-base">Quick Links</h4>
              <div className="grid grid-cols-2 gap-y-2.5 gap-x-4 text-sm text-[#d9d2c5]">
                <Link href="/" className="hover:text-[#c9a15a] transition-colors">
                  Home
                </Link>
                <Link href="/availability" className="hover:text-[#c9a15a] transition-colors">
                  Availability
                </Link>
                <Link href="/locations" className="hover:text-[#c9a15a] transition-colors">
                  Locations
                </Link>
                <Link href="/pricing" className="hover:text-[#c9a15a] transition-colors">
                  Pricing
                </Link>
                <Link href="/book" className="hover:text-[#c9a15a] transition-colors">
                  Book Now
                </Link>
                <Link href="/login" className="hover:text-[#c9a15a] transition-colors">
                  Login
                </Link>
              </div>
            </div>

            {/* Contact */}
            <div>
              <h4 className="font-display text-white font-semibold mb-4 text-base">Contact</h4>
              <div className="space-y-2.5 text-sm text-[#d9d2c5]">
                <p className="flex items-center gap-2">
                  <Phone size={15} className="text-[#c9a15a] shrink-0" />
                  <a href={`tel:+${whatsappDigits}`} className="text-white hover:text-[#c9a15a]">
                    {settings.whatsapp_number || "+234 814 541 6775"}
                  </a>
                </p>
                <p className="flex items-center gap-2">
                  <Mail size={15} className="text-[#c9a15a] shrink-0" />
                  <a
                    href={`mailto:${contactEmail}`}
                    className="text-white hover:text-[#c9a15a] break-all"
                  >
                    {contactEmail}
                  </a>
                </p>
                <p className="flex items-start gap-2">
                  <MapPin size={15} className="text-[#c9a15a] shrink-0 mt-0.5" />
                  <span>Golden Rays Estate, Olokonla, Ajah</span>
                </p>
                <p className="flex items-start gap-2">
                  <MapPin size={15} className="text-[#c9a15a] shrink-0 mt-0.5" />
                  <span>Greenland Estate, Olokonla Ajah</span>
                </p>
              </div>
              <Link
                href={`https://wa.me/${whatsappDigits}`}
                target="_blank"
                className="inline-flex items-center gap-2 mt-5 px-5 py-2.5 rounded-full bg-[#c9a15a] hover:bg-[#d6b06c] text-[#0e2820] font-semibold text-xs transition-colors"
              >
                Chat on WhatsApp
              </Link>
            </div>
          </div>

          <div className="pt-6 flex flex-wrap justify-between gap-4 text-xs text-[#d9d2c5]">
            <div>
              &copy; {new Date().getFullYear()} House of Jesse / HOJ Hostel. All rights reserved.
            </div>
            <div>Ajah, Lagos · Safe · Clean · Comfortable</div>
          </div>
        </div>
      </footer>

      {/* Floating WhatsApp button */}
      <Link
        href={`https://wa.me/${whatsappDigits}`}
        target="_blank"
        aria-label="WhatsApp booking"
        className="fixed right-5 bottom-5 z-50 w-[60px] h-[60px] rounded-full flex items-center justify-center bg-gradient-to-br from-[#25d366] to-[#18b453] text-white shadow-[0_15px_40px_rgba(37,211,102,0.35)] hover:-translate-y-1 transition-transform"
      >
        <MessageCircle size={28} />
      </Link>
    </>
  );
}
