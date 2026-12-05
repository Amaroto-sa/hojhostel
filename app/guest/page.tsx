"use client";

import { useState } from "react";
import Link from "next/link";
import { CheckCircle2, UserPlus, ArrowLeft } from "lucide-react";

export default function GuestRegistrationPage() {
  const [guestName, setGuestName] = useState("");
  const [hostName, setHostName] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [submitted, setSubmitted] = useState<{ guestName: string; hostName: string } | null>(null);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setLoading(true);
    setError("");

    try {
      const res = await fetch("/api/guests", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ guestName, hostName }),
      });

      const data = await res.json();
      if (!res.ok) {
        setError(data.error || "Unable to submit guest registration.");
        setLoading(false);
        return;
      }

      setSubmitted({ guestName: data.guestName, hostName: data.hostName });
      setGuestName("");
      setHostName("");
    } catch {
      setError("An unexpected error occurred. Please try again.");
    } finally {
      setLoading(false);
    }
  }

  if (submitted) {
    return (
      <div className="mx-auto w-[min(1200px,100%-2rem)] py-16">
        <div className="bg-white border border-[#ddd3c6] rounded-2xl p-8 md:p-10 max-w-md mx-auto text-center shadow-sm">
          <div className="w-16 h-16 mx-auto rounded-full bg-[#FFEBC2] border border-[#FFD166] flex items-center justify-center text-[#E04600] mb-5">
            <CheckCircle2 size={34} />
          </div>
          <h1 className="font-display text-3xl text-[#111111] mb-2">Guest Signed In</h1>
          <p className="text-[#57534e] text-sm leading-relaxed mb-6">
            <strong className="text-[#111111]">{submitted.guestName}</strong> visiting{" "}
            <strong className="text-[#111111]">{submitted.hostName}</strong> has been logged at
            reception.
          </p>
          <div className="flex flex-wrap gap-3 justify-center">
            <button
              type="button"
              onClick={() => setSubmitted(null)}
              className="px-6 py-3 rounded-full bg-[#111111] hover:bg-[#000000] text-white font-semibold text-sm transition-colors"
            >
              Register Another Guest
            </button>
            <Link
              href="/book"
              className="px-6 py-3 rounded-full bg-[#FF5A00] hover:bg-[#FFB400] text-[#000000] font-bold text-sm transition-colors"
            >
              Back to Booking
            </Link>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="mx-auto w-[min(1200px,100%-2rem)] py-14">
      <div className="max-w-md mx-auto">
        <Link
          href="/book"
          className="inline-flex items-center gap-1.5 text-sm font-semibold text-[#111111] hover:text-[#E04600] mb-6 transition-colors"
        >
          <ArrowLeft size={16} /> Back to Bookings
        </Link>

        <div className="bg-white border border-[#ddd3c6] rounded-2xl p-8 shadow-sm">
          <div className="flex items-center gap-3 mb-4">
            <div className="w-11 h-11 rounded-xl bg-[#111111] text-[#FF5A00] flex items-center justify-center shrink-0">
              <UserPlus size={22} />
            </div>
            <div>
              <span className="block text-[11px] font-bold uppercase tracking-widest text-[#E04600]">
                Reception Sign-In
              </span>
              <h1 className="font-display text-2xl text-[#111111]">Guest Registration</h1>
            </div>
          </div>

          <p className="text-sm text-[#57534e] mb-6">
            Visiting a resident at House of Jesse Hostel? Enter your name and the resident you are
            visiting below.
          </p>

          {error && (
            <div className="bg-red-50 border border-red-300 text-red-800 text-sm font-medium p-3.5 rounded-xl mb-5">
              {error}
            </div>
          )}

          <form onSubmit={handleSubmit} className="space-y-4">
            <div>
              <label
                htmlFor="guestName"
                className="block text-xs font-bold uppercase tracking-wider text-[#111111] mb-1.5"
              >
                Guest Name *
              </label>
              <input
                id="guestName"
                type="text"
                required
                minLength={2}
                value={guestName}
                onChange={(e) => setGuestName(e.target.value)}
                placeholder="Enter your full name"
                className="w-full bg-[#f7f1ea] border border-[#ddd3c6] rounded-xl px-4 py-3 text-[#1c1917] font-medium focus:outline-none focus:border-[#111111]"
              />
            </div>

            <div>
              <label
                htmlFor="hostName"
                className="block text-xs font-bold uppercase tracking-wider text-[#111111] mb-1.5"
              >
                Host (Resident Visiting) *
              </label>
              <input
                id="hostName"
                type="text"
                required
                minLength={2}
                value={hostName}
                onChange={(e) => setHostName(e.target.value)}
                placeholder="Enter resident's name"
                className="w-full bg-[#f7f1ea] border border-[#ddd3c6] rounded-xl px-4 py-3 text-[#1c1917] font-medium focus:outline-none focus:border-[#111111]"
              />
            </div>

            <button
              type="submit"
              disabled={loading}
              className="w-full bg-[#111111] hover:bg-[#000000] text-white font-semibold py-3.5 rounded-full shadow-sm transition-colors disabled:opacity-50 text-sm mt-2"
            >
              {loading ? "Submitting..." : "Submit"}
            </button>
          </form>
        </div>
      </div>
    </div>
  );
}
