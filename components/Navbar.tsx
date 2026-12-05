"use client";

import Link from "next/link";
import { useState, useEffect } from "react";
import { Menu, X, MapPin, Phone, Mail, User, Calendar, RefreshCw } from "lucide-react";
import { useSession } from "next-auth/react";
import { usePathname } from "next/navigation";

export default function Navbar() {
  const [isOpen, setIsOpen] = useState(false);
  const [logoUrl, setLogoUrl] = useState<string | null>(null);
  const [showAuth, setShowAuth] = useState(true);
  const [whatsapp, setWhatsapp] = useState("2348145416775");
  const [contactEmail, setContactEmail] = useState("houseofjessehostel@gmail.com");
  const { data: session } = useSession();
  const pathname = usePathname();

  useEffect(() => {
    fetch("/api/settings")
      .then((r) => r.json())
      .then((data) => {
        if (data.logo_url) setLogoUrl(data.logo_url);
        if (data.enable_user_auth === "false") setShowAuth(false);
        if (data.whatsapp_number) setWhatsapp(data.whatsapp_number.replace(/\D/g, ""));
        if (data.contact_email) setContactEmail(data.contact_email);
      })
      .catch(() => {});
  }, []);

  if (pathname?.startsWith("/admin")) return null;

  const isHome = pathname === "/";
  const sectionLink = (section: string) => (isHome ? `#${section}` : `/#${section}`);
  const formattedPhone = whatsapp.startsWith("234")
    ? `+234 ${whatsapp.slice(3, 6)} ${whatsapp.slice(6, 9)} ${whatsapp.slice(9)}`
    : whatsapp;

  const navItems = [
    { label: "Home", href: "/", active: pathname === "/" },
    { label: "Availability", href: "/availability", active: pathname === "/availability" },
    { label: "Rooms & Pricing", href: "/pricing", active: pathname === "/pricing" },
    { label: "Locations", href: "/locations", active: pathname === "/locations" },
    { label: "Amenities", href: sectionLink("amenities"), active: false },
    { label: "Gallery", href: sectionLink("gallery"), active: false },
    { label: "Bookings", href: "/book", active: pathname === "/book" },
  ];

  return (
    <>
      {/* Top Hospitality Bar */}
      <div className="bg-[#111111] text-[#e9e2d6] text-[0.82rem] border-b border-[#000000]">
        <div className="mx-auto w-[min(1200px,100%-2rem)] py-2 flex flex-wrap items-center justify-between gap-3">
          <ul className="flex flex-wrap items-center gap-x-6 gap-y-1">
            <li className="hidden sm:flex items-center gap-1.5 text-[#e9e2d6]">
              <MapPin size={14} className="text-[#FF5A00] shrink-0" />
              <span>Olokonla, Ajah, Lagos State</span>
            </li>
            <li className="flex items-center gap-1.5">
              <Phone size={14} className="text-[#FF5A00] shrink-0" />
              <a href={`tel:+${whatsapp}`} className="hover:text-[#FF5A00] transition-colors">
                {formattedPhone}
              </a>
            </li>
            <li className="hidden md:flex items-center gap-1.5">
              <Mail size={14} className="text-[#FF5A00] shrink-0" />
              <a href={`mailto:${contactEmail}`} className="hover:text-[#FF5A00] transition-colors">
                {contactEmail}
              </a>
            </li>
          </ul>

          <ul className="flex flex-wrap items-center gap-3 sm:gap-4">
            <li>
              <Link href={sectionLink("about")} className="hover:text-[#FF5A00] transition-colors">
                About Us
              </Link>
            </li>
            <li className="border-l border-[#5A4F46] pl-3 sm:pl-4">
              <Link href={sectionLink("faq")} className="hover:text-[#FF5A00] transition-colors">
                FAQ
              </Link>
            </li>
            <li className="border-l border-[#5A4F46] pl-3 sm:pl-4">
              <Link href={sectionLink("contact")} className="hover:text-[#FF5A00] transition-colors">
                Contact Us
              </Link>
            </li>
            {session ? (
              <li>
                <Link
                  href={
                    session.user?.role === "ADMIN" || session.user?.role === "SUPER_ADMIN"
                      ? "/admin"
                      : "/dashboard"
                  }
                  className="border border-[#8A7F73] hover:border-[#FF5A00] hover:text-[#FF5A00] rounded-full px-3.5 py-1 inline-flex items-center gap-1.5 font-medium transition-colors"
                >
                  <User size={13} />
                  {session.user?.role === "ADMIN" || session.user?.role === "SUPER_ADMIN"
                    ? "Admin Console"
                    : "My Dashboard"}
                </Link>
              </li>
            ) : showAuth ? (
              <li>
                <Link
                  href="/login"
                  className="border border-[#8A7F73] hover:border-[#FF5A00] hover:text-[#FF5A00] rounded-full px-3.5 py-1 inline-flex items-center gap-1.5 font-medium transition-colors"
                >
                  <User size={13} />
                  Resident Login
                </Link>
              </li>
            ) : null}
          </ul>
        </div>
      </div>

      {/* Main Sticky Header */}
      <header className="sticky top-0 z-40 bg-[#f7f1ea]/95 backdrop-blur-md border-b border-[#ddd3c6]">
        <div className="mx-auto w-[min(1200px,100%-2rem)] py-3 flex items-center justify-between gap-4 relative">
          {/* Brand */}
          <Link href="/" className="flex items-center gap-3 group" aria-label="HOJ Hostel home">
            {logoUrl ? (
              <div className="w-12 h-12 rounded-xl border border-[#ddd3c6] bg-white p-1 flex items-center justify-center overflow-hidden shrink-0">
                <img src={logoUrl} alt="HOJ Hostel Logo" className="w-full h-full object-contain" />
              </div>
            ) : (
              <svg
                viewBox="0 0 56 46"
                fill="none"
                stroke="#111111"
                strokeWidth="2.4"
                strokeLinejoin="round"
                strokeLinecap="round"
                aria-hidden="true"
                className="w-[52px] h-[42px] shrink-0"
              >
                <path d="M3 22 28 4l25 18M8 20v22h40V20" />
                <path d="M15 35h26M15 35v-8h26v8M15 31h8v-4h-8z" />
              </svg>
            )}
            <div>
              <b className="font-display text-[1.45rem] sm:text-[1.65rem] font-semibold text-[#111111] leading-none block tracking-[0.01em]">
                HOJ HOSTEL
              </b>
              <small className="text-[0.74rem] text-[#57534e] font-medium block mt-1">
                House of Jesse · Ajah, Lagos
              </small>
            </div>
          </Link>

          {/* Desktop Navigation */}
          <nav className="hidden lg:block" aria-label="Main">
            <ul className="flex items-center gap-1">
              {navItems.map((item) => (
                <li key={item.label}>
                  <Link
                    href={item.href}
                    aria-current={item.active ? "page" : undefined}
                    className={`block px-4 py-2 rounded-full font-medium text-[0.94rem] transition-colors ${
                      item.active
                        ? "bg-[#111111] text-white font-semibold"
                        : "text-[#1c1917] hover:text-[#E04600] hover:bg-[#111111]/5"
                    }`}
                  >
                    {item.label}
                  </Link>
                </li>
              ))}
            </ul>
          </nav>

          {/* Desktop CTAs */}
          <div className="hidden lg:flex items-center gap-2.5">
            <Link
              href="/book?mode=renew"
              className="inline-flex items-center justify-center gap-1.5 rounded-full font-semibold text-[0.9rem] px-4 py-2.5 border border-[#111111]/25 text-[#111111] hover:bg-[#111111]/5 transition-colors"
            >
              <RefreshCw size={15} />
              Extend Stay
            </Link>
            <Link
              href="/book"
              className="inline-flex items-center justify-center gap-2 rounded-full font-semibold text-[0.95rem] px-5 py-2.5 bg-[#111111] hover:bg-[#000000] text-white transition-colors shadow-sm"
            >
              <Calendar size={16} />
              Book a Room
            </Link>
          </div>

          {/* Mobile Menu Button */}
          <button
            type="button"
            onClick={() => setIsOpen(!isOpen)}
            aria-expanded={isOpen}
            aria-label="Toggle navigation menu"
            className="lg:hidden w-11 h-11 rounded-xl border border-[#ddd3c6] bg-white flex items-center justify-center text-[#111111]"
          >
            {isOpen ? <X size={22} /> : <Menu size={22} />}
          </button>
        </div>

        {/* Mobile Drawer */}
        {isOpen && (
          <nav
            aria-label="Mobile navigation"
            className="lg:hidden bg-[#f7f1ea] border-t border-[#ddd3c6] px-4 pt-3 pb-5 shadow-xl"
          >
            <ul className="mx-auto w-[min(1200px,100%)] flex flex-col gap-1">
              {navItems.map((item) => (
                <li key={item.label}>
                  <Link
                    href={item.href}
                    onClick={() => setIsOpen(false)}
                    className={`block px-4 py-3 rounded-xl font-medium text-base ${
                      item.active
                        ? "bg-[#111111] text-white font-semibold"
                        : "text-[#1c1917] hover:bg-[#111111]/5"
                    }`}
                  >
                    {item.label}
                  </Link>
                </li>
              ))}
              {session ? (
                <li>
                  <Link
                    href={
                      session.user?.role === "ADMIN" || session.user?.role === "SUPER_ADMIN"
                        ? "/admin"
                        : "/dashboard"
                    }
                    onClick={() => setIsOpen(false)}
                    className="block px-4 py-3 rounded-xl font-medium text-base text-[#1c1917] hover:bg-[#111111]/5"
                  >
                    {session.user?.role === "ADMIN" || session.user?.role === "SUPER_ADMIN"
                      ? "Admin Console"
                      : "My Dashboard"}
                  </Link>
                </li>
              ) : showAuth ? (
                <li>
                  <Link
                    href="/login"
                    onClick={() => setIsOpen(false)}
                    className="block px-4 py-3 rounded-xl font-medium text-base text-[#1c1917] hover:bg-[#111111]/5"
                  >
                    Resident Login / Register
                  </Link>
                </li>
              ) : null}
            </ul>

            <div className="mx-auto w-[min(1200px,100%)] grid grid-cols-1 sm:grid-cols-2 gap-2.5 mt-4 pt-3 border-t border-[#ddd3c6]">
              <Link
                href="/book"
                onClick={() => setIsOpen(false)}
                className="inline-flex items-center justify-center gap-2 rounded-full font-semibold py-3 px-5 bg-[#111111] text-white"
              >
                <Calendar size={16} />
                Book a Room
              </Link>
              <Link
                href="/book?mode=renew"
                onClick={() => setIsOpen(false)}
                className="inline-flex items-center justify-center gap-2 rounded-full font-semibold py-3 px-5 bg-[#FF5A00] text-[#000000]"
              >
                <RefreshCw size={16} />
                Extend / Renew Stay
              </Link>
            </div>
          </nav>
        )}
      </header>
    </>
  );
}
