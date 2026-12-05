"use client";

import { useState, useEffect } from "react";
import {
  AlertTriangle,
  CheckCircle,
  LogOut as MoveOut,
  X,
  RefreshCw,
  Search,
  Filter,
  Download,
  MessageCircle,
  Phone,
  Mail,
  FileText,
  Award,
  DoorOpen,
} from "lucide-react";
import Link from "next/link";

export default function AdminResidentsPage() {
  const [residents, setResidents] = useState<any[]>([]);
  const [rooms, setRooms] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);

  const [renewModal, setRenewModal] = useState<{ open: boolean; resident: any | null }>({
    open: false,
    resident: null,
  });
  const [renewForm, setRenewForm] = useState<{
    extensionDuration: string;
    extensionCount: number | string;
  }>({ extensionDuration: "WEEKLY", extensionCount: 1 });
  const [renewing, setRenewing] = useState(false);

  const [searchQuery, setSearchQuery] = useState("");
  const [statusFilter, setStatusFilter] = useState("ALL");

  useEffect(() => {
    fetchData();
  }, []);

  async function fetchData() {
    const [resR, roomR] = await Promise.all([fetch("/api/residents"), fetch("/api/rooms")]);
    if (resR.ok) setResidents(await resR.json());
    if (roomR.ok) setRooms(await roomR.json());
    setLoading(false);
  }

  async function updateStatus(id: string, status: string) {
    if (
      status === "MOVED_OUT" &&
      !confirm("Mark this resident as Checked Out and free their room?")
    ) {
      return;
    }
    await fetch(`/api/residents/${id}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ status }),
    });
    fetchData();
  }

  async function updateRoomAssignment(residentId: string, roomId: string) {
    await fetch(`/api/residents/${residentId}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ roomId: roomId || null }),
    });
    fetchData();
  }

  function openRenewModal(resident: any) {
    setRenewForm({ extensionDuration: resident.duration, extensionCount: 1 });
    setRenewModal({ open: true, resident });
  }

  async function handleRenew() {
    if (!renewModal.resident) return;
    setRenewing(true);

    try {
      await fetch(`/api/residents/${renewModal.resident.id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          action: "RENEW",
          extensionDuration: renewForm.extensionDuration,
          extensionCount: Math.max(1, Number(renewForm.extensionCount) || 1),
        }),
      });
      setRenewModal({ open: false, resident: null });
      fetchData();
    } catch {
      alert("Failed to renew. Please try again.");
    }
    setRenewing(false);
  }

  function previewNewDueDate() {
    if (!renewModal.resident) return "";
    const current = new Date(renewModal.resident.dueDate);
    const count = Number(renewForm.extensionCount) || 1;
    const newDue = new Date(current);
    switch (renewForm.extensionDuration) {
      case "DAILY":
        newDue.setDate(newDue.getDate() + count);
        break;
      case "WEEKLY":
        newDue.setDate(newDue.getDate() + count * 7);
        break;
      case "MONTHLY":
        newDue.setMonth(newDue.getMonth() + count);
        break;
    }
    return newDue.toLocaleDateString("en-US", {
      weekday: "short",
      year: "numeric",
      month: "short",
      day: "numeric",
    });
  }

  function previewRenewalPrice() {
    const r = renewModal.resident;
    if (!r?.listing) return { raw: 0, discount: 0, total: 0, eligible: false };
    const count = Math.max(1, Number(renewForm.extensionCount) || 1);
    let raw = r.listing.price * count;
    if (renewForm.extensionDuration === "MONTHLY") raw = r.listing.price * 4 * count;
    else if (renewForm.extensionDuration === "DAILY") raw = (r.listing.price / 7) * count;

    const roundedRaw = Math.round(raw);
    const renewalCount = r._count?.renewals || 0;
    const eligible = renewalCount >= 5;
    const discount = eligible ? Math.round(roundedRaw * 0.03) : 0;
    return {
      raw: roundedRaw,
      discount,
      total: Math.max(0, roundedRaw - discount),
      eligible,
    };
  }

  const isOverdue = (date: string) => new Date() > new Date(date);
  const isDueSoon = (date: string) => {
    const threshold = new Date();
    threshold.setDate(threshold.getDate() + 2);
    const due = new Date(date);
    return due <= threshold && due >= new Date();
  };

  const statusColors: Record<string, string> = {
    ACTIVE: "text-emerald-800 bg-emerald-50 border border-emerald-300",
    OVERDUE: "text-red-800 bg-red-50 border border-red-300",
    INACTIVE: "text-stone-700 bg-stone-100 border border-stone-300",
    MOVED_OUT: "text-blue-800 bg-blue-50 border border-blue-300",
  };

  const statusLabels: Record<string, string> = {
    ACTIVE: "Active Resident",
    OVERDUE: "Overdue",
    INACTIVE: "Inactive",
    MOVED_OUT: "Checked Out",
  };

  const filteredResidents = residents.filter((r) => {
    const matchesStatus = statusFilter === "ALL" || r.status === statusFilter;
    const q = searchQuery.toLowerCase();
    const matchesSearch =
      !q ||
      r.name?.toLowerCase().includes(q) ||
      r.email?.toLowerCase().includes(q) ||
      r.phone?.includes(q) ||
      r.room?.roomNumber?.toLowerCase().includes(q) ||
      r.listing?.title?.toLowerCase().includes(q) ||
      r.listing?.house?.name?.toLowerCase().includes(q);

    return matchesStatus && matchesSearch;
  });

  function exportCSV() {
    const headers = [
      "Resident Name",
      "Email",
      "Phone",
      "Accommodation",
      "Room Number",
      "Check In",
      "Due Date",
      "Renewals",
      "Status",
    ];
    const rows = filteredResidents.map((r) => [
      `"${(r.name || "").replace(/"/g, '""')}"`,
      `"${(r.email || "").replace(/"/g, '""')}"`,
      `"${r.phone || ""}"`,
      `"${(r.listing?.title || "").replace(/"/g, '""')}"`,
      `"${r.room?.roomNumber || "Unassigned"}"`,
      `"${new Date(r.checkInDate).toLocaleDateString()}"`,
      `"${new Date(r.dueDate).toLocaleDateString()}"`,
      `"${r._count?.renewals || 0}"`,
      `"${statusLabels[r.status] || r.status}"`,
    ]);
    const csvContent = [headers.join(","), ...rows.map((row) => row.join(","))].join("\n");
    const blob = new Blob([csvContent], { type: "text/csv;charset=utf-8;" });
    const link = document.createElement("a");
    const url = URL.createObjectURL(blob);
    link.setAttribute("href", url);
    link.setAttribute("download", `hoj_residents_${new Date().toISOString().split("T")[0]}.csv`);
    link.style.visibility = "hidden";
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  }

  const pricePreview = previewRenewalPrice();

  return (
    <div>
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-6 mb-8">
        <div>
          <span className="inline-block text-xs font-bold uppercase tracking-widest text-[#e0660f] mb-1">
            Occupancy &amp; Renewals
          </span>
          <h1 className="font-display text-3xl text-[#111111]">Resident Management</h1>
          <p className="text-[#57534e] text-sm mt-1">
            Track active residents, checked-out residents, room numbers, loyalty renewals, and due
            dates.
          </p>
        </div>

        <div className="flex flex-col sm:flex-row gap-3">
          <button
            type="button"
            onClick={exportCSV}
            title="Export to CSV"
            className="flex items-center justify-center gap-2 px-4 py-2.5 rounded-xl bg-white border border-[#ddd3c6] text-[#111111] font-semibold text-sm hover:bg-[#f7f1ea] transition"
          >
            <Download size={16} /> Export
          </button>
          <div className="relative">
            <div className="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none">
              <Search size={16} className="text-[#57534e]" />
            </div>
            <input
              type="text"
              placeholder="Search residents or room..."
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              className="w-full sm:w-[250px] bg-white border border-[#ddd3c6] rounded-xl pl-10 pr-4 py-2.5 text-sm text-[#1c1917] font-medium focus:outline-none focus:border-[#111111] transition-all placeholder:text-[#5d6a63]/75"
            />
          </div>

          <div className="relative shrink-0">
            <select
              value={statusFilter}
              onChange={(e) => setStatusFilter(e.target.value)}
              className="appearance-none w-full bg-white border border-[#ddd3c6] rounded-xl pl-10 pr-8 py-2.5 text-sm text-[#111111] font-semibold focus:outline-none focus:border-[#111111] transition-all cursor-pointer"
            >
              <option value="ALL">All Status</option>
              <option value="ACTIVE">Active Residents</option>
              <option value="OVERDUE">Overdue</option>
              <option value="MOVED_OUT">Checked Out Residents</option>
              <option value="INACTIVE">Inactive</option>
            </select>
            <div className="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none">
              <Filter size={14} className="text-[#111111]" />
            </div>
          </div>
        </div>
      </div>

      {/* 2-Day Prior Due Date Alerts */}
      {residents.filter(
        (r) => r.status === "ACTIVE" && (isOverdue(r.dueDate) || isDueSoon(r.dueDate))
      ).length > 0 && (
        <div className="bg-amber-50 border border-amber-300 rounded-2xl p-5 mb-8">
          <h3 className="flex items-center gap-2 font-bold text-amber-900 mb-3">
            <AlertTriangle size={18} className="text-amber-700" /> Due Within 2 Days / Overdue
            Renewals
          </h3>
          <div className="space-y-2">
            {residents
              .filter(
                (r) => r.status === "ACTIVE" && (isOverdue(r.dueDate) || isDueSoon(r.dueDate))
              )
              .map((r: any) => (
                <div
                  key={r.id}
                  className="flex flex-wrap items-center justify-between gap-2 text-sm p-3 rounded-xl bg-white border border-amber-200"
                >
                  <span className="text-[#111111] font-semibold">
                    {r.name} — {r.listing?.title}
                    {r.room?.roomNumber ? ` (${r.room.roomNumber})` : ""}
                  </span>
                  <div className="flex items-center gap-3">
                    <span
                      className={
                        isOverdue(r.dueDate)
                          ? "text-red-700 font-bold"
                          : "text-amber-800 font-semibold"
                      }
                    >
                      Due: {new Date(r.dueDate).toLocaleDateString()}{" "}
                      {isOverdue(r.dueDate) ? "(OVERDUE)" : "(Due in ≤ 2 Days)"}
                    </span>
                    <button
                      type="button"
                      onClick={() => openRenewModal(r)}
                      className="px-3 py-1 rounded-full bg-[#111111] text-white font-semibold text-xs hover:bg-[#000000] transition flex items-center gap-1"
                    >
                      <RefreshCw size={12} /> Renew
                    </button>
                  </div>
                </div>
              ))}
          </div>
        </div>
      )}

      {/* Residents Table */}
      <div className="glass overflow-x-auto">
        <table className="w-full text-sm text-left">
          <thead className="bg-[#f7f1ea] text-[#111111] border-b border-[#ddd3c6]">
            <tr>
              <th className="py-3.5 px-5 font-bold">Resident</th>
              <th className="py-3.5 px-5 font-bold">Listing &amp; Room</th>
              <th className="py-3.5 px-5 font-bold">Check-in</th>
              <th className="py-3.5 px-5 font-bold">Due Date</th>
              <th className="py-3.5 px-5 font-bold">Status</th>
              <th className="py-3.5 px-5 font-bold text-right">Actions</th>
            </tr>
          </thead>
          <tbody>
            {loading ? (
              <tr>
                <td colSpan={6} className="py-10 text-center text-[#57534e]">
                  Loading...
                </td>
              </tr>
            ) : filteredResidents.length === 0 ? (
              <tr>
                <td colSpan={6} className="py-12">
                  <div className="text-center flex flex-col items-center">
                    <Search size={32} className="text-[#111111]/20 mb-3" />
                    <p className="text-[#57534e] font-medium">No residents found</p>
                  </div>
                </td>
              </tr>
            ) : (
              filteredResidents.map((r: any) => {
                const renewalsCount = r._count?.renewals || 0;
                const isLoyaltyVip = renewalsCount >= 5;
                const listingRooms = rooms.filter(
                  (rm) =>
                    rm.listingId === r.listingId &&
                    (rm.status === "VACANT" || rm.id === r.roomId)
                );

                return (
                  <tr
                    key={r.id}
                    className="border-b border-[#ddd3c6]/60 hover:bg-[#f7f1ea]/50"
                  >
                    <td className="py-4 px-5">
                      <div className="flex items-center gap-2">
                        <span className="font-semibold text-[#111111]">{r.name}</span>
                        {isLoyaltyVip ? (
                          <span className="inline-flex items-center gap-1 text-[10px] px-2 py-0.5 rounded-full bg-[#ff7a1a] text-[#000000] font-bold">
                            <Award size={10} /> 3% VIP ({renewalsCount}x)
                          </span>
                        ) : renewalsCount > 0 ? (
                          <span className="text-[10px] px-2 py-0.5 rounded-full bg-[#f7f1ea] border border-[#ddd3c6] text-[#57534e] font-semibold">
                            {renewalsCount}/5 renewals
                          </span>
                        ) : null}
                      </div>
                      <span className="text-xs text-[#57534e] font-medium">
                        {r.phone} {r.email ? `· ${r.email}` : ""}
                      </span>
                      <br />
                      <span className="text-xs text-[#5d6a63]">
                        {r.emergencyContact} ({r.emergencyRel})
                      </span>
                    </td>

                    <td className="py-4 px-5 text-[#1c1917] font-medium">
                      <div>
                        {r.listing?.house?.name} — {r.listing?.title}
                      </div>
                      {(r.status === "ACTIVE" || r.status === "OVERDUE") &&
                      listingRooms.length > 0 ? (
                        <div className="mt-1.5 flex items-center gap-1.5">
                          <DoorOpen size={13} className="text-[#111111]" />
                          <select
                            value={r.roomId || ""}
                            onChange={(e) => updateRoomAssignment(r.id, e.target.value)}
                            className="bg-[#f7f1ea] border border-[#ddd3c6] rounded-lg px-2 py-1 text-xs text-[#1c1917] font-semibold"
                          >
                            <option value="">Assign Room...</option>
                            {listingRooms.map((rm) => (
                              <option key={rm.id} value={rm.id}>
                                {rm.roomNumber}
                              </option>
                            ))}
                          </select>
                        </div>
                      ) : r.room?.roomNumber ? (
                        <span className="inline-block mt-1 text-[11px] px-2 py-0.5 rounded-full bg-green-100 border border-green-400 text-green-900 font-bold">
                          {r.room.roomNumber}
                        </span>
                      ) : null}
                    </td>

                    <td className="py-4 px-5 text-[#1c1917]">
                      {new Date(r.checkInDate).toLocaleDateString()}
                    </td>

                    <td className="py-4 px-5">
                      <span
                        className={`font-bold ${
                          isOverdue(r.dueDate)
                            ? "text-red-700"
                            : isDueSoon(r.dueDate)
                            ? "text-amber-700"
                            : "text-[#111111]"
                        }`}
                      >
                        {new Date(r.dueDate).toLocaleDateString()}
                      </span>
                      <br />
                      <span className="text-xs text-[#57534e]">
                        {r.durationCount}{" "}
                        {r.duration === "DAILY"
                          ? "day"
                          : r.duration === "WEEKLY"
                          ? "week"
                          : "month"}
                        {r.durationCount > 1 ? "s" : ""}
                      </span>
                    </td>

                    <td className="py-4 px-5">
                      <span
                        className={`px-2.5 py-1 rounded-full text-xs font-bold ${
                          statusColors[r.status] || ""
                        }`}
                      >
                        {statusLabels[r.status] || r.status}
                      </span>
                    </td>

                    <td className="py-4 px-5 text-right">
                      <div className="flex items-center justify-end gap-1.5">
                        {(r.status === "ACTIVE" || r.status === "OVERDUE") && (
                          <>
                            {(isOverdue(r.dueDate) || isDueSoon(r.dueDate)) && (
                              <div className="flex gap-1.5 mr-2 pr-2 border-r border-[#ddd3c6]">
                                {r.phone && (
                                  <>
                                    <a
                                      href={`https://wa.me/${r.phone.replace(
                                        /\D/g,
                                        ""
                                      )}?text=${encodeURIComponent(
                                        `Hi ${r.name}, this is a gentle reminder from House of Jesse Hostel regarding your stay at ${
                                          r.listing?.title || "our hostel"
                                        }. Your rent is ${
                                          isOverdue(r.dueDate)
                                            ? "*currently OVERDUE*"
                                            : "*DUE SOON*"
                                        } (Due Date: ${new Date(
                                          r.dueDate
                                        ).toDateString()}). Please check in with administration and renew your stay to avoid inconveniences. Thank you!`
                                      )}`}
                                      target="_blank"
                                      rel="noopener noreferrer"
                                      title="WhatsApp Reminder"
                                      className="p-1.5 rounded-lg bg-emerald-50 hover:bg-emerald-100 border border-emerald-300 transition text-emerald-800"
                                    >
                                      <MessageCircle size={15} />
                                    </a>
                                    <a
                                      href={`tel:${r.phone}`}
                                      title="Call Resident"
                                      className="p-1.5 rounded-lg bg-blue-50 hover:bg-blue-100 border border-blue-300 transition text-blue-800"
                                    >
                                      <Phone size={15} />
                                    </a>
                                  </>
                                )}
                                {r.email && (
                                  <a
                                    href={`mailto:${r.email}?subject=${encodeURIComponent(
                                      "Rent Reminder - House of Jesse Hostel"
                                    )}`}
                                    title="Email Reminder"
                                    className="p-1.5 rounded-lg bg-amber-50 hover:bg-amber-100 border border-amber-300 transition text-amber-800"
                                  >
                                    <Mail size={15} />
                                  </a>
                                )}
                              </div>
                            )}
                            <button
                              type="button"
                              onClick={() => openRenewModal(r)}
                              title="Renew / Extend Stay"
                              className="px-3 py-1.5 rounded-full bg-[#111111] text-white font-semibold text-xs hover:bg-[#000000] transition flex items-center gap-1"
                            >
                              <RefreshCw size={13} /> Renew
                            </button>
                            <button
                              type="button"
                              onClick={() => updateStatus(r.id, "MOVED_OUT")}
                              title="Mark Checked Out"
                              className="p-2 rounded-lg hover:bg-red-50 transition"
                            >
                              <MoveOut size={16} className="text-red-700" />
                            </button>
                          </>
                        )}
                        <Link
                          href={`/admin/residents/${r.id}`}
                          title="View History & Receipts"
                          className="p-2 rounded-lg hover:bg-[#f7f1ea] transition"
                        >
                          <FileText size={16} className="text-[#111111]" />
                        </Link>
                      </div>
                    </td>
                  </tr>
                );
              })
            )}
          </tbody>
        </table>
      </div>

      {/* Renew Modal */}
      {renewModal.open && renewModal.resident && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 backdrop-blur-sm p-4">
          <div className="bg-white border border-[#ddd3c6] rounded-2xl shadow-2xl w-full max-w-md p-6 md:p-8 relative text-[#1c1917]">
            <button
              type="button"
              onClick={() => setRenewModal({ open: false, resident: null })}
              className="absolute top-4 right-4 text-[#57534e] hover:text-[#111111] transition"
            >
              <X size={20} />
            </button>

            <h2 className="font-display text-2xl text-[#111111] mb-1">Extend Stay</h2>
            <p className="text-[#57534e] text-sm mb-6">
              Renew stay for{" "}
              <strong className="text-[#111111]">{renewModal.resident.name}</strong>
            </p>

            <div className="bg-[#f7f1ea] border border-[#ddd3c6] rounded-xl p-4 mb-6 space-y-2 text-sm">
              <div className="flex justify-between">
                <span className="text-[#57534e]">Accommodation</span>
                <span className="text-[#1c1917] font-semibold">
                  {renewModal.resident.listing?.title}
                </span>
              </div>
              <div className="flex justify-between">
                <span className="text-[#57534e]">Completed Renewals</span>
                <span
                  className={
                    pricePreview.eligible
                      ? "text-emerald-800 font-bold"
                      : "text-[#1c1917] font-semibold"
                  }
                >
                  {renewModal.resident._count?.renewals || 0} / 5{" "}
                  {pricePreview.eligible && "(3% VIP Eligible!)"}
                </span>
              </div>
              <div className="flex justify-between">
                <span className="text-[#57534e]">Current Due Date</span>
                <span
                  className={`font-bold ${
                    isOverdue(renewModal.resident.dueDate) ? "text-red-700" : "text-[#111111]"
                  }`}
                >
                  {new Date(renewModal.resident.dueDate).toLocaleDateString()}
                </span>
              </div>
            </div>

            <div className="space-y-4 mb-6">
              <div>
                <label className="block text-xs font-bold uppercase tracking-wider text-[#111111] mb-2">
                  Extension Duration
                </label>
                <select
                  value={renewForm.extensionDuration}
                  onChange={(e) =>
                    setRenewForm({ ...renewForm, extensionDuration: e.target.value })
                  }
                  className="w-full bg-[#f7f1ea] border border-[#ddd3c6] rounded-xl px-4 py-3 text-[#1c1917] font-medium focus:outline-none focus:border-[#111111]"
                >
                  <option value="DAILY">Daily</option>
                  <option value="WEEKLY">Weekly</option>
                  <option value="MONTHLY">Monthly</option>
                </select>
              </div>
              <div>
                <label className="block text-xs font-bold uppercase tracking-wider text-[#111111] mb-2">
                  Number of{" "}
                  {renewForm.extensionDuration === "DAILY"
                    ? "Days"
                    : renewForm.extensionDuration === "WEEKLY"
                    ? "Weeks"
                    : "Months"}
                </label>
                <input
                  type="number"
                  min="1"
                  value={renewForm.extensionCount}
                  onChange={(e) => setRenewForm({ ...renewForm, extensionCount: e.target.value })}
                  className="w-full bg-[#f7f1ea] border border-[#ddd3c6] rounded-xl px-4 py-3 text-[#1c1917] font-medium focus:outline-none focus:border-[#111111]"
                />
              </div>
            </div>

            <div className="bg-[#111111] text-white rounded-xl p-4 mb-6 space-y-1.5">
              <div className="flex items-center justify-between">
                <span className="text-sm text-[#e9e2d6] font-medium">New Due Date</span>
                <span className="text-[#ff7a1a] font-bold">{previewNewDueDate()}</span>
              </div>
              <div className="flex items-center justify-between text-sm">
                <span className="text-[#e9e2d6]">Amount Due</span>
                <div className="text-right">
                  {pricePreview.eligible && (
                    <span className="text-xs text-[#ff7a1a] mr-2 font-semibold">
                      (-₦{pricePreview.discount.toLocaleString()} 3% VIP)
                    </span>
                  )}
                  <span className="text-white font-bold">
                    ₦{pricePreview.total.toLocaleString()}
                  </span>
                </div>
              </div>
            </div>

            <div className="flex gap-3">
              <button
                type="button"
                onClick={() => setRenewModal({ open: false, resident: null })}
                className="flex-1 py-3 rounded-full bg-[#f7f1ea] border border-[#ddd3c6] text-[#1c1917] font-semibold text-sm hover:bg-[#ddd3c6]/50 transition"
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={handleRenew}
                disabled={
                  renewing ||
                  renewForm.extensionCount === "" ||
                  Number(renewForm.extensionCount) < 1
                }
                className="flex-1 py-3 rounded-full bg-[#111111] hover:bg-[#000000] text-white font-semibold text-sm disabled:opacity-50 transition-colors flex items-center justify-center gap-2"
              >
                <CheckCircle size={16} /> {renewing ? "Extending..." : "Confirm Extension"}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
