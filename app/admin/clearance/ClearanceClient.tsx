"use client";

import { useState } from "react";
import { CheckSquare, ShieldCheck } from "lucide-react";

export default function ClearanceClient({
  initialClearances,
  initialPending,
}: {
  initialClearances: any[];
  initialPending: any[];
}) {
  const [clearances, setClearances] = useState(initialClearances);
  const [pending, setPending] = useState(initialPending);
  const [loading, setLoading] = useState(false);

  const [activeResident, setActiveResident] = useState<any>(null);
  const [form, setForm] = useState({
    keysReturned: false,
    roomDamages: "",
    finesDeducted: 0,
    cautionRefunded: 0,
  });

  async function submitClearance(e: React.FormEvent) {
    e.preventDefault();
    setLoading(true);
    const res = await fetch("/api/clearance", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ ...form, residentId: activeResident.id }),
    });

    if (res.ok) {
      const data = await res.json();
      setPending(pending.filter((p) => p.id !== activeResident.id));
      setClearances([data, ...clearances]);
      setActiveResident(null);
      setForm({ keysReturned: false, roomDamages: "", finesDeducted: 0, cautionRefunded: 0 });
    }
    setLoading(false);
  }

  return (
    <div>
      <div className="mb-8">
        <span className="inline-block text-xs font-bold uppercase tracking-widest text-[#E04600] mb-1">
          Resident Check-Out
        </span>
        <h1 className="font-display text-3xl text-[#111111]">Move-Out Clearances</h1>
        <p className="text-[#57534e] text-sm mt-1">
          Audit room assets, deduct damages, and safely log discharges.
        </p>
      </div>

      {/* Requires Clearance Section */}
      <div className="glass rounded-2xl overflow-hidden mb-8">
        <div className="p-6 border-b border-[#ddd3c6] bg-[#f7f1ea]">
          <h3 className="font-display text-xl text-[#111111] flex items-center gap-2">
            <ShieldAlert /> Pending Clearances
          </h3>
          <p className="text-[#57534e] text-sm mt-1">
            Residents who have Moved Out but lack an operational security checkout.
          </p>
        </div>
        {pending.map((res) => (
          <div
            key={res.id}
            className="p-6 border-b border-[#ddd3c6]/60 flex flex-col md:flex-row justify-between items-center gap-4"
          >
            <div>
              <p className="font-bold text-[#111111] text-lg">{res.name}</p>
              <p className="text-sm text-[#57534e]">
                {res.listing?.title} • Left: {new Date(res.dueDate).toLocaleDateString()}
              </p>
            </div>
            <button
              type="button"
              onClick={() => setActiveResident(res)}
              className="bg-[#111111] hover:bg-[#000000] px-5 py-2.5 rounded-full text-white text-sm font-semibold flex gap-2 items-center transition-colors"
            >
              <CheckSquare size={16} /> Begin Checkout
            </button>
          </div>
        ))}
        {pending.length === 0 && (
          <div className="p-8 text-center text-emerald-800 text-sm font-bold">
            All move-outs have been successfully cleared!
          </div>
        )}
      </div>

      {/* Clearance Form Modal */}
      {activeResident && (
        <div className="fixed inset-0 z-50 bg-black/60 backdrop-blur-sm flex items-center justify-center p-4">
          <form
            onSubmit={submitClearance}
            className="bg-white border border-[#ddd3c6] p-6 md:p-8 rounded-2xl w-full max-w-lg shadow-2xl relative text-[#1c1917]"
          >
            <h2 className="font-display text-xl text-[#111111] mb-1">
              Check Out: {activeResident.name}
            </h2>
            <p className="text-[#57534e] text-sm mb-6 pb-4 border-b border-[#ddd3c6]">
              Room: {activeResident.listing?.title}
            </p>

            <div className="space-y-4">
              <label className="flex items-center gap-3 p-3.5 rounded-xl border border-[#ddd3c6] bg-[#f7f1ea] cursor-pointer">
                <input
                  type="checkbox"
                  checked={form.keysReturned}
                  onChange={(e) => setForm({ ...form, keysReturned: e.target.checked })}
                  className="w-5 h-5 accent-[#111111]"
                />
                <span className="text-[#111111] font-semibold text-sm">
                  Room Key Returned to Admin
                </span>
              </label>

              <div>
                <label className="block text-xs font-bold uppercase tracking-wider text-[#111111] mb-1.5">
                  Room Damages noted (Optional)
                </label>
                <textarea
                  placeholder="e.g. Broken AC switch, missing chair..."
                  rows={2}
                  value={form.roomDamages}
                  onChange={(e) => setForm({ ...form, roomDamages: e.target.value })}
                  className="w-full bg-[#f7f1ea] border border-[#ddd3c6] rounded-xl px-4 py-2.5 text-[#1c1917] font-medium resize-none"
                />
              </div>

              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-bold uppercase tracking-wider text-[#111111] mb-1.5">
                    Damages Deducted (₦)
                  </label>
                  <input
                    type="number"
                    value={form.finesDeducted}
                    onChange={(e) =>
                      setForm({ ...form, finesDeducted: Number(e.target.value) })
                    }
                    className="w-full bg-[#f7f1ea] border border-[#ddd3c6] text-red-700 text-lg font-bold rounded-xl px-4 py-2.5"
                  />
                </div>
                <div>
                  <label className="block text-xs font-bold uppercase tracking-wider text-[#111111] mb-1.5">
                    Caution Fee Refunded (₦)
                  </label>
                  <input
                    type="number"
                    value={form.cautionRefunded}
                    onChange={(e) =>
                      setForm({ ...form, cautionRefunded: Number(e.target.value) })
                    }
                    className="w-full bg-[#f7f1ea] border border-[#ddd3c6] text-emerald-800 text-lg font-bold rounded-xl px-4 py-2.5"
                  />
                </div>
              </div>
            </div>

            <div className="flex gap-3 justify-end mt-8 border-t border-[#ddd3c6] pt-4">
              <button
                type="button"
                onClick={() => setActiveResident(null)}
                className="px-5 py-2.5 rounded-full bg-[#f7f1ea] border border-[#ddd3c6] text-[#1c1917] font-semibold text-sm"
              >
                Cancel
              </button>
              <button
                type="submit"
                disabled={loading}
                className="px-6 py-2.5 bg-[#111111] hover:bg-[#000000] text-white font-semibold rounded-full text-sm transition"
              >
                {loading ? "Securing..." : "Log Checkout & Clear"}
              </button>
            </div>
          </form>
        </div>
      )}

      {/* Clearance History */}
      <div className="glass rounded-2xl overflow-hidden mt-8">
        <div className="p-6 border-b border-[#ddd3c6]">
          <h3 className="font-display text-xl text-[#111111]">Historical Clearances</h3>
        </div>
        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse">
            <thead>
              <tr className="bg-[#f7f1ea] text-sm text-[#111111] border-b border-[#ddd3c6]">
                <th className="p-4 font-bold">Date</th>
                <th className="p-4 font-bold">Resident</th>
                <th className="p-4 font-bold">Deductions</th>
                <th className="p-4 font-bold">Refunded</th>
                <th className="p-4 font-bold">Status</th>
              </tr>
            </thead>
            <tbody className="text-sm">
              {clearances.map((c) => (
                <tr
                  key={c.id}
                  className="border-b border-[#ddd3c6]/60 hover:bg-[#f7f1ea]/50"
                >
                  <td className="p-4 text-[#57534e]">
                    {new Date(c.createdAt).toLocaleDateString()}
                  </td>
                  <td className="p-4 text-[#111111] font-bold">{c.resident?.name}</td>
                  <td className="p-4 text-red-700 font-bold">
                    ₦{c.finesDeducted.toLocaleString()}
                  </td>
                  <td className="p-4 text-emerald-800 font-bold">
                    ₦{c.cautionRefunded.toLocaleString()}
                  </td>
                  <td className="p-4">
                    <div className="flex items-center gap-1.5 text-xs font-bold text-emerald-800 bg-emerald-50 border border-emerald-300 w-fit px-2.5 py-1 rounded-full">
                      <ShieldCheck size={14} /> CLEARED
                    </div>
                  </td>
                </tr>
              ))}
              {clearances.length === 0 && (
                <tr>
                  <td colSpan={5} className="p-8 text-center text-[#57534e]">
                    No clearance history available.
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}

const ShieldAlert = () => (
  <svg
    xmlns="http://www.w3.org/2000/svg"
    width="20"
    height="20"
    viewBox="0 0 24 24"
    fill="none"
    stroke="currentColor"
    strokeWidth="2"
    strokeLinecap="round"
    strokeLinejoin="round"
  >
    <path d="M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10z" />
    <path d="M12 8v4" />
    <path d="M12 16h.01" />
  </svg>
);
