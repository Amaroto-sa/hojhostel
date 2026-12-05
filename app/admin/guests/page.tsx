"use client";

import { useEffect, useMemo, useState } from "react";
import { Trash2, UserCheck, Search } from "lucide-react";

interface GuestVisit {
  id: string;
  guestName: string;
  hostName: string;
  createdAt: string;
}

export default function AdminGuestsPage() {
  const [guests, setGuests] = useState<GuestVisit[]>([]);
  const [loading, setLoading] = useState(true);
  const [query, setQuery] = useState("");

  function load() {
    fetch("/api/guests")
      .then((r) => r.json())
      .then((d) => Array.isArray(d) && setGuests(d))
      .finally(() => setLoading(false));
  }

  useEffect(load, []);

  async function remove(id: string) {
    if (!confirm("Remove this guest entry?")) return;
    await fetch(`/api/guests?id=${id}`, { method: "DELETE" });
    load();
  }

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    if (!q) return guests;
    return guests.filter(
      (g) => g.guestName.toLowerCase().includes(q) || g.hostName.toLowerCase().includes(q)
    );
  }, [guests, query]);

  const todayCount = guests.filter(
    (g) => new Date(g.createdAt).toDateString() === new Date().toDateString()
  ).length;

  return (
    <div>
      <div className="flex flex-col md:flex-row md:items-end justify-between gap-4 mb-8">
        <div>
          <h1 className="font-display text-3xl font-bold text-[#111111] flex items-center gap-2">
            <UserCheck className="text-[#e0660f]" /> Guest Register
          </h1>
          <p className="text-[#57534e] text-sm mt-1">
            Visitors who signed in at reception at <code>/guest</code>. Today: <b>{todayCount}</b>
          </p>
        </div>
        <div className="relative">
          <Search size={16} className="absolute left-3 top-1/2 -translate-y-1/2 text-[#57534e]" />
          <input
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Search guest or host"
            className="pl-9 pr-4 py-2.5 rounded-full border border-[#ddd3c6] bg-white text-sm w-full md:w-72"
          />
        </div>
      </div>

      <div className="bg-white border border-[#ddd3c6] rounded-2xl overflow-x-auto">
        <table className="w-full text-sm">
          <thead className="bg-[#f7f1ea] text-left text-xs uppercase tracking-wider text-[#57534e]">
            <tr>
              <th className="px-4 py-3">Guest</th>
              <th className="px-4 py-3">Visiting (Host)</th>
              <th className="px-4 py-3">Date &amp; Time</th>
              <th className="px-4 py-3 w-12"></th>
            </tr>
          </thead>
          <tbody>
            {loading ? (
              <tr><td colSpan={4} className="px-4 py-8 text-center text-[#57534e]">Loading...</td></tr>
            ) : filtered.length === 0 ? (
              <tr><td colSpan={4} className="px-4 py-8 text-center text-[#57534e]">No guests yet.</td></tr>
            ) : (
              filtered.map((g) => (
                <tr key={g.id} className="border-t border-[#ddd3c6]">
                  <td className="px-4 py-3 font-semibold text-[#1c1917]">{g.guestName}</td>
                  <td className="px-4 py-3">{g.hostName}</td>
                  <td className="px-4 py-3 text-[#57534e]">{new Date(g.createdAt).toLocaleString()}</td>
                  <td className="px-4 py-3">
                    <button onClick={() => remove(g.id)} className="text-red-600 hover:text-red-800" aria-label="Delete">
                      <Trash2 size={16} />
                    </button>
                  </td>
                </tr>
              ))
            )}
          </tbody>
        </table>
      </div>
    </div>
  );
}
