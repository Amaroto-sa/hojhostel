"use client";

import { useState } from "react";
import { Megaphone, Trash2, Globe, ShieldAlert } from "lucide-react";

export default function NoticesClient({ initialNotices }: { initialNotices: any[] }) {
  const [notices, setNotices] = useState(initialNotices);
  const [showForm, setShowForm] = useState(false);
  const [loading, setLoading] = useState(false);

  const [title, setTitle] = useState("");
  const [content, setContent] = useState("");
  const [type, setType] = useState("INFO");

  async function handlePost(e: React.FormEvent) {
    e.preventDefault();
    setLoading(true);
    const res = await fetch("/api/notices", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ title, content, type }),
    });

    if (res.ok) {
      const data = await res.json();
      setNotices([data, ...notices]);
      setShowForm(false);
      setTitle("");
      setContent("");
    }
    setLoading(false);
  }

  async function handleDelete(id: string) {
    if (!confirm("Remove this notice?")) return;
    await fetch(`/api/notices?id=${id}`, { method: "DELETE" });
    setNotices(notices.filter((n) => n.id !== id));
  }

  return (
    <div>
      <div className="flex flex-wrap justify-between items-center gap-4 mb-8">
        <div>
          <span className="inline-block text-xs font-bold uppercase tracking-widest text-[#a8803c] mb-1">
            Resident Dashboard Alerts
          </span>
          <h1 className="font-display text-3xl text-[#14352b]">Broadcast Notices</h1>
          <p className="text-[#4a5750] text-sm mt-1">
            Publish global announcements to all resident dashboards.
          </p>
        </div>
        <button
          type="button"
          onClick={() => setShowForm(!showForm)}
          className="flex items-center gap-2 px-5 py-2.5 rounded-full bg-[#14352b] hover:bg-[#0e2820] text-white font-semibold transition-all text-sm"
        >
          <Megaphone size={16} /> New Notice
        </button>
      </div>

      {showForm && (
        <form onSubmit={handlePost} className="glass p-6 mb-8">
          <h2 className="font-display text-xl mb-4 text-[#14352b]">Post New Announcement</h2>
          <div className="space-y-4">
            <div>
              <label className="block text-xs font-bold uppercase tracking-wider text-[#14352b] mb-1.5">
                Notice Title
              </label>
              <input
                type="text"
                required
                value={title}
                onChange={(e) => setTitle(e.target.value)}
                placeholder="e.g. Generator Maintenance Scheduled"
                className="w-full bg-[#f7f1ea] border border-[#ddd3c6] rounded-xl px-4 py-2.5 text-[#1b2420] font-medium"
              />
            </div>
            <div>
              <label className="block text-xs font-bold uppercase tracking-wider text-[#14352b] mb-1.5">
                Severity Type
              </label>
              <select
                value={type}
                onChange={(e) => setType(e.target.value)}
                className="w-full bg-[#f7f1ea] border border-[#ddd3c6] rounded-xl px-4 py-2.5 text-[#1b2420] font-medium"
              >
                <option value="INFO">Information (Green)</option>
                <option value="WARNING">Warning (Amber)</option>
                <option value="URGENT">Emergency (Red)</option>
              </select>
            </div>
            <div>
              <label className="block text-xs font-bold uppercase tracking-wider text-[#14352b] mb-1.5">
                Content details
              </label>
              <textarea
                required
                value={content}
                onChange={(e) => setContent(e.target.value)}
                rows={3}
                placeholder="Type announcement here..."
                className="w-full bg-[#f7f1ea] border border-[#ddd3c6] rounded-xl px-4 py-2.5 text-[#1b2420] font-medium resize-none"
              />
            </div>
          </div>
          <div className="flex justify-end gap-3 mt-5">
            <button
              type="button"
              onClick={() => setShowForm(false)}
              className="px-5 py-2 rounded-full bg-[#f7f1ea] border border-[#ddd3c6] text-[#1b2420] font-semibold text-sm"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={loading}
              className="px-6 py-2 bg-[#14352b] hover:bg-[#0e2820] text-white font-semibold rounded-full text-sm transition"
            >
              {loading ? "Broadcasting..." : "Publish Notice"}
            </button>
          </div>
        </form>
      )}

      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
        {notices.map((n) => (
          <div
            key={n.id}
            className="glass p-6 border-l-4"
            style={{
              borderLeftColor:
                n.type === "URGENT"
                  ? "#dc2626"
                  : n.type === "WARNING"
                  ? "#d97706"
                  : "#14352b",
            }}
          >
            <div className="flex justify-between items-start mb-3">
              <h3 className="font-display font-bold text-lg text-[#14352b] pr-4">{n.title}</h3>
              <button
                type="button"
                onClick={() => handleDelete(n.id)}
                className="text-[#4a5750] hover:text-red-700"
              >
                <Trash2 size={16} />
              </button>
            </div>
            <p className="text-[#1b2420] text-sm mb-4 leading-relaxed">{n.content}</p>
            <div className="flex items-center gap-4 text-xs text-[#4a5750] font-semibold">
              <span className="flex items-center gap-1.5">
                <Globe size={14} className="text-[#14352b]" /> Global
              </span>
              <span className="flex items-center gap-1.5">
                <ShieldAlert size={14} className="text-[#a8803c]" /> {n.type}
              </span>
              <span>{new Date(n.createdAt).toLocaleDateString()}</span>
            </div>
          </div>
        ))}
        {notices.length === 0 && (
          <div className="col-span-2 glass text-center p-10 text-[#4a5750]">
            No active notices.
          </div>
        )}
      </div>
    </div>
  );
}
