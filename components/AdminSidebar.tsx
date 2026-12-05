"use client";

import { useState, useEffect } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import {
  LayoutDashboard,
  Users,
  Home,
  Calendar,
  Settings,
  LogOut,
  Star,
  ImageIcon,
  UserCircle,
  Menu,
  X,
  AlertCircle,
  Mail,
  ShieldCheck,
  Wallet,
  CheckSquare,
  Bell,
  MessageSquare,
  QrCode,
  ExternalLink,
} from "lucide-react";

interface AdminSidebarProps {
  session: any;
  logoUrl?: string | null;
}

export default function AdminSidebar({ session, logoUrl }: AdminSidebarProps) {
  const [isOpen, setIsOpen] = useState(false);
  const [imageError, setImageError] = useState(false);
  const pathname = usePathname();

  useEffect(() => {
    setIsOpen(false);
  }, [pathname]);

  const navItems = [
    { href: "/admin", label: "Dashboard", icon: LayoutDashboard },
    { href: "/admin/finance", label: "Finance & Expenses", icon: Wallet },
    { href: "/admin/broadcast", label: "WhatsApp Broadcast", icon: MessageSquare },
    { href: "/admin/notices", label: "System Notices", icon: Bell },
    { href: "/admin/clearance", label: "Move-Out Checklists", icon: CheckSquare },
    { href: "/admin/users", label: "User Accounts", icon: UserCircle },
    { href: "/admin/listings", label: "Listings & Room Map", icon: Home },
    { href: "/admin/bookings", label: "Bookings", icon: Calendar },
    { href: "/admin/qr", label: "QR Code Check-In", icon: QrCode },
    { href: "/admin/residents", label: "Residents", icon: Users },
    { href: "/admin/guests", label: "Guest Register", icon: Users },
    { href: "/admin/complaints", label: "Complaints", icon: AlertCircle },
    { href: "/admin/inquiries", label: "Inquiries", icon: Mail },
    { href: "/admin/emails", label: "Mailing & Emails", icon: Mail },
    { href: "/admin/testimonials", label: "Testimonials", icon: Star },
    { href: "/admin/gallery", label: "Gallery", icon: ImageIcon },
    { href: "/admin/settings", label: "Settings", icon: Settings },
    { href: "/admin/security", label: "Security", icon: ShieldCheck },
  ];

  const adminName = session?.user?.name || session?.user?.email || "Admin";

  return (
    <>
      {/* Mobile Top Bar */}
      <div className="admin-sidebar lg:hidden fixed top-0 left-0 right-0 z-50 bg-[#111111] border-b border-[#000000] px-5 py-3.5 flex items-center justify-between text-white">
        <Link href="/" className="flex items-center gap-3">
          <div className="w-9 h-9 rounded-xl border border-[#FF5A00]/40 flex items-center justify-center bg-[#000000] overflow-hidden">
            {logoUrl && !imageError ? (
              <img
                src={logoUrl}
                alt="Logo"
                className="w-full h-full object-contain bg-white p-0.5"
                onError={() => setImageError(true)}
              />
            ) : (
              <span className="font-display font-bold text-[#FF5A00] text-xs">HOJ</span>
            )}
          </div>
          <div>
            <span className="font-display text-white text-sm font-semibold block leading-none">
              HOJ HOSTEL
            </span>
            <small className="text-[10px] text-[#FF5A00] font-medium">Admin Console</small>
          </div>
        </Link>
        <button
          type="button"
          onClick={() => setIsOpen(!isOpen)}
          className="p-2 rounded-xl bg-[#000000] border border-[#FF5A00]/30 text-white hover:bg-[#000000]/80 transition"
        >
          {isOpen ? <X size={20} /> : <Menu size={20} />}
        </button>
      </div>

      {/* Overlay for mobile */}
      {isOpen && (
        <div
          className="lg:hidden fixed inset-0 z-[60] bg-black/50 backdrop-blur-sm transition-opacity"
          onClick={() => setIsOpen(false)}
        />
      )}

      {/* Sidebar Container */}
      <aside
        className={`
          admin-sidebar fixed lg:static inset-y-0 left-0 z-[70]
          w-[280px] bg-[#111111] text-[#e9e2d6] border-r border-[#000000]
          flex flex-col transform transition-transform duration-300 ease-in-out
          ${isOpen ? "translate-x-0" : "-translate-x-full lg:translate-x-0"}
        `}
      >
        {/* Logo Section */}
        <div className="p-6 pb-5 border-b border-[#2A2420]">
          <Link href="/" className="flex items-center gap-3 group">
            <div className="w-[46px] h-[46px] rounded-xl border border-[#FF5A00]/40 flex items-center justify-center relative overflow-hidden bg-[#000000] shrink-0">
              {logoUrl && !imageError ? (
                <img
                  src={logoUrl}
                  alt="Logo"
                  className="w-full h-full object-contain bg-white p-1"
                  onError={() => setImageError(true)}
                />
              ) : (
                <span className="font-display font-bold text-[#FF5A00] text-base">HOJ</span>
              )}
            </div>
            <div className="min-w-0">
              <strong className="font-display text-white text-base block group-hover:text-[#FF5A00] transition-colors leading-tight">
                HOJ HOSTEL
              </strong>
              <small className="text-[#FF5A00] text-xs font-medium flex items-center gap-1 mt-0.5">
                Admin Console <ExternalLink size={11} />
              </small>
            </div>
          </Link>
        </div>

        {/* Nav Links */}
        <nav className="flex-1 px-3.5 py-4 space-y-1 overflow-y-auto custom-scrollbar">
          {navItems.map((item) => {
            const isActive = pathname === item.href;
            return (
              <Link
                key={item.href}
                href={item.href}
                className={`
                  flex items-center gap-3 px-4 py-3 rounded-xl transition-all duration-150 group
                  ${
                    isActive
                      ? "bg-[#FF5A00] text-[#000000] font-bold shadow-md"
                      : "text-[#e9e2d6] hover:bg-[#000000]/60 hover:text-white font-medium"
                  }
                `}
              >
                <item.icon
                  size={18}
                  className={
                    isActive
                      ? "text-[#000000]"
                      : "text-[#FF5A00] opacity-90 group-hover:opacity-100"
                  }
                />
                <span className="text-sm">{item.label}</span>
              </Link>
            );
          })}
        </nav>

        {/* User / Sign Out */}
        <div className="p-5 border-t border-[#2A2420] mt-auto">
          <div className="mb-3 px-3.5 py-2.5 rounded-xl bg-[#000000] border border-[#2A2420]">
            <p className="text-[10px] text-[#FF5A00] uppercase tracking-widest font-bold mb-0.5">
              Signed In As
            </p>
            <p className="text-white text-xs font-semibold truncate">{adminName}</p>
          </div>
          <Link
            href="/api/auth/signout"
            className="flex items-center justify-center gap-2.5 w-full py-3 rounded-full bg-white/10 border border-white/20 text-white hover:bg-red-600 hover:border-red-600 transition-all font-semibold text-xs"
          >
            <LogOut size={16} /> Sign Out
          </Link>
        </div>
      </aside>

      <style jsx global>{`
        .custom-scrollbar::-webkit-scrollbar {
          width: 4px;
        }
        .custom-scrollbar::-webkit-scrollbar-track {
          background: transparent;
        }
        .custom-scrollbar::-webkit-scrollbar-thumb {
          background: rgba(201, 161, 90, 0.25);
          border-radius: 10px;
        }
      `}</style>
    </>
  );
}
