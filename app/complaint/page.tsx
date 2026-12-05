"use client";

import { useState, useEffect } from "react";
import { Send, AlertTriangle, ShieldCheck } from "lucide-react";

export default function ComplaintPublicPage() {
  const [houses, setHouses] = useState<any[]>([]);
  const [submitting, setSubmitting] = useState(false);
  const [submitted, setSubmitted] = useState(false);
  const [formData, setFormData] = useState({
    guestName: "",
    guestPhone: "",
    guestEmail: "",
    houseId: "",
    category: "MAINTENANCE",
    priority: "MEDIUM",
    subject: "",
    description: "",
  });

  useEffect(() => {
    fetch("/api/houses")
      .then((r) => r.json())
      .then((data) => {
        if (Array.isArray(data)) setHouses(data);
      })
      .catch(() => {});
  }, []);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setSubmitting(true);
    try {
      const res = await fetch("/api/complaints", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(formData),
      });
      if (res.ok) setSubmitted(true);
    } catch {
      alert("Something went wrong. Please try again.");
    } finally {
      setSubmitting(false);
    }
  };

  if (submitted) {
    return (
      <div className="min-h-[70vh] flex items-center justify-center px-4 py-12">
        <div className="bg-white border border-[#ddd3c6] rounded-2xl p-10 text-center max-w-md shadow-sm">
          <div className="w-16 h-16 bg-[#FFEBC2] text-[#E04600] rounded-full flex items-center justify-center mx-auto mb-5 border border-[#FFD166]">
            <ShieldCheck size={34} />
          </div>
          <h1 className="font-display text-3xl text-[#111111] mb-2">Report Received</h1>
          <p className="text-[#57534e] text-sm leading-relaxed mb-8">
            Your issue has been logged and our management team has been alerted. If you provided an
            email address, an automated confirmation receipt has been sent to your inbox.
          </p>
          <button
            type="button"
            onClick={() => (window.location.href = "/")}
            className="px-8 py-3 rounded-full bg-[#111111] hover:bg-[#000000] text-white font-semibold text-sm transition-colors"
          >
            Back to Home
          </button>
        </div>
      </div>
    );
  }

  return (
    <div className="max-w-2xl mx-auto py-12 px-4">
      <div className="mb-8 text-center">
        <span className="inline-block text-xs font-bold uppercase tracking-widest text-[#E04600] mb-2">
          Resident Support
        </span>
        <h1 className="font-display text-4xl text-[#111111] mb-2">Report an Issue</h1>
        <p className="text-[#57534e]">
          Help us serve you better by reporting maintenance issues or facility concerns.
        </p>
      </div>

      <div className="bg-white border border-[#ddd3c6] rounded-2xl p-8 shadow-sm">
        <form onSubmit={handleSubmit} className="space-y-5">
          <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
            <div>
              <label className="block text-xs font-bold uppercase tracking-wider text-[#111111] mb-2">
                Your Full Name *
              </label>
              <input
                required
                value={formData.guestName}
                onChange={(e) => setFormData({ ...formData, guestName: e.target.value })}
                className="w-full bg-[#f7f1ea] border border-[#ddd3c6] rounded-xl px-4 py-3 text-[#1c1917] font-medium focus:outline-none focus:border-[#111111]"
                placeholder="Ex: John Doe"
              />
            </div>
            <div>
              <label className="block text-xs font-bold uppercase tracking-wider text-[#111111] mb-2">
                Phone Number *
              </label>
              <input
                required
                value={formData.guestPhone}
                onChange={(e) => setFormData({ ...formData, guestPhone: e.target.value })}
                className="w-full bg-[#f7f1ea] border border-[#ddd3c6] rounded-xl px-4 py-3 text-[#1c1917] font-medium focus:outline-none focus:border-[#111111]"
                placeholder="Ex: 08012345678"
              />
            </div>
          </div>

          <div>
            <label className="block text-xs font-bold uppercase tracking-wider text-[#111111] mb-2">
              Email Address (For Automated Status Confirmation)
            </label>
            <input
              type="email"
              value={formData.guestEmail}
              onChange={(e) => setFormData({ ...formData, guestEmail: e.target.value })}
              className="w-full bg-[#f7f1ea] border border-[#ddd3c6] rounded-xl px-4 py-3 text-[#1c1917] font-medium focus:outline-none focus:border-[#111111]"
              placeholder="your@email.com (optional)"
            />
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
            <div>
              <label className="block text-xs font-bold uppercase tracking-wider text-[#111111] mb-2">
                Your Location (House) *
              </label>
              <select
                required
                value={formData.houseId}
                onChange={(e) => setFormData({ ...formData, houseId: e.target.value })}
                className="w-full bg-[#f7f1ea] border border-[#ddd3c6] rounded-xl px-4 py-3 text-[#1c1917] font-medium focus:outline-none focus:border-[#111111]"
              >
                <option value="">Select House</option>
                {houses.map((h) => (
                  <option key={h.id} value={h.id}>
                    {h.name}
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label className="block text-xs font-bold uppercase tracking-wider text-[#111111] mb-2">
                Category *
              </label>
              <select
                value={formData.category}
                onChange={(e) => setFormData({ ...formData, category: e.target.value })}
                className="w-full bg-[#f7f1ea] border border-[#ddd3c6] rounded-xl px-4 py-3 text-[#1c1917] font-medium focus:outline-none focus:border-[#111111]"
              >
                <option value="MAINTENANCE">Maintenance</option>
                <option value="ELECTRICITY">Electricity / Power</option>
                <option value="WATER">Water Supply</option>
                <option value="SECURITY">Security</option>
                <option value="NOISE">Noise Disturbance</option>
                <option value="OTHER">Other</option>
              </select>
            </div>
          </div>

          <div>
            <label className="block text-xs font-bold uppercase tracking-wider text-[#111111] mb-2">
              Subject *
            </label>
            <input
              required
              value={formData.subject}
              onChange={(e) => setFormData({ ...formData, subject: e.target.value })}
              className="w-full bg-[#f7f1ea] border border-[#ddd3c6] rounded-xl px-4 py-3 text-[#1c1917] font-medium focus:outline-none focus:border-[#111111]"
              placeholder="Brief summary of the issue"
            />
          </div>

          <div>
            <label className="block text-xs font-bold uppercase tracking-wider text-[#111111] mb-2">
              Detailed Description *
            </label>
            <textarea
              required
              rows={5}
              value={formData.description}
              onChange={(e) => setFormData({ ...formData, description: e.target.value })}
              className="w-full bg-[#f7f1ea] border border-[#ddd3c6] rounded-xl px-4 py-3 text-[#1c1917] font-medium focus:outline-none focus:border-[#111111] resize-none"
              placeholder="Provide as much detail as possible..."
            />
          </div>

          <div className="flex items-center gap-2.5 p-4 rounded-xl bg-amber-50 border border-amber-300 text-amber-900 text-xs font-medium">
            <AlertTriangle size={16} className="shrink-0 text-amber-700" />
            <p>
              Urgent safety issues should also be reported via WhatsApp immediately for fastest
              response.
            </p>
          </div>

          <button
            type="submit"
            disabled={submitting}
            className="w-full py-4 rounded-full bg-[#111111] hover:bg-[#000000] text-white font-semibold text-base flex items-center justify-center gap-2 disabled:opacity-50 transition-colors shadow-sm"
          >
            {submitting ? (
              "Submitting Report..."
            ) : (
              <>
                <Send size={18} /> Send Report
              </>
            )}
          </button>
        </form>
      </div>
    </div>
  );
}
