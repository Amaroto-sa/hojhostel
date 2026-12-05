"use client";

import { useState, useEffect } from "react";
import { Plus, Edit, Trash2, Eye, EyeOff } from "lucide-react";

export default function AdminTestimonialsPage() {
  const [testimonials, setTestimonials] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [showForm, setShowForm] = useState(false);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [form, setForm] = useState({
    authorName: "",
    role: "",
    content: "",
    rating: 5,
    isActive: true,
  });

  useEffect(() => {
    fetchTestimonials();
  }, []);

  async function fetchTestimonials() {
    const res = await fetch("/api/testimonials");
    if (res.ok) setTestimonials(await res.json());
    setLoading(false);
  }

  async function handleSave() {
    const url = editingId ? `/api/testimonials/${editingId}` : "/api/testimonials";
    const method = editingId ? "PATCH" : "POST";
    await fetch(url, {
      method,
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(form),
    });
    setShowForm(false);
    setEditingId(null);
    setForm({ authorName: "", role: "", content: "", rating: 5, isActive: true });
    fetchTestimonials();
  }

  async function handleDelete(id: string) {
    if (!confirm("Delete this testimonial?")) return;
    await fetch(`/api/testimonials/${id}`, { method: "DELETE" });
    fetchTestimonials();
  }

  async function toggleActive(id: string, currentValue: boolean) {
    await fetch(`/api/testimonials/${id}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ isActive: !currentValue }),
    });
    fetchTestimonials();
  }

  function startEdit(t: any) {
    setForm({
      authorName: t.authorName,
      role: t.role || "",
      content: t.content,
      rating: t.rating,
      isActive: t.isActive,
    });
    setEditingId(t.id);
    setShowForm(true);
  }

  return (
    <div>
      <div className="flex flex-wrap justify-between items-center gap-4 mb-8">
        <div>
          <span className="inline-block text-xs font-bold uppercase tracking-widest text-[#E04600] mb-1">
            Resident Reviews
          </span>
          <h1 className="font-display text-3xl text-[#111111]">Testimonials</h1>
          <p className="text-[#57534e] text-sm mt-1">
            Manage client testimonials shown on the public site.
          </p>
        </div>
        <button
          type="button"
          onClick={() => {
            setShowForm(true);
            setEditingId(null);
          }}
          className="flex items-center gap-2 px-5 py-2.5 rounded-full bg-[#111111] hover:bg-[#000000] text-white font-semibold text-sm transition-colors"
        >
          <Plus size={16} /> Add Testimonial
        </button>
      </div>

      {showForm && (
        <div className="glass p-6 mb-8">
          <h2 className="font-display text-xl mb-4 text-[#111111]">
            {editingId ? "Edit Testimonial" : "Add New Testimonial"}
          </h2>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-5 mb-5">
            <div>
              <label className="block text-xs font-bold uppercase tracking-wider text-[#111111] mb-2">
                Author Name *
              </label>
              <input
                type="text"
                value={form.authorName}
                onChange={(e) => setForm({ ...form, authorName: e.target.value })}
                className="w-full bg-[#f7f1ea] border border-[#ddd3c6] rounded-xl px-4 py-3 text-[#1c1917] font-medium focus:outline-none focus:border-[#111111]"
              />
            </div>
            <div>
              <label className="block text-xs font-bold uppercase tracking-wider text-[#111111] mb-2">
                Role (e.g. Student, Corper)
              </label>
              <input
                type="text"
                value={form.role}
                onChange={(e) => setForm({ ...form, role: e.target.value })}
                className="w-full bg-[#f7f1ea] border border-[#ddd3c6] rounded-xl px-4 py-3 text-[#1c1917] font-medium focus:outline-none focus:border-[#111111]"
              />
            </div>
          </div>
          <div className="mb-5">
            <label className="block text-xs font-bold uppercase tracking-wider text-[#111111] mb-2">
              Content *
            </label>
            <textarea
              value={form.content}
              onChange={(e) => setForm({ ...form, content: e.target.value })}
              rows={3}
              className="w-full bg-[#f7f1ea] border border-[#ddd3c6] rounded-xl px-4 py-3 text-[#1c1917] font-medium focus:outline-none focus:border-[#111111] resize-none"
            />
          </div>
          <div className="flex items-center gap-4 mb-6">
            <label className="text-sm font-semibold text-[#111111]">Rating:</label>
            {[1, 2, 3, 4, 5].map((n) => (
              <button
                type="button"
                key={n}
                onClick={() => setForm({ ...form, rating: n })}
                className={`text-xl ${n <= form.rating ? "text-[#E04600]" : "text-gray-300"}`}
              >
                ★
              </button>
            ))}
            <label className="flex items-center gap-2 text-sm text-[#1c1917] font-medium ml-4 cursor-pointer">
              <input
                type="checkbox"
                checked={form.isActive}
                onChange={(e) => setForm({ ...form, isActive: e.target.checked })}
                className="accent-[#111111]"
              />
              Show on site
            </label>
          </div>
          <div className="flex gap-3">
            <button
              type="button"
              onClick={handleSave}
              className="px-6 py-2.5 rounded-full bg-[#111111] hover:bg-[#000000] text-white font-semibold text-sm transition-colors"
            >
              {editingId ? "Save" : "Add"}
            </button>
            <button
              type="button"
              onClick={() => {
                setShowForm(false);
                setEditingId(null);
              }}
              className="px-6 py-2.5 rounded-full bg-[#f7f1ea] border border-[#ddd3c6] text-[#1c1917] font-semibold text-sm"
            >
              Cancel
            </button>
          </div>
        </div>
      )}

      <div className="space-y-4">
        {loading ? (
          <div className="glass p-10 text-center text-[#57534e]">Loading...</div>
        ) : testimonials.length === 0 ? (
          <div className="glass p-10 text-center text-[#57534e]">
            <p className="mb-2 font-medium">No testimonials added yet.</p>
            <p className="text-xs">Client testimonials will appear here once you add them.</p>
          </div>
        ) : (
          testimonials.map((t: any) => (
            <div
              key={t.id}
              className="glass p-5 flex flex-col md:flex-row justify-between items-start gap-4"
            >
              <div className="flex-1">
                <div className="flex items-center gap-2 mb-2">
                  <span className="font-bold text-[#111111]">{t.authorName}</span>
                  {t.role && (
                    <span className="text-xs text-[#57534e] bg-[#f7f1ea] border border-[#ddd3c6] px-2.5 py-0.5 rounded-full font-medium">
                      {t.role}
                    </span>
                  )}
                  {!t.isActive && (
                    <span className="text-xs text-stone-700 bg-stone-100 border border-stone-300 px-2.5 py-0.5 rounded-full font-semibold">
                      Hidden
                    </span>
                  )}
                </div>
                <p className="text-sm text-[#1c1917] mb-2">{t.content}</p>
                <div className="text-[#E04600] text-sm">
                  {"★".repeat(t.rating)}
                  {"☆".repeat(5 - t.rating)}
                </div>
              </div>
              <div className="flex gap-2">
                <button
                  type="button"
                  onClick={() => toggleActive(t.id, t.isActive)}
                  className="p-2 rounded-lg hover:bg-[#f7f1ea]"
                >
                  {t.isActive ? (
                    <Eye size={16} className="text-emerald-700" />
                  ) : (
                    <EyeOff size={16} className="text-[#57534e]" />
                  )}
                </button>
                <button
                  type="button"
                  onClick={() => startEdit(t)}
                  className="p-2 rounded-lg hover:bg-[#f7f1ea]"
                >
                  <Edit size={16} className="text-[#111111]" />
                </button>
                <button
                  type="button"
                  onClick={() => handleDelete(t.id)}
                  className="p-2 rounded-lg hover:bg-red-50"
                >
                  <Trash2 size={16} className="text-red-700" />
                </button>
              </div>
            </div>
          ))
        )}
      </div>
    </div>
  );
}
