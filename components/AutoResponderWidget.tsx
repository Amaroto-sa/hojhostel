"use client";

import { useState, useEffect, useRef } from "react";
import { usePathname } from "next/navigation";
import Link from "next/link";
import { MessageSquare, X, Send, Sparkles, ArrowUpRight } from "lucide-react";

interface ChatMessage {
  id: string;
  sender: "bot" | "user";
  text: string;
  action?: { label: string; href: string; external?: boolean };
}

const QUICK_TOPICS = [
  { label: "Room Rates", query: "rates" },
  { label: "Locations", query: "location" },
  { label: "Renew / Extend Stay", query: "renew" },
  { label: "3% Loyalty Discount", query: "loyalty" },
];

export default function AutoResponderWidget() {
  const pathname = usePathname();
  const [enabled, setEnabled] = useState(true);
  const [isOpen, setIsOpen] = useState(false);
  const [input, setInput] = useState("");
  const [whatsapp, setWhatsapp] = useState("2348145416775");
  const [messages, setMessages] = useState<ChatMessage[]>([
    {
      id: "welcome",
      sender: "bot",
      text: "Hello! Welcome to House of Jesse (HOJ) Hostel. Ask me anything about room rates, locations, availability, or extending your stay for an instant reply.",
    },
  ]);

  const scrollRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    fetch("/api/settings")
      .then((r) => r.json())
      .then((data) => {
        if (data.auto_responder_enabled === "false") setEnabled(false);
        if (data.whatsapp_number) setWhatsapp(data.whatsapp_number.replace(/\D/g, ""));
      })
      .catch(() => {});
  }, []);

  useEffect(() => {
    if (scrollRef.current) {
      scrollRef.current.scrollTop = scrollRef.current.scrollHeight;
    }
  }, [messages, isOpen]);

  if (!enabled || pathname?.startsWith("/admin")) {
    return null;
  }

  function getAutoReply(raw: string): Omit<ChatMessage, "id" | "sender"> {
    const q = raw.toLowerCase();

    if (/price|rate|cost|how much|fee|amount|weekly|monthly|daily/.test(q)) {
      return {
        text: "Our weekly rates start at ₦30,000/week for shared rooms, ₦40,000/week for standard private/shared rooms, and ₦70,000/week for Premium Single Rooms. Daily and monthly plans are also available!",
        action: { label: "Check Live Availability", href: "/availability" },
      };
    }

    if (/where|locat|address|ajah|estate|olokonla/.test(q)) {
      return {
        text: "We operate two secure locations in Ajah, Lagos: HOJ 1 (Golden Rays Estate, Olokonla) and HOJ 2 (Greenland Estate, Olokonla Ajah). Both feature CCTV, steady electricity, and solar backup.",
        action: { label: "View Locations", href: "/locations" },
      };
    }

    if (/renew|extend|qr|stay|returning/.test(q)) {
      return {
        text: "Returning residents can extend their stay in just 3 clicks — enter your phone number or email to auto-fill your details without re-uploading your ID!",
        action: { label: "Extend Stay Now", href: "/book?mode=renew" },
      };
    }

    if (/loyalty|discount|vip|3%|5 times/.test(q)) {
      return {
        text: "Residents who extend their stay 5 times automatically unlock our 3% Loyalty VIP Discount on subsequent renewals!",
        action: { label: "Extend / Check Status", href: "/book?mode=renew" },
      };
    }

    if (/wifi|power|light|electric|water|cctv|amenit|kitchen/.test(q)) {
      return {
        text: "HOJ Hostel provides steady electricity with solar backup, CCTV security, clean water supply, high-speed Wi-Fi, wardrobes, kitchen access, and regular cleaning.",
        action: { label: "Book a Space", href: "/book" },
      };
    }

    if (/book|reserve|id|document|check.?in/.test(q)) {
      return {
        text: "You can book online in 2 minutes! First-time guests upload one front-view Government ID. Returning guests can auto-fill and skip ID upload.",
        action: { label: "Go to Booking Form", href: "/book" },
      };
    }

    if (/human|agent|call|manager|whatsapp|help|issue|complaint/.test(q)) {
      return {
        text: "You can message our management team directly on WhatsApp or submit an inquiry anytime for prompt human support.",
        action: {
          label: "Chat on WhatsApp",
          href: `https://wa.me/${whatsapp}`,
          external: true,
        },
      };
    }

    return {
      text: "Thanks for reaching out! You can check real-time room availability, book or renew online in 3 clicks, or chat directly with our team on WhatsApp.",
      action: {
        label: "Chat on WhatsApp",
        href: `https://wa.me/${whatsapp}`,
        external: true,
      },
    };
  }

  function handleSend(textOverride?: string) {
    const query = (textOverride ?? input).trim();
    if (!query) return;

    const userMsg: ChatMessage = {
      id: `u-${Date.now()}`,
      sender: "user",
      text: query,
    };

    const reply = getAutoReply(query);
    const botMsg: ChatMessage = {
      id: `b-${Date.now() + 1}`,
      sender: "bot",
      ...reply,
    };

    setMessages((prev) => [...prev, userMsg, botMsg]);
    if (!textOverride) setInput("");
  }

  return (
    <div className="fixed bottom-5 left-5 z-[9000] flex flex-col items-start gap-3">
      {isOpen && (
        <div className="w-[330px] max-w-[calc(100vw-2.5rem)] bg-[#111115] border border-white/15 rounded-2xl shadow-2xl overflow-hidden flex flex-col">
          {/* Header */}
          <div className="px-4 py-3.5 bg-gradient-to-r from-[#ff7a1a] to-[#ff9f5a] text-[#111] flex items-center justify-between">
            <div className="flex items-center gap-2.5">
              <Sparkles size={18} />
              <div>
                <strong className="block text-sm leading-tight">HOJ Instant Assistant</strong>
                <span className="text-[11px] font-medium opacity-80">Automated instant replies</span>
              </div>
            </div>
            <button
              onClick={() => setIsOpen(false)}
              className="p-1 rounded-lg hover:bg-black/10 transition"
              aria-label="Close assistant"
            >
              <X size={18} />
            </button>
          </div>

          {/* Quick Topic Chips */}
          <div className="px-3 py-2.5 border-b border-white/10 flex flex-wrap gap-1.5 bg-white/[0.02]">
            {QUICK_TOPICS.map((t) => (
              <button
                key={t.label}
                type="button"
                onClick={() => handleSend(t.label)}
                className="text-[11px] font-semibold px-2.5 py-1 rounded-full bg-white/5 hover:bg-[#ff7a1a]/20 hover:text-[#ff9f5a] border border-white/10 text-gray-300 transition"
              >
                {t.label}
              </button>
            ))}
          </div>

          {/* Messages */}
          <div ref={scrollRef} className="p-3.5 space-y-3 max-h-[280px] overflow-y-auto">
            {messages.map((m) => (
              <div
                key={m.id}
                className={`flex flex-col ${m.sender === "user" ? "items-end" : "items-start"}`}
              >
                <div
                  className={`max-w-[85%] rounded-2xl px-3.5 py-2.5 text-xs leading-relaxed ${
                    m.sender === "user"
                      ? "bg-[#ff7a1a] text-[#111] font-semibold rounded-br-sm"
                      : "bg-white/10 text-gray-200 rounded-bl-sm"
                  }`}
                >
                  {m.text}
                </div>
                {m.action && (
                  <Link
                    href={m.action.href}
                    target={m.action.external ? "_blank" : undefined}
                    onClick={() => !m.action?.external && setIsOpen(false)}
                    className="mt-1.5 inline-flex items-center gap-1 text-[11px] font-bold text-[#ff7a1a] hover:underline"
                  >
                    {m.action.label} <ArrowUpRight size={12} />
                  </Link>
                )}
              </div>
            ))}
          </div>

          {/* Input */}
          <form
            onSubmit={(e) => {
              e.preventDefault();
              handleSend();
            }}
            className="p-2.5 border-t border-white/10 flex gap-2 bg-[#0a0a0c]"
          >
            <input
              type="text"
              value={input}
              onChange={(e) => setInput(e.target.value)}
              placeholder="Ask about rates, rooms, renewals..."
              className="flex-1 bg-white/5 border border-white/10 rounded-xl px-3 py-2 text-xs text-white focus:outline-none focus:border-[#ff7a1a]"
            />
            <button
              type="submit"
              className="p-2 rounded-xl bg-[#ff7a1a] text-[#111] hover:bg-[#ff9f5a] transition"
              aria-label="Send question"
            >
              <Send size={15} />
            </button>
          </form>
        </div>
      )}

      <button
        onClick={() => setIsOpen(!isOpen)}
        className="flex items-center gap-2.5 px-4 py-3 rounded-full bg-[#121216] border border-[#ff7a1a]/45 text-white shadow-[0_10px_30px_rgba(0,0,0,0.5)] hover:border-[#ff7a1a] transition group"
      >
        <span className="w-2.5 h-2.5 rounded-full bg-green-400 animate-pulse"></span>
        <MessageSquare size={18} className="text-[#ff7a1a]" />
        <span className="text-xs font-bold tracking-wide">Quick Help</span>
      </button>
    </div>
  );
}
