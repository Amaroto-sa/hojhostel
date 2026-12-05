"use client";

import { useState, useEffect } from "react";
import { Save, AlertTriangle, CheckCircle2, Sparkles } from "lucide-react";

const DEFAULT_HOUSE_RULES = `1. Maintain cleanliness in shared spaces, kitchens, and restrooms at all times.
2. Quiet hours are observed from 10:00 PM to 6:00 AM daily.
3. No smoking, illegal substances, or unauthorized overnight visitors inside the hostel premises.
4. Keep your room/bed space secure and conserve electricity by turning off appliances when not in use.
5. Rent renewals must be completed on or before your due date to avoid late penalties.`;

const emailSettings = [
  { key: "notification_email", label: "Admin Notification Target Email", type: "text" },
  { key: "contact_email", label: "Public Contact Email", type: "text" },
  {
    key: "email_booking_received",
    label: "Template: Booking Received (Initial Confirmation)",
    type: "textarea",
  },
  {
    key: "email_booking_approved",
    label: "Template: Booking Approved / Instructions",
    type: "textarea",
  },
  { key: "email_booking_rejected", label: "Template: Booking Rejected", type: "textarea" },
  {
    key: "house_rules",
    label: "Template: House Rules (Attached to approvals)",
    type: "textarea",
  },
];

export default function AdminEmailsPage() {
  const [settings, setSettings] = useState<Record<string, string>>({});
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [saved, setSaved] = useState(false);

  useEffect(() => {
    fetch("/api/settings")
      .then((r) => r.json())
      .then((data) => {
        setSettings(data);
        setLoading(false);
      });
  }, []);

  async function handleSave() {
    setSaving(true);
    setSaved(false);

    const settingsArray = Object.entries(settings)
      .filter(([key]) => !key.startsWith("_"))
      .map(([key, value]) => ({ key, value }));

    await fetch("/api/settings", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ bulk: true, settings: settingsArray }),
    });

    setSaving(false);
    setSaved(true);
    setTimeout(() => setSaved(false), 3000);
  }

  if (loading) {
    return (
      <div>
        <h1 className="font-display text-3xl text-[#111111] mb-8">Mailing &amp; Emails</h1>
        <div className="glass p-10 text-center text-[#57534e]">Loading templates...</div>
      </div>
    );
  }

  const smtpConfigured = settings._smtpConfigured === "true";

  return (
    <div>
      <div className="flex flex-col md:flex-row justify-between items-start md:items-center mb-8 gap-4">
        <div>
          <span className="inline-block text-xs font-bold uppercase tracking-widest text-[#E04600] mb-1">
            Automated Templates
          </span>
          <h1 className="font-display text-3xl text-[#111111]">Mailing &amp; Emails</h1>
          <p className="text-[#57534e] text-sm mt-1">
            Manage email targets, automated message templates, and house rules.
          </p>
        </div>
        <button
          type="button"
          onClick={handleSave}
          disabled={saving}
          className="flex items-center gap-2 px-6 py-2.5 rounded-full bg-[#111111] hover:bg-[#000000] text-white font-semibold text-sm disabled:opacity-50 shrink-0 transition-colors"
        >
          <Save size={16} /> {saving ? "Saving..." : "Save Templates"}
        </button>
      </div>

      {!smtpConfigured ? (
        <div className="bg-amber-50 border border-amber-300 text-amber-900 p-4 rounded-xl mb-6 flex items-start gap-3">
          <AlertTriangle size={20} className="text-amber-700 shrink-0 mt-0.5" />
          <div className="text-sm">
            <p className="font-bold text-amber-900">
              SMTP Email Credentials Are Not Configured in This Environment
            </p>
            <p className="text-xs text-amber-800 mt-1">
              Ensure <code>SMTP_HOST</code>, <code>SMTP_USER</code>, and{" "}
              <code>SMTP_PASSWORD</code> are set in your Vercel environment variables so welcome
              messages and house rules deliver automatically.
            </p>
          </div>
        </div>
      ) : (
        <div className="bg-emerald-50 border border-emerald-300 text-emerald-900 font-medium p-4 rounded-xl mb-6 flex items-center gap-3 text-sm">
          <CheckCircle2 size={18} className="text-emerald-700 shrink-0" />
          <span>
            SMTP server is configured and ready to deliver welcome &amp; house rules emails.
          </span>
        </div>
      )}

      {saved && (
        <div className="bg-emerald-50 border border-emerald-300 text-emerald-900 p-4 rounded-xl mb-6 text-sm text-center font-bold">
          Email templates and targets saved successfully!
        </div>
      )}

      <div className="glass p-6 md:p-8 space-y-8">
        {emailSettings.map((s) => (
          <div
            key={s.key}
            className="pb-6 border-b border-[#ddd3c6] last:border-0 last:pb-0"
          >
            <div className="flex items-center justify-between gap-3 mb-2">
              <label className="block text-sm font-bold text-[#111111]">{s.label}</label>
              {s.key === "house_rules" && !settings[s.key] && (
                <button
                  type="button"
                  onClick={() => setSettings({ ...settings, house_rules: DEFAULT_HOUSE_RULES })}
                  className="text-xs px-3.5 py-1.5 rounded-full bg-[#111111] text-white hover:bg-[#000000] transition flex items-center gap-1 font-semibold"
                >
                  <Sparkles size={12} className="text-[#FF5A00]" /> Insert Default House Rules
                </button>
              )}
            </div>
            {s.type === "textarea" ? (
              <textarea
                value={settings[s.key] || ""}
                onChange={(e) => setSettings({ ...settings, [s.key]: e.target.value })}
                rows={6}
                placeholder="Enter custom HTML or plain text message..."
                className="w-full bg-[#f7f1ea] border border-[#ddd3c6] rounded-xl px-4 py-3 text-[#1c1917] font-medium focus:outline-none focus:border-[#111111] transition-colors resize-y leading-relaxed"
              />
            ) : (
              <input
                type="text"
                value={settings[s.key] || ""}
                onChange={(e) => setSettings({ ...settings, [s.key]: e.target.value })}
                placeholder="your@email.com"
                className="w-full bg-[#f7f1ea] border border-[#ddd3c6] rounded-xl px-4 py-3 text-[#1c1917] font-medium focus:outline-none focus:border-[#111111] transition-colors"
              />
            )}
            <p className="text-xs text-[#57534e] mt-2">
              {s.type === "textarea"
                ? "You can use basic line breaks. The system will auto-format it securely within the HOJ template wrapper."
                : "This address will receive automated updates."}
            </p>
          </div>
        ))}
      </div>
    </div>
  );
}
