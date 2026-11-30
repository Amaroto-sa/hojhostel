"use client";

import { useState, useEffect } from "react";
import { useSession } from "next-auth/react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import {
  Sparkles,
  RefreshCw,
  CheckCircle2,
  QrCode,
  Search,
  Award,
  UserCheck,
  ShieldCheck,
  ArrowRight,
} from "lucide-react";

const REFERRAL_OPTIONS = [
  "Google",
  "Instagram",
  "TikTok",
  "WhatsApp",
  "Referral",
  "Facebook",
  "Other",
];

interface LookupResult {
  found: boolean;
  residentId?: string | null;
  name?: string;
  phone?: string;
  email?: string;
  address?: string;
  emergencyContact?: string;
  emergencyRel?: string;
  emergencyContactMasked?: string;
  hasIdOnFile?: boolean;
  hasEmergencyOnFile?: boolean;
  hasAddressOnFile?: boolean;
  currentStay?: {
    residentId: string | null;
    listingId: string;
    listingTitle: string;
    weeklyPrice: number;
    houseName: string;
    roomId?: string | null;
    roomNumber?: string | null;
    dueDate?: string | null;
    status: string;
    duration: "DAILY" | "WEEKLY" | "MONTHLY";
    durationCount: number;
  } | null;
  loyalty?: {
    renewalCount: number;
    threshold: number;
    eligible: boolean;
    discountPercent: number;
  };
}

export default function BookPage() {
  const { data: session } = useSession();
  const router = useRouter();
  const [loading, setLoading] = useState(false);
  const [success, setSuccess] = useState<{
    id: string;
    bookingType: "NEW" | "RENEWAL";
    discountApplied: number;
    totalPrice: number;
  } | null>(null);
  const [error, setError] = useState("");

  // Mode: "NEW" vs "RENEWAL" (QR 3-click flow)
  const [mode, setMode] = useState<"NEW" | "RENEWAL">("NEW");
  const [isQrEntry, setIsQrEntry] = useState(false);

  // Returning resident lookup
  const [lookupQuery, setLookupQuery] = useState("");
  const [lookingUp, setLookingUp] = useState(false);
  const [lookupData, setLookupData] = useState<LookupResult | null>(null);
  const [lookupError, setLookupError] = useState("");

  const [referralChoice, setReferralChoice] = useState("");
  const [referralOther, setReferralOther] = useState("");

  const [form, setForm] = useState({
    listingId: "",
    checkInDate: new Date().toISOString().split("T")[0],
    duration: "WEEKLY" as "DAILY" | "WEEKLY" | "MONTHLY",
    durationCount: 1,
    residentName: "",
    residentPhone: "",
    residentEmail: "",
    residentAddress: "",
    emergencyContact: "",
    emergencyRel: "",
    notes: "",
    idDocumentUrl: "",
  });

  const [idFile, setIdFile] = useState<File | null>(null);
  const [accommodations, setAccommodations] = useState<
    { id: string; label: string; price: number }[]
  >([]);

  const [isGuestAllowed, setIsGuestAllowed] = useState(true);
  const [whatsapp, setWhatsapp] = useState("2348145416775");

  useEffect(() => {
    const params = new URLSearchParams(window.location.search);
    const listingId = params.get("listingId");
    const paramMode = params.get("mode");
    const qr = params.get("qr");

    if (qr === "1" || qr === "true") setIsQrEntry(true);
    if (paramMode === "renew") setMode("RENEWAL");
    if (listingId) {
      setForm((prev) => ({ ...prev, listingId }));
    }
  }, []);

  useEffect(() => {
    fetch("/api/listings")
      .then((res) => res.json())
      .then((data) => {
        if (Array.isArray(data)) {
          const list = data.map((l: any) => ({
            id: l.id,
            label: `${l.title} @ ${l.house?.name || "HOJ"} — ₦${l.price.toLocaleString()}/wk`,
            price: l.price,
          }));
          setAccommodations(list);
        }
      })
      .catch(() => {});
  }, []);

  useEffect(() => {
    fetch("/api/settings")
      .then((r) => r.json())
      .then((data) => {
        if (data.enable_guest_booking === "false") setIsGuestAllowed(false);
        else setIsGuestAllowed(true);
        if (data.whatsapp_number) setWhatsapp(data.whatsapp_number);
      })
      .catch(() => {});
  }, []);

  // Auto-lookup if signed in
  useEffect(() => {
    if (session?.user?.email && !lookupData) {
      performLookup("me", true);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [session?.user?.email]);

  async function performLookup(queryOverride?: string, silent = false) {
    const q = (queryOverride ?? lookupQuery).trim();
    if (!q) return;

    setLookingUp(true);
    if (!silent) setLookupError("");

    try {
      const res = await fetch(`/api/bookings/lookup?query=${encodeURIComponent(q)}`);
      const data: LookupResult = await res.json();

      if (!data.found) {
        setLookupData(null);
        if (!silent) {
          setLookupError(
            "No previous booking or resident profile matched that phone, email, or reference."
          );
        }
        return;
      }

      setLookupData(data);
      setForm((prev) => ({
        ...prev,
        residentName: data.name || prev.residentName,
        residentPhone: data.phone || prev.residentPhone,
        residentEmail: data.email || prev.residentEmail,
        residentAddress: data.address || prev.residentAddress,
        emergencyContact: data.emergencyContact || prev.emergencyContact,
        emergencyRel: data.emergencyRel || prev.emergencyRel,
        listingId: data.currentStay?.listingId || prev.listingId,
        duration: data.currentStay?.duration || prev.duration,
        checkInDate: data.currentStay?.dueDate
          ? new Date(data.currentStay.dueDate).toISOString().split("T")[0]
          : prev.checkInDate,
      }));
    } catch {
      if (!silent) setLookupError("Unable to search right now. Please try again.");
    } finally {
      setLookingUp(false);
    }
  }

  const handleChange = (
    e: React.ChangeEvent<HTMLInputElement | HTMLSelectElement | HTMLTextAreaElement>
  ) => {
    setForm({ ...form, [e.target.name]: e.target.value });
  };

  const hasIdOnFile = Boolean(lookupData?.found && lookupData.hasIdOnFile);
  const hasEmergencyOnFile = Boolean(lookupData?.found && lookupData.hasEmergencyOnFile);
  const renewalCount = lookupData?.loyalty?.renewalCount || 0;
  const loyaltyEligible = Boolean(lookupData?.loyalty?.eligible);

  // Live Price Calculation matching Backend Math + 3% Loyalty Discount
  const selectedL = accommodations.find((a) => a.id === form.listingId);
  const baseWeekPrice = selectedL ? selectedL.price : lookupData?.currentStay?.weeklyPrice || 0;
  const count = Math.max(1, Number(form.durationCount) || 1);

  let rawPrice = baseWeekPrice * count;
  if (form.duration === "MONTHLY") rawPrice = baseWeekPrice * 4 * count;
  else if (form.duration === "DAILY") rawPrice = (baseWeekPrice / 7) * count;

  const roundedRaw = Math.round(rawPrice);
  const discountAmount = loyaltyEligible ? Math.round(roundedRaw * 0.03) : 0;
  const finalPrice = Math.max(0, roundedRaw - discountAmount);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();

    if (!session && !isGuestAllowed && mode !== "RENEWAL") {
      router.push("/login");
      return;
    }

    setLoading(true);
    setError("");

    if (mode === "NEW" && !referralChoice) {
      setError("Please let us know how you heard about HOJ Hostel.");
      setLoading(false);
      return;
    }

    if (!idFile && !hasIdOnFile) {
      setError("Please upload a valid identification document (front only).");
      setLoading(false);
      return;
    }

    if (!hasEmergencyOnFile && (!form.emergencyContact.trim() || !form.emergencyRel.trim())) {
      setError("Please provide an emergency contact and relationship.");
      setLoading(false);
      return;
    }

    try {
      let idDocumentUrl = "";

      if (idFile) {
        const formData = new FormData();
        formData.append("file", idFile);

        const uploadRes = await fetch("/api/upload", {
          method: "POST",
          body: formData,
        });

        if (!uploadRes.ok) {
          const uploadData = await uploadRes.json();
          setError(uploadData.error || "Failed to upload ID document");
          setLoading(false);
          return;
        }

        const uploadData = await uploadRes.json();
        idDocumentUrl = uploadData.url;
      }

      const combinedReferral =
        referralChoice === "Other" || referralChoice === "Referral"
          ? referralOther.trim()
            ? `${referralChoice}: ${referralOther.trim()}`
            : referralChoice
          : referralChoice;

      const res = await fetch("/api/bookings", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          ...form,
          bookingType: mode,
          existingResidentId: lookupData?.residentId || undefined,
          roomId: lookupData?.currentStay?.roomId || undefined,
          referralSource: mode === "NEW" ? combinedReferral : "Returning Resident (QR/Extend)",
          idDocumentUrl: idDocumentUrl || undefined,
          reuseStoredId: !idFile && hasIdOnFile,
          durationCount: Number(form.durationCount),
        }),
      });

      const data = await res.json();

      if (!res.ok) {
        setError(data.error || "Booking submission failed");
        setLoading(false);
        return;
      }

      setSuccess({
        id: data.id,
        bookingType: mode,
        discountApplied: data.discountApplied || discountAmount,
        totalPrice: data.totalPrice || finalPrice,
      });
    } catch {
      setError("An unexpected error occurred");
    }
    setLoading(false);
  };

  const todayStr = new Date().toISOString().split("T")[0];

  if (success) {
    return (
      <div className="mx-auto w-[min(1200px,100%-2rem)] py-14">
        <div className="bg-white border border-[#ddd3c6] rounded-2xl p-10 max-w-lg mx-auto text-center shadow-sm">
          <div className="w-16 h-16 mx-auto rounded-full bg-green-100 border border-green-300 flex items-center justify-center text-green-700 mb-5">
            <CheckCircle2 size={36} />
          </div>
          <h1 className="font-display text-3xl text-[#14352b] mb-3">
            {success.bookingType === "RENEWAL" ? "Renewal Submitted!" : "Booking Submitted!"}
          </h1>
          <div className="inline-block bg-[#f7f1ea] border border-[#ddd3c6] rounded-xl px-4 py-2 mb-4">
            <span className="text-[#4a5750] text-sm">Reference: </span>
            <strong className="text-[#14352b] font-mono tracking-wider font-bold">
              {success.id.substring(success.id.length - 8).toUpperCase()}
            </strong>
          </div>
          {success.discountApplied > 0 && (
            <div className="mb-4 px-4 py-2.5 rounded-xl bg-green-100 border border-green-300 text-green-900 text-sm font-semibold">
              🎉 3% Loyalty Discount Applied (-₦{success.discountApplied.toLocaleString()}) · Total:
              ₦{success.totalPrice.toLocaleString()}
            </div>
          )}
          <p className="text-[#1b2420] mb-4 leading-relaxed">
            Your request has been received. Our team will confirm shortly via WhatsApp and email.
          </p>
          <p className="text-sm text-[#4a5750] mb-8">
            House rules and payment details are delivered automatically once your request is
            approved.
          </p>
          <div className="flex flex-wrap gap-3 justify-center">
            {session ? (
              <Link
                href="/dashboard"
                className="px-6 py-3 rounded-full bg-[#14352b] hover:bg-[#0e2820] text-white font-semibold text-sm transition-colors"
              >
                View Dashboard
              </Link>
            ) : (
              <button
                type="button"
                onClick={() => setSuccess(null)}
                className="px-6 py-3 rounded-full bg-[#14352b] hover:bg-[#0e2820] text-white font-semibold text-sm transition-colors"
              >
                Book / Renew Another
              </button>
            )}
            <Link
              href={`https://wa.me/${whatsapp.replace(/\D/g, "")}`}
              target="_blank"
              className="px-6 py-3 rounded-full bg-[#c9a15a] hover:bg-[#d6b06c] text-[#0e2820] font-bold text-sm transition-colors"
            >
              Chat on WhatsApp
            </Link>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="mx-auto w-[min(1200px,100%-2rem)] py-12">
      {/* QR / Fast-Action Mode Switcher */}
      <div className="mb-8">
        {isQrEntry && (
          <div className="inline-flex items-center gap-2 px-3.5 py-1.5 rounded-full bg-[#14352b] text-[#c9a15a] text-xs font-bold mb-3">
            <QrCode size={14} /> Express QR Check-In &amp; Renewal (3 Clicks)
          </div>
        )}
        <h1 className="font-display text-4xl text-[#14352b] tracking-tight mb-2">
          {mode === "RENEWAL" ? "Extend / Renew Your Stay" : "Book Your Space"}
        </h1>
        <p className="text-[#4a5750] mb-6">
          {mode === "RENEWAL"
            ? "Returning resident? Look up your phone or email to renew in seconds — no ID re-upload needed."
            : "Submit a new booking request or switch to Extend Stay if you are already a resident."}
        </p>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 max-w-2xl">
          <button
            type="button"
            onClick={() => {
              setMode("NEW");
              setError("");
            }}
            className={`text-left p-4 rounded-2xl border transition-all flex items-center justify-between ${
              mode === "NEW"
                ? "bg-[#14352b] text-white border-[#14352b] shadow-md"
                : "bg-white text-[#1b2420] border-[#ddd3c6] hover:border-[#14352b]"
            }`}
          >
            <div>
              <span
                className={`block font-bold text-base ${
                  mode === "NEW" ? "text-white" : "text-[#14352b]"
                }`}
              >
                1. New Booking
              </span>
              <span
                className={`text-xs ${mode === "NEW" ? "text-[#e9e2d6]" : "text-[#4a5750]"}`}
              >
                Reserve a bed space or room
              </span>
            </div>
            <ArrowRight
              size={18}
              className={mode === "NEW" ? "text-[#c9a15a]" : "text-[#4a5750]"}
            />
          </button>

          <button
            type="button"
            onClick={() => {
              setMode("RENEWAL");
              setError("");
            }}
            className={`text-left p-4 rounded-2xl border transition-all flex items-center justify-between ${
              mode === "RENEWAL"
                ? "bg-[#14352b] text-white border-[#14352b] shadow-md"
                : "bg-white text-[#1b2420] border-[#ddd3c6] hover:border-[#14352b]"
            }`}
          >
            <div>
              <span
                className={`font-bold text-base flex items-center gap-2 ${
                  mode === "RENEWAL" ? "text-white" : "text-[#14352b]"
                }`}
              >
                2. Extend / Renew Stay
                <span className="text-[10px] px-2 py-0.5 rounded-full bg-[#c9a15a] text-[#0e2820] font-bold">
                  Fast
                </span>
              </span>
              <span
                className={`text-xs ${mode === "RENEWAL" ? "text-[#e9e2d6]" : "text-[#4a5750]"}`}
              >
                Auto-fill details &amp; skip ID upload
              </span>
            </div>
            <RefreshCw
              size={18}
              className={mode === "RENEWAL" ? "text-[#c9a15a]" : "text-[#4a5750]"}
            />
          </button>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
        <div className="lg:col-span-2 space-y-6">
          {/* Returning Resident Lookup Bar */}
          <div className="bg-white border border-[#ddd3c6] rounded-2xl p-6 shadow-sm">
            <div className="flex items-center gap-2 text-sm font-bold text-[#14352b] mb-3">
              <UserCheck size={18} className="text-[#a8803c]" />
              {mode === "RENEWAL"
                ? "Step 1: Find Your Existing Stay"
                : "Booked with us before? Auto-fill your details"}
            </div>
            <div className="flex flex-col sm:flex-row gap-3">
              <input
                type="text"
                value={lookupQuery}
                onChange={(e) => setLookupQuery(e.target.value)}
                onKeyDown={(e) => {
                  if (e.key === "Enter") {
                    e.preventDefault();
                    performLookup();
                  }
                }}
                placeholder="Enter Phone Number (e.g. 08012345678), Email, or Booking Ref"
                className="flex-1 bg-[#f7f1ea] border border-[#ddd3c6] rounded-xl px-4 py-3 text-sm text-[#1b2420] font-medium placeholder:text-[#5d6a63]/75 focus:outline-none focus:border-[#14352b]"
              />
              <button
                type="button"
                onClick={() => performLookup()}
                disabled={lookingUp || !lookupQuery.trim()}
                className="px-6 py-3 rounded-xl bg-[#14352b] hover:bg-[#0e2820] text-white font-semibold text-sm flex items-center justify-center gap-2 disabled:opacity-50 transition-colors"
              >
                <Search size={16} /> {lookingUp ? "Searching..." : "Auto-Fill"}
              </button>
            </div>

            {lookupError && (
              <p className="text-xs text-red-700 font-medium mt-2.5">{lookupError}</p>
            )}

            {lookupData?.found && (
              <div className="mt-4 p-4 rounded-xl bg-emerald-50 border border-emerald-300 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                <div>
                  <p className="text-sm font-bold text-emerald-900 flex items-center gap-1.5">
                    <ShieldCheck size={16} className="text-emerald-700" /> Welcome back,{" "}
                    {lookupData.name}!
                  </p>
                  <p className="text-xs text-emerald-800 mt-1 font-medium">
                    {lookupData.currentStay
                      ? `${lookupData.currentStay.houseName} — ${
                          lookupData.currentStay.listingTitle
                        }${
                          lookupData.currentStay.roomNumber
                            ? ` (${lookupData.currentStay.roomNumber})`
                            : ""
                        }`
                      : "Previous booking details loaded."}
                    {lookupData.currentStay?.dueDate &&
                      ` · Current Due: ${new Date(
                        lookupData.currentStay.dueDate
                      ).toDateString()}`}
                  </p>
                </div>

                <div className="flex flex-wrap items-center gap-2">
                  {hasIdOnFile && (
                    <span className="text-[11px] px-2.5 py-1 rounded-full bg-white border border-emerald-300 text-emerald-900 font-bold">
                      ID on File ✓
                    </span>
                  )}
                  <span
                    className={`text-[11px] px-2.5 py-1 rounded-full font-bold flex items-center gap-1 ${
                      loyaltyEligible
                        ? "bg-[#c9a15a] text-[#0e2820]"
                        : "bg-[#14352b] text-white"
                    }`}
                  >
                    <Award size={12} />
                    {loyaltyEligible
                      ? "Loyalty VIP: 3% Off!"
                      : `${renewalCount}/5 Renewals to 3% Off`}
                  </span>
                </div>
              </div>
            )}
          </div>

          {!session && !isGuestAllowed && mode !== "RENEWAL" && (
            <div className="bg-amber-50 border border-amber-300 p-4 rounded-xl flex items-center justify-between">
              <span className="text-amber-900 text-sm font-medium">
                Please sign in or create an account to submit a booking.
              </span>
              <Link
                href="/login"
                className="px-5 py-2 rounded-full bg-[#14352b] text-white font-semibold text-sm"
              >
                Sign In
              </Link>
            </div>
          )}

          {error && (
            <div className="bg-red-50 border border-red-300 text-red-800 font-medium p-4 rounded-xl text-sm">
              {error}
            </div>
          )}

          <form
            onSubmit={handleSubmit}
            className="bg-white border border-[#ddd3c6] rounded-2xl p-6 md:p-8 space-y-6 shadow-sm"
          >
            <h2 className="font-display text-2xl text-[#14352b] mb-1">Resident Information</h2>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
              <div>
                <label className="block text-xs font-bold uppercase tracking-wider text-[#14352b] mb-2">
                  Full Name *
                </label>
                <input
                  type="text"
                  name="residentName"
                  value={form.residentName}
                  onChange={handleChange}
                  required
                  className="w-full bg-[#f7f1ea] border border-[#ddd3c6] rounded-xl px-4 py-3 text-[#1b2420] font-medium focus:outline-none focus:border-[#14352b]"
                />
              </div>
              <div>
                <label className="block text-xs font-bold uppercase tracking-wider text-[#14352b] mb-2">
                  Phone Number (WhatsApp) *
                </label>
                <input
                  type="tel"
                  name="residentPhone"
                  value={form.residentPhone}
                  onChange={handleChange}
                  required
                  className="w-full bg-[#f7f1ea] border border-[#ddd3c6] rounded-xl px-4 py-3 text-[#1b2420] font-medium focus:outline-none focus:border-[#14352b]"
                />
              </div>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
              <div>
                <label className="block text-xs font-bold uppercase tracking-wider text-[#14352b] mb-2">
                  Email Address *
                </label>
                <input
                  type="email"
                  name="residentEmail"
                  value={form.residentEmail}
                  onChange={handleChange}
                  required
                  placeholder="your@email.com"
                  className="w-full bg-[#f7f1ea] border border-[#ddd3c6] rounded-xl px-4 py-3 text-[#1b2420] font-medium focus:outline-none focus:border-[#14352b]"
                />
              </div>
              <div>
                <label className="block text-xs font-bold uppercase tracking-wider text-[#14352b] mb-2">
                  Address {lookupData?.hasAddressOnFile ? "(Saved on File)" : ""}
                </label>
                <input
                  type="text"
                  name="residentAddress"
                  value={form.residentAddress}
                  onChange={handleChange}
                  placeholder={
                    lookupData?.hasAddressOnFile
                      ? "Saved on file (leave blank or enter new address)"
                      : "Residential address"
                  }
                  className="w-full bg-[#f7f1ea] border border-[#ddd3c6] rounded-xl px-4 py-3 text-[#1b2420] font-medium focus:outline-none focus:border-[#14352b]"
                />
              </div>
            </div>

            {/* Emergency Contact — Skipped/Optional when returning resident already has it captured */}
            {hasEmergencyOnFile ? (
              <div className="p-4 rounded-xl bg-emerald-50 border border-emerald-300 flex flex-wrap items-center justify-between gap-2 text-xs text-emerald-900 font-medium">
                <span>
                  <strong className="text-emerald-800">Emergency Contact on File ✓</strong>{" "}
                  {lookupData?.emergencyContactMasked ||
                    (form.emergencyContact ? `${form.emergencyContact} (${form.emergencyRel})` : "")}
                </span>
                <span className="text-emerald-700 font-semibold">
                  Automatically linked for returning residents
                </span>
              </div>
            ) : (
              <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
                <div>
                  <label className="block text-xs font-bold uppercase tracking-wider text-[#14352b] mb-2">
                    Emergency Contact *
                  </label>
                  <input
                    type="tel"
                    name="emergencyContact"
                    value={form.emergencyContact}
                    onChange={handleChange}
                    required={!hasEmergencyOnFile}
                    className="w-full bg-[#f7f1ea] border border-[#ddd3c6] rounded-xl px-4 py-3 text-[#1b2420] font-medium focus:outline-none focus:border-[#14352b]"
                  />
                </div>
                <div>
                  <label className="block text-xs font-bold uppercase tracking-wider text-[#14352b] mb-2">
                    Relationship *
                  </label>
                  <input
                    type="text"
                    name="emergencyRel"
                    value={form.emergencyRel}
                    onChange={handleChange}
                    required={!hasEmergencyOnFile}
                    placeholder="e.g. Parent, Sibling, Guardian"
                    className="w-full bg-[#f7f1ea] border border-[#ddd3c6] rounded-xl px-4 py-3 text-[#1b2420] font-medium focus:outline-none focus:border-[#14352b]"
                  />
                </div>
              </div>
            )}

            <hr className="border-[#ddd3c6]" />
            <h2 className="font-display text-2xl text-[#14352b] mb-1">
              {mode === "RENEWAL" ? "Renewal Details" : "Booking Details"}
            </h2>

            <div>
              <label className="block text-xs font-bold uppercase tracking-wider text-[#14352b] mb-2">
                Accommodation Type *
              </label>
              <select
                name="listingId"
                value={form.listingId}
                onChange={handleChange}
                required
                className="w-full bg-[#f7f1ea] border border-[#ddd3c6] rounded-xl px-4 py-3 text-[#1b2420] font-medium focus:outline-none focus:border-[#14352b]"
              >
                <option value="">Select accommodation</option>
                {accommodations.map((a) => (
                  <option key={a.id} value={a.id}>
                    {a.label}
                  </option>
                ))}
              </select>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-3 gap-5">
              <div>
                <label className="block text-xs font-bold uppercase tracking-wider text-[#14352b] mb-2">
                  Stay Duration *
                </label>
                <select
                  name="duration"
                  value={form.duration}
                  onChange={handleChange}
                  className="w-full bg-[#f7f1ea] border border-[#ddd3c6] rounded-xl px-4 py-3 text-[#1b2420] font-medium focus:outline-none focus:border-[#14352b]"
                >
                  <option value="DAILY">Daily</option>
                  <option value="WEEKLY">Weekly</option>
                  <option value="MONTHLY">Monthly</option>
                </select>
              </div>
              <div>
                <label className="block text-xs font-bold uppercase tracking-wider text-[#14352b] mb-2">
                  Number of{" "}
                  {form.duration === "DAILY"
                    ? "Days"
                    : form.duration === "WEEKLY"
                    ? "Weeks"
                    : "Months"}{" "}
                  *
                </label>
                <input
                  type="number"
                  name="durationCount"
                  value={form.durationCount}
                  onChange={handleChange}
                  min="1"
                  required
                  className="w-full bg-[#f7f1ea] border border-[#ddd3c6] rounded-xl px-4 py-3 text-[#1b2420] font-medium focus:outline-none focus:border-[#14352b]"
                />
              </div>
              <div>
                <label className="block text-xs font-bold uppercase tracking-wider text-[#14352b] mb-2">
                  {mode === "RENEWAL" ? "Extension Start Date *" : "Preferred Check-in Date *"}
                </label>
                <input
                  type="date"
                  name="checkInDate"
                  min={mode === "RENEWAL" ? undefined : todayStr}
                  value={form.checkInDate}
                  onChange={handleChange}
                  required
                  className="w-full bg-[#f7f1ea] border border-[#ddd3c6] rounded-xl px-4 py-3 text-[#1b2420] font-medium focus:outline-none focus:border-[#14352b]"
                />
              </div>
            </div>

            {mode === "NEW" && (
              <div>
                <label className="block text-xs font-bold uppercase tracking-wider text-[#14352b] mb-2">
                  How did you hear about us? *
                </label>
                <select
                  value={referralChoice}
                  onChange={(e) => setReferralChoice(e.target.value)}
                  required
                  className="w-full bg-[#f7f1ea] border border-[#ddd3c6] rounded-xl px-4 py-3 text-[#1b2420] font-medium focus:outline-none focus:border-[#14352b]"
                >
                  <option value="">Select an option</option>
                  {REFERRAL_OPTIONS.map((opt) => (
                    <option key={opt} value={opt}>
                      {opt}
                    </option>
                  ))}
                </select>
                {(referralChoice === "Other" || referralChoice === "Referral") && (
                  <input
                    type="text"
                    value={referralOther}
                    onChange={(e) => setReferralOther(e.target.value)}
                    placeholder={
                      referralChoice === "Referral"
                        ? "Who referred you? (Optional)"
                        : "Please specify (Optional)"
                    }
                    className="mt-3 w-full bg-[#f7f1ea] border border-[#ddd3c6] rounded-xl px-4 py-3 text-sm text-[#1b2420] font-medium focus:outline-none focus:border-[#14352b]"
                  />
                )}
              </div>
            )}

            <div>
              <label className="block text-xs font-bold uppercase tracking-wider text-[#14352b] mb-2">
                Additional Notes
              </label>
              <textarea
                name="notes"
                value={form.notes}
                onChange={handleChange}
                rows={2}
                placeholder="Any special requests or questions..."
                className="w-full bg-[#f7f1ea] border border-[#ddd3c6] rounded-xl px-4 py-3 text-[#1b2420] font-medium focus:outline-none focus:border-[#14352b] resize-none"
              />
            </div>

            {/* Identification — Optional when returning resident already has verified ID on file */}
            <hr className="border-[#ddd3c6]" />
            <h2 className="font-display text-2xl text-[#14352b] mb-1">Identification</h2>
            {hasIdOnFile ? (
              <div className="bg-emerald-50 border border-emerald-300 rounded-xl p-5 space-y-2.5">
                <div className="flex items-center gap-2 text-emerald-900 font-bold text-sm">
                  <ShieldCheck size={18} className="text-emerald-700" /> Valid ID Already Verified
                  on File
                </div>
                <p className="text-xs text-emerald-800 leading-relaxed">
                  Since you have booked with HOJ Hostel before, you don&apos;t need to re-upload
                  your ID card. (Optional: select a new file below only if you want to update it.)
                </p>
                <input
                  type="file"
                  accept="image/*"
                  onChange={(e) => setIdFile(e.target.files?.[0] || null)}
                  className="block w-full text-xs text-[#1b2420] file:mr-4 file:py-1.5 file:px-3.5 file:rounded-full file:border file:border-[#14352b] file:text-xs file:font-semibold file:bg-white file:text-[#14352b] hover:file:bg-[#14352b] hover:file:text-white"
                />
              </div>
            ) : (
              <div className="bg-[#f7f1ea] border border-[#ddd3c6] rounded-xl p-5">
                <label className="block text-sm font-bold mb-1.5 text-[#14352b]">
                  Government Issued ID (Front Only) *
                </label>
                <p className="text-xs text-[#4a5750] mb-4">
                  Please upload a clear picture of your National ID, Driver&apos;s License, or
                  International Passport.
                </p>
                <input
                  type="file"
                  accept="image/*"
                  onChange={(e) => setIdFile(e.target.files?.[0] || null)}
                  required={!hasIdOnFile}
                  className="block w-full text-sm text-[#1b2420] file:mr-4 file:py-2 file:px-4 file:rounded-full file:border-0 file:text-sm file:font-semibold file:bg-[#14352b] file:text-white hover:file:bg-[#0e2820] transition-colors"
                />
              </div>
            )}

            {/* Live Price Display with Loyalty Discount */}
            {(selectedL || baseWeekPrice > 0) && (
              <div className="bg-[#14352b] text-white rounded-2xl p-5">
                <div className="flex justify-between items-center gap-4">
                  <div>
                    <p className="text-sm text-[#c9a15a] font-bold">
                      {loyaltyEligible
                        ? "Total (Includes 3% Loyalty Discount)"
                        : "Estimated Total Amount"}
                    </p>
                    <p className="text-xs text-[#e9e2d6] mt-0.5">
                      {form.durationCount} {form.duration.toLowerCase()} stay
                      {discountAmount > 0 && ` · Base ₦${roundedRaw.toLocaleString()}`}
                    </p>
                  </div>
                  <div className="text-right">
                    {discountAmount > 0 && (
                      <span className="block text-xs text-[#c9a15a] font-bold">
                        -₦{discountAmount.toLocaleString()} (3% VIP)
                      </span>
                    )}
                    <div className="text-2xl font-display font-semibold text-white">
                      ₦{finalPrice.toLocaleString()}
                    </div>
                  </div>
                </div>
              </div>
            )}

            <button
              type="submit"
              disabled={loading || (!session && !isGuestAllowed && mode !== "RENEWAL")}
              className="w-full bg-[#14352b] hover:bg-[#0e2820] text-white font-semibold py-4 rounded-full shadow-md transition-colors disabled:opacity-50 text-base flex items-center justify-center gap-2"
            >
              {loading ? (
                "Submitting..."
              ) : mode === "RENEWAL" ? (
                <>
                  <Sparkles size={18} className="text-[#c9a15a]" /> Submit Stay Renewal
                </>
              ) : (
                "Submit Booking Request"
              )}
            </button>

            <p className="text-xs text-[#4a5750] text-center mt-2">
              House rules &amp; payment details will be sent once your request is approved.
            </p>
          </form>
        </div>

        {/* Sidebar */}
        <div className="space-y-6">
          <div className="bg-[#14352b] text-white rounded-2xl p-6 shadow-sm">
            <h3 className="font-display text-lg mb-2 flex items-center gap-2 text-[#c9a15a]">
              <Award size={18} /> Loyalty Rewards
            </h3>
            <p className="text-sm text-[#e9e2d6] leading-relaxed">
              Residents who extend their stay <strong className="text-white">5 times</strong> unlock
              an automatic <strong className="text-[#c9a15a]">3% discount</strong> on subsequent
              renewals!
            </p>
          </div>

          <div className="bg-white border border-[#ddd3c6] rounded-2xl p-6 shadow-sm">
            <h3 className="font-display text-lg text-[#14352b] mb-2">Quick Contact</h3>
            <p className="text-sm text-[#4a5750] mb-4">
              Prefer to chat? Reach our front desk on WhatsApp for immediate assistance.
            </p>
            <Link
              href={`https://wa.me/${whatsapp.replace(/\D/g, "")}`}
              target="_blank"
              className="block text-center w-full py-3 rounded-full bg-[#14352b] hover:bg-[#0e2820] text-white font-semibold text-sm transition-colors"
            >
              Chat on WhatsApp
            </Link>
          </div>

          <div className="bg-white border border-[#ddd3c6] rounded-2xl p-6 shadow-sm">
            <h3 className="font-display text-lg text-[#14352b] mb-4">What Happens Next?</h3>
            <ol className="space-y-4 text-sm text-[#1b2420]">
              <li className="flex gap-3">
                <span className="w-6 h-6 rounded-full bg-[#14352b] text-white flex-shrink-0 flex items-center justify-center text-xs font-bold">
                  1
                </span>
                <span>Submit your new booking or 3-click renewal request</span>
              </li>
              <li className="flex gap-3">
                <span className="w-6 h-6 rounded-full bg-[#14352b] text-white flex-shrink-0 flex items-center justify-center text-xs font-bold">
                  2
                </span>
                <span>Our team confirms your space and updates your due date</span>
              </li>
              <li className="flex gap-3">
                <span className="w-6 h-6 rounded-full bg-[#14352b] text-white flex-shrink-0 flex items-center justify-center text-xs font-bold">
                  3
                </span>
                <span>
                  Receive instant WhatsApp &amp; email confirmation with house rules
                </span>
              </li>
            </ol>
          </div>
        </div>
      </div>
    </div>
  );
}
