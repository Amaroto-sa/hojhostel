"use client";

import { useState, useEffect } from "react";
import { Save, UploadCloud, Download } from "lucide-react";

const defaultSettings = [
  { key: "hostel_intro", label: "Hostel Introduction Text", type: "textarea" },
  { key: "enable_user_auth", label: "Show Login/Register System", type: "checkbox" },
  { key: "enable_guest_booking", label: "Allow Booking without Account", type: "checkbox" },
  { key: "whatsapp_number", label: "WhatsApp Number", type: "text" },
  { key: "contact_email", label: "Public Contact Email", type: "text" },
  {
    key: "notification_email",
    label: "App Activities & Reminder Email (Admin Only)",
    type: "text",
  },
  { key: "social_instagram", label: "Instagram Link", type: "text" },
  { key: "social_facebook", label: "Facebook Link", type: "text" },
  { key: "social_tiktok", label: "TikTok Link", type: "text" },
  { key: "footer_text", label: "Footer Text", type: "text" },
  { key: "house_rules", label: "House Rules / Welcome Message", type: "textarea" },
  { key: "email_booking_received", label: "Email: Booking Received Text", type: "textarea" },
  { key: "email_booking_approved", label: "Email: Booking Approved Text", type: "textarea" },
  { key: "email_booking_rejected", label: "Email: Booking Rejected Text", type: "textarea" },
  { key: "logo_url", label: "Logo URL (from Cloudinary)", type: "text" },
  { key: "hero_image_url", label: "Homepage Hero Image", type: "text" },
  { key: "pictorial_display_enabled", label: "Enable Pictorial Room Display", type: "checkbox" },
  {
    key: "bot_greeting_name",
    label: "System Bot: Recipient Name (e.g. Miss Azubuike)",
    type: "text",
  },
  {
    key: "system_bot_enabled",
    label: "Enable System Bot (Floating Assistant)",
    type: "checkbox",
  },
  {
    key: "security_alerts_enabled",
    label: "Security: Admin Login Alerts (Email & Telegram)",
    type: "checkbox",
  },
  { key: "tawkto_property_id", label: "Live Chat: Tawk.to Property ID", type: "text" },
  {
    key: "tawkto_widget_id",
    label: "Live Chat: Tawk.to Widget ID (usually '1default' or similar)",
    type: "text",
  },
  {
    key: "whatsapp_broadcast_template",
    label: "WhatsApp: Broadcast Meta Template Name (default: appointment_reminder)",
    type: "text",
  },
  {
    key: "whatsapp_rent_template",
    label: "WhatsApp: Rent Reminder Meta Template Name (default: hoj_rent_reminder)",
    type: "text",
  },
];

export default function AdminSettingsPage() {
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
        <h1 className="font-display text-3xl text-[#14352b] mb-8">Settings</h1>
        <div className="glass p-10 text-center text-[#4a5750]">Loading settings...</div>
      </div>
    );
  }

  return (
    <div>
      <div className="flex flex-wrap justify-between items-center gap-4 mb-8">
        <div>
          <span className="inline-block text-xs font-bold uppercase tracking-widest text-[#a8803c] mb-1">
            Global Configuration
          </span>
          <h1 className="font-display text-3xl text-[#14352b]">Site Settings</h1>
          <p className="text-[#4a5750] text-sm mt-1">
            Manage hostel content, contact info, and site configuration.
          </p>
        </div>
        <button
          type="button"
          onClick={handleSave}
          disabled={saving}
          className="flex items-center gap-2 px-6 py-2.5 rounded-full bg-[#14352b] hover:bg-[#0e2820] text-white font-semibold text-sm disabled:opacity-50 transition-colors"
        >
          <Save size={16} /> {saving ? "Saving..." : "Save All"}
        </button>
      </div>

      {saved && (
        <div className="bg-emerald-50 border border-emerald-300 text-emerald-900 p-3.5 rounded-xl mb-6 text-sm text-center font-bold">
          Settings saved successfully!
        </div>
      )}

      <div className="glass p-6 md:p-8 space-y-6">
        {defaultSettings.map((s) => (
          <div key={s.key}>
            <label className="block text-xs font-bold uppercase tracking-wider text-[#14352b] mb-2">
              {s.label}
            </label>
            {s.key === "logo_url" || s.key === "hero_image_url" ? (
              <div className="flex gap-4 items-center">
                {settings[s.key] ? (
                  <img
                    src={settings[s.key]}
                    alt="Upload preview"
                    className="w-[60px] h-[60px] object-cover rounded-xl border border-[#ddd3c6] bg-white p-1 shadow-sm"
                  />
                ) : (
                  <div className="w-[60px] h-[60px] rounded-xl border border-[#ddd3c6] bg-[#f7f1ea] flex items-center justify-center text-xs text-[#4a5750]">
                    None
                  </div>
                )}
                <label className="cursor-pointer px-5 py-2.5 rounded-full bg-[#f7f1ea] border border-[#ddd3c6] text-[#14352b] hover:bg-[#14352b] hover:text-white transition text-sm font-semibold flex items-center gap-2">
                  <UploadCloud size={16} /> Update Image
                  <input
                    type="file"
                    className="hidden"
                    accept="image/*"
                    onChange={async (e: React.ChangeEvent<HTMLInputElement>) => {
                      const file = e.target.files?.[0];
                      if (!file) return;

                      setSaving(true);
                      const formData = new FormData();
                      formData.append("file", file);

                      try {
                        const uploadRes = await fetch("/api/upload", {
                          method: "POST",
                          body: formData,
                        });
                        if (uploadRes.ok) {
                          const data = await uploadRes.json();
                          setSettings({ ...settings, [s.key]: data.url });
                        } else {
                          alert("Failed to upload to Cloudinary. Check credentials.");
                        }
                      } catch {
                        alert("Upload failed.");
                      } finally {
                        setSaving(false);
                      }
                    }}
                    disabled={saving}
                  />
                </label>
              </div>
            ) : s.type === "textarea" ? (
              <textarea
                value={settings[s.key] || ""}
                onChange={(e: React.ChangeEvent<HTMLTextAreaElement>) =>
                  setSettings({ ...settings, [s.key]: e.target.value })
                }
                rows={4}
                className="w-full bg-[#f7f1ea] border border-[#ddd3c6] rounded-xl px-4 py-3 text-[#1b2420] font-medium focus:outline-none focus:border-[#14352b] transition-colors resize-none"
              />
            ) : s.type === "checkbox" ? (
              <div className="flex items-center gap-3">
                <input
                  type="checkbox"
                  checked={settings[s.key] === "true"}
                  onChange={(e: React.ChangeEvent<HTMLInputElement>) =>
                    setSettings({
                      ...settings,
                      [s.key]: e.target.checked ? "true" : "false",
                    })
                  }
                  className="w-5 h-5 rounded border-[#ddd3c6] accent-[#14352b]"
                />
                <span className="text-sm text-[#1b2420] font-medium">Enabled</span>
              </div>
            ) : (
              <input
                type="text"
                value={settings[s.key] || ""}
                onChange={(e) => setSettings({ ...settings, [s.key]: e.target.value })}
                className="w-full bg-[#f7f1ea] border border-[#ddd3c6] rounded-xl px-4 py-3 text-[#1b2420] font-medium focus:outline-none focus:border-[#14352b] transition-colors"
              />
            )}
          </div>
        ))}
      </div>

      {/* Default Info */}
      <div className="glass p-6 mt-6">
        <h3 className="font-display text-lg mb-4 text-[#14352b]">Default Contact Info</h3>
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4 text-sm">
          <div className="p-4 rounded-xl bg-[#f7f1ea] border border-[#ddd3c6]">
            <span className="text-[#4a5750] text-xs font-bold uppercase block mb-1">
              Default WhatsApp
            </span>
            <span className="text-[#1b2420] font-semibold">+234 814 541 6775</span>
          </div>
          <div className="p-4 rounded-xl bg-[#f7f1ea] border border-[#ddd3c6]">
            <span className="text-[#4a5750] text-xs font-bold uppercase block mb-1">
              Default Email
            </span>
            <span className="text-[#1b2420] font-semibold">houseofjessehostel@gmail.com</span>
          </div>
        </div>
      </div>

      <div className="glass p-6 mt-6">
        <h3 className="font-display text-lg mb-4 text-[#14352b]">System Backups</h3>
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4 text-sm">
          <div className="p-4 rounded-xl bg-[#f7f1ea] border border-[#ddd3c6] flex flex-col justify-between">
            <div>
              <span className="text-[#14352b] block mb-1 font-bold">Full Database Backup</span>
              <span className="text-[#4a5750] block text-xs mb-4">
                Export all resident, booking, and history records.
              </span>
            </div>
            <div className="flex flex-wrap gap-3">
              <a
                href="/api/backup/excel"
                download
                className="w-fit px-5 py-2.5 bg-[#14352b] text-white hover:bg-[#0e2820] transition font-semibold rounded-full flex items-center gap-2 text-xs"
              >
                <Download size={15} /> Export to Excel (.csv)
              </a>
              <a
                href="/api/backup"
                download
                className="w-fit text-xs px-5 py-2.5 bg-white text-[#14352b] hover:bg-[#ddd3c6]/40 transition font-semibold rounded-full flex items-center gap-2 border border-[#ddd3c6]"
              >
                Raw Data (.json)
              </a>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
