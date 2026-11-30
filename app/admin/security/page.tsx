"use client";

import { useState, useEffect } from "react";
import { Lock, Save, User, Mail, ShieldCheck } from "lucide-react";

export default function AdminSecurityPage() {
  const [profile, setProfile] = useState({ name: "", email: "" });
  const [passwords, setPasswords] = useState({
    currentPassword: "",
    newPassword: "",
    confirmPassword: "",
  });

  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [message, setMessage] = useState<{
    type: "success" | "error";
    text: string;
  } | null>(null);

  useEffect(() => {
    fetch("/api/admin/security")
      .then((res) => res.json())
      .then((data) => {
        if (data.user) {
          setProfile({ name: data.user.name || "", email: data.user.email || "" });
        }
        setLoading(false);
      })
      .catch(() => setLoading(false));
  }, []);

  const handleUpdateProfile = async (e: React.FormEvent) => {
    e.preventDefault();
    setMessage(null);
    setSaving(true);

    try {
      const res = await fetch("/api/admin/security", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ action: "UPDATE_PROFILE", ...profile }),
      });
      const data = await res.json();

      if (!res.ok) throw new Error(data.error || "Failed to update profile");

      setMessage({ type: "success", text: "Profile details updated successfully." });
    } catch (error: any) {
      setMessage({ type: "error", text: error.message });
    } finally {
      setSaving(false);
    }
  };

  const handleUpdatePassword = async (e: React.FormEvent) => {
    e.preventDefault();
    setMessage(null);

    if (passwords.newPassword && passwords.newPassword.length < 8) {
      return setMessage({
        type: "error",
        text: "New password must be at least 8 characters long.",
      });
    }
    if (passwords.newPassword !== passwords.confirmPassword) {
      return setMessage({ type: "error", text: "Passwords do not match." });
    }

    setSaving(true);
    try {
      const res = await fetch("/api/admin/security", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ action: "UPDATE_PASSWORD", ...passwords }),
      });
      const data = await res.json();

      if (!res.ok) throw new Error(data.error || "Failed to update password");

      setMessage({ type: "success", text: "Password changed successfully." });
      setPasswords({ currentPassword: "", newPassword: "", confirmPassword: "" });
    } catch (error: any) {
      setMessage({ type: "error", text: error.message });
    } finally {
      setSaving(false);
    }
  };

  if (loading) {
    return (
      <div className="p-10 text-center text-[#4a5750]">Loading Security Settings...</div>
    );
  }

  return (
    <div>
      <div className="mb-8">
        <span className="inline-block text-xs font-bold uppercase tracking-widest text-[#a8803c] mb-1">
          Admin Credentials
        </span>
        <h1 className="font-display text-3xl text-[#14352b] flex items-center gap-3">
          <ShieldCheck className="text-[#a8803c]" size={30} /> Security Settings
        </h1>
        <p className="text-[#4a5750] text-sm mt-1">
          Manage your admin profile, email address, and account password.
        </p>
      </div>

      {message && (
        <div
          className={`p-4 rounded-xl mb-6 text-sm flex items-center gap-2 font-semibold border ${
            message.type === "success"
              ? "bg-emerald-50 border-emerald-300 text-emerald-900"
              : "bg-red-50 border-red-300 text-red-800"
          }`}
        >
          {message.type === "success" ? <ShieldCheck size={18} /> : <Lock size={18} />}
          {message.text}
        </div>
      )}

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-8">
        {/* Profile Settings */}
        <div className="glass p-6 md:p-8 relative overflow-hidden">
          <form onSubmit={handleUpdateProfile}>
            <h2 className="text-xl font-display text-[#14352b] mb-6 border-b border-[#ddd3c6] pb-4">
              Personal Information
            </h2>

            <div className="space-y-5">
              <div>
                <label className="block text-xs font-bold uppercase tracking-wider text-[#14352b] mb-2">
                  Name
                </label>
                <div className="relative">
                  <div className="absolute inset-y-0 left-0 pl-4 flex items-center pointer-events-none">
                    <User size={16} className="text-[#4a5750]" />
                  </div>
                  <input
                    type="text"
                    value={profile.name}
                    onChange={(e) => setProfile({ ...profile, name: e.target.value })}
                    className="w-full bg-[#f7f1ea] border border-[#ddd3c6] rounded-xl pl-11 pr-4 py-3 text-[#1b2420] font-medium focus:outline-none focus:border-[#14352b]"
                  />
                </div>
              </div>

              <div>
                <label className="block text-xs font-bold uppercase tracking-wider text-[#14352b] mb-2">
                  Email Address (Login ID)
                </label>
                <div className="relative">
                  <div className="absolute inset-y-0 left-0 pl-4 flex items-center pointer-events-none">
                    <Mail size={16} className="text-[#4a5750]" />
                  </div>
                  <input
                    type="email"
                    value={profile.email}
                    onChange={(e) => setProfile({ ...profile, email: e.target.value })}
                    required
                    className="w-full bg-[#f7f1ea] border border-[#ddd3c6] rounded-xl pl-11 pr-4 py-3 text-[#1b2420] font-medium focus:outline-none focus:border-[#14352b]"
                  />
                </div>
                <p className="text-xs text-amber-800 font-medium mt-2">
                  Note: Changing this modifies the email you use to sign in.
                </p>
              </div>

              <button
                type="submit"
                disabled={saving}
                className="mt-4 px-6 py-3 rounded-full bg-[#14352b] hover:bg-[#0e2820] text-white font-semibold transition-colors flex items-center gap-2 disabled:opacity-50 text-sm"
              >
                <Save size={16} /> Update Profile
              </button>
            </div>
          </form>
        </div>

        {/* Password Settings */}
        <div className="glass p-6 md:p-8 relative overflow-hidden">
          <form onSubmit={handleUpdatePassword}>
            <h2 className="text-xl font-display text-[#14352b] mb-6 border-b border-[#ddd3c6] pb-4">
              Change Password
            </h2>

            <div className="space-y-4">
              <div>
                <label className="block text-xs font-bold uppercase tracking-wider text-[#14352b] mb-2">
                  Current Password
                </label>
                <input
                  type="password"
                  required
                  value={passwords.currentPassword}
                  onChange={(e) =>
                    setPasswords({ ...passwords, currentPassword: e.target.value })
                  }
                  className="w-full bg-[#f7f1ea] border border-[#ddd3c6] rounded-xl px-4 py-3 text-[#1b2420] font-medium focus:outline-none focus:border-[#14352b]"
                />
              </div>

              <div>
                <label className="block text-xs font-bold uppercase tracking-wider text-[#14352b] mb-2">
                  New Password
                </label>
                <input
                  type="password"
                  required
                  minLength={8}
                  value={passwords.newPassword}
                  onChange={(e) => setPasswords({ ...passwords, newPassword: e.target.value })}
                  className="w-full bg-[#f7f1ea] border border-[#ddd3c6] rounded-xl px-4 py-3 text-[#1b2420] font-medium focus:outline-none focus:border-[#14352b]"
                />
              </div>

              <div>
                <label className="block text-xs font-bold uppercase tracking-wider text-[#14352b] mb-2">
                  Confirm New Password
                </label>
                <input
                  type="password"
                  required
                  minLength={8}
                  value={passwords.confirmPassword}
                  onChange={(e) =>
                    setPasswords({ ...passwords, confirmPassword: e.target.value })
                  }
                  className="w-full bg-[#f7f1ea] border border-[#ddd3c6] rounded-xl px-4 py-3 text-[#1b2420] font-medium focus:outline-none focus:border-[#14352b]"
                />
              </div>

              <button
                type="submit"
                disabled={saving}
                className="mt-4 px-6 py-3 rounded-full bg-[#c9a15a] hover:bg-[#d6b06c] text-[#0e2820] font-bold transition-colors flex items-center gap-2 disabled:opacity-50 text-sm"
              >
                <Lock size={16} /> Update Password
              </button>
            </div>
          </form>
        </div>
      </div>
    </div>
  );
}
