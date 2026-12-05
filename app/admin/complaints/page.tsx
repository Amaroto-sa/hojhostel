"use client";

import { useState, useEffect } from "react";
import { AlertCircle, CheckCircle, Clock, Phone, Home } from "lucide-react";

export default function ComplaintsAdminPage() {
  const [complaints, setComplaints] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    fetch("/api/admin/complaints")
      .then((res) => res.json())
      .then((data) => {
        if (Array.isArray(data)) setComplaints(data);
        setLoading(false);
      })
      .catch(() => setLoading(false));
  }, []);

  const updateStatus = async (id: string, status: string) => {
    try {
      const res = await fetch("/api/admin/complaints", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ id, status }),
      });
      if (res.ok) {
        setComplaints(complaints.map((c) => (c.id === id ? { ...c, status } : c)));
      }
    } catch {
      console.error("Failed to update status");
    }
  };

  if (loading) {
    return (
      <div className="p-10 text-center">
        <h1 className="font-display text-3xl text-[#111111] mb-8">Complaints &amp; Issues</h1>
        <div className="glass p-10 text-[#57534e]">Loading complaints...</div>
      </div>
    );
  }

  return (
    <div className="pb-10">
      <div className="flex justify-between items-center mb-8">
        <div>
          <span className="inline-block text-xs font-bold uppercase tracking-widest text-[#e0660f] mb-1">
            Maintenance &amp; Support
          </span>
          <h1 className="font-display text-3xl text-[#111111]">Complaints &amp; Issues</h1>
          <p className="text-[#57534e] text-sm mt-1">
            Manage resident reports and maintenance requests.
          </p>
        </div>
      </div>

      <div className="grid grid-cols-1 gap-4">
        {complaints.length === 0 ? (
          <div className="glass p-10 text-center text-[#57534e] italic">
            No complaints reported yet.
          </div>
        ) : (
          complaints.map((c) => (
            <div key={c.id} className="glass p-6 md:p-8">
              <div className="flex flex-wrap justify-between items-start gap-4 mb-5">
                <div>
                  <div className="flex items-center gap-2.5 mb-2">
                    <span
                      className={`px-3 py-1 rounded-full text-[10px] font-bold uppercase tracking-wider border ${
                        c.status === "RESOLVED"
                          ? "bg-emerald-50 text-emerald-800 border-emerald-300"
                          : c.status === "IN_PROGRESS"
                          ? "bg-blue-50 text-blue-800 border-blue-300"
                          : "bg-amber-50 text-amber-800 border-amber-300"
                      }`}
                    >
                      {c.status.replace("_", " ")}
                    </span>
                    <span
                      className={`px-3 py-1 rounded-full text-[10px] font-bold uppercase tracking-wider border ${
                        c.priority === "URGENT"
                          ? "bg-red-50 text-red-800 border-red-300"
                          : c.priority === "HIGH"
                          ? "bg-amber-50 text-amber-800 border-amber-300"
                          : "bg-[#f7f1ea] text-[#57534e] border-[#ddd3c6]"
                      }`}
                    >
                      {c.priority} Priority
                    </span>
                  </div>
                  <h2 className="text-xl font-display font-bold text-[#111111]">{c.subject}</h2>
                  <p className="text-xs text-[#e0660f] mt-1 font-bold uppercase tracking-wider">
                    {c.category}
                  </p>
                </div>
                <div className="flex gap-2">
                  {c.status !== "IN_PROGRESS" && c.status !== "RESOLVED" && (
                    <button
                      type="button"
                      onClick={() => updateStatus(c.id, "IN_PROGRESS")}
                      className="flex items-center gap-1.5 px-4 py-2 rounded-full bg-blue-50 text-blue-800 border border-blue-300 hover:bg-blue-700 hover:text-white transition-all text-xs font-bold"
                    >
                      <Clock size={14} /> Mark In Progress
                    </button>
                  )}
                  {c.status !== "RESOLVED" && (
                    <button
                      type="button"
                      onClick={() => updateStatus(c.id, "RESOLVED")}
                      className="flex items-center gap-1.5 px-4 py-2 rounded-full bg-[#111111] text-white hover:bg-[#000000] transition-all text-xs font-semibold"
                    >
                      <CheckCircle size={14} /> Mark Resolved
                    </button>
                  )}
                </div>
              </div>

              <div className="bg-[#f7f1ea] border border-[#ddd3c6] rounded-2xl p-5 mb-6 text-[#1c1917] text-sm leading-relaxed">
                {c.description}
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6 text-xs border-t border-[#ddd3c6] pt-5">
                <div className="flex items-center gap-3">
                  <div className="w-8 h-8 rounded-lg bg-[#111111] flex items-center justify-center text-[#ff7a1a]">
                    <AlertCircle size={14} />
                  </div>
                  <div>
                    <p className="text-[#57534e] uppercase tracking-widest text-[9px] font-bold mb-0.5">
                      Reporter
                    </p>
                    <p className="text-[#111111] font-bold">
                      {c.guestName || c.user?.name || "Anonymous"}
                    </p>
                  </div>
                </div>
                <div className="flex items-center gap-3">
                  <div className="w-8 h-8 rounded-lg bg-[#111111] flex items-center justify-center text-[#ff7a1a]">
                    <Home size={14} />
                  </div>
                  <div>
                    <p className="text-[#57534e] uppercase tracking-widest text-[9px] font-bold mb-0.5">
                      Location
                    </p>
                    <p className="text-[#111111] font-bold">
                      {c.house?.name || "Not Specified"}
                    </p>
                  </div>
                </div>
                <div className="flex items-center gap-3">
                  <div className="w-8 h-8 rounded-lg bg-[#111111] flex items-center justify-center text-[#ff7a1a]">
                    <Phone size={14} />
                  </div>
                  <div>
                    <p className="text-[#57534e] uppercase tracking-widest text-[9px] font-bold mb-0.5">
                      Contact Phone
                    </p>
                    <p className="text-[#111111] font-bold">{c.guestPhone || "N/A"}</p>
                  </div>
                </div>
                <div className="flex items-center gap-3">
                  <div className="w-8 h-8 rounded-lg bg-[#111111] flex items-center justify-center text-[#ff7a1a]">
                    <Clock size={14} />
                  </div>
                  <div>
                    <p className="text-[#57534e] uppercase tracking-widest text-[9px] font-bold mb-0.5">
                      Reported On
                    </p>
                    <p className="text-[#111111] font-bold">
                      {new Date(c.createdAt).toLocaleDateString()}
                    </p>
                  </div>
                </div>
              </div>
            </div>
          ))
        )}
      </div>
    </div>
  );
}
