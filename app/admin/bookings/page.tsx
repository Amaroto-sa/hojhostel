"use client";

import { useState, useEffect } from "react";
import { createPortal } from "react-dom";
import { CheckCircle, XCircle, Eye, Search, Download, Award, RefreshCw } from "lucide-react";

export default function AdminBookingsPage() {
  const [bookings, setBookings] = useState<any[]>([]);
  const [rooms, setRooms] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [filter, setFilter] = useState("all");
  const [searchQuery, setSearchQuery] = useState("");
  const [approvalModal, setApprovalModal] = useState({
    isOpen: false,
    bookingId: "",
    listingId: "",
    residentName: "",
    checkInDate: "",
    adminNotes: "",
    roomId: "",
  });

  useEffect(() => {
    fetchData();
  }, []);

  async function fetchData() {
    const [bRes, rRes] = await Promise.all([fetch("/api/bookings"), fetch("/api/rooms")]);
    const bData = await bRes.json();
    const rData = await rRes.json();
    setBookings(Array.isArray(bData) ? bData : []);
    setRooms(Array.isArray(rData) ? rData : []);
    setLoading(false);
  }

  async function updateStatus(id: string, status: string, overrides: any = {}) {
    if (
      status !== "APPROVED" &&
      !window.confirm(`Are you sure you want to mark this booking as ${status}?`)
    )
      return;
    await fetch(`/api/bookings/${id}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ status, ...overrides }),
    });
    fetchData();
  }

  async function updateIdStatus(id: string, idStatus: string) {
    if (!window.confirm(`Mark ID document as ${idStatus}?`)) return;
    await fetch(`/api/bookings/${id}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ idStatus }),
    });
    fetchData();
  }

  function handleApproveSubmit(e: React.FormEvent) {
    e.preventDefault();
    updateStatus(approvalModal.bookingId, "APPROVED", {
      checkInDate: approvalModal.checkInDate,
      adminNotes: approvalModal.adminNotes,
      roomId: approvalModal.roomId || undefined,
    });
    setApprovalModal((prev) => ({ ...prev, isOpen: false }));
  }

  const filtered = bookings.filter((b: any) => {
    const matchesFilter = filter === "all" || b.status === filter;

    const q = searchQuery.toLowerCase();
    const matchesSearch =
      !q ||
      b.residentName?.toLowerCase().includes(q) ||
      b.residentEmail?.toLowerCase().includes(q) ||
      b.user?.email?.toLowerCase().includes(q) ||
      b.residentPhone?.includes(q) ||
      b.referralSource?.toLowerCase().includes(q) ||
      b.listing?.title?.toLowerCase().includes(q) ||
      b.listing?.house?.name?.toLowerCase().includes(q);

    return matchesFilter && matchesSearch;
  });

  function exportCSV() {
    const headers = [
      "Resident Name",
      "Type",
      "Email",
      "Phone",
      "Accommodation",
      "Check In",
      "Duration",
      "Referral Source",
      "Status",
      "Total Price",
    ];
    const rows = filtered.map((b) => [
      `"${(b.residentName || "").replace(/"/g, '""')}"`,
      `"${b.bookingType || "NEW"}"`,
      `"${(b.residentEmail || b.user?.email || "").replace(/"/g, '""')}"`,
      `"${b.residentPhone || ""}"`,
      `"1 Space in [${(b.listing?.title || "").replace(/"/g, '""')}]"`,
      `"${new Date(b.checkInDate).toLocaleDateString()}"`,
      `"${b.durationCount} ${b.duration}"`,
      `"${(b.referralSource || "N/A").replace(/"/g, '""')}"`,
      `"${b.status}"`,
      `"${b.totalPrice || 0}"`,
    ]);
    const csvContent = [headers.join(","), ...rows.map((r) => r.join(","))].join("\n");
    const blob = new Blob([csvContent], { type: "text/csv;charset=utf-8;" });
    const link = document.createElement("a");
    const url = URL.createObjectURL(blob);
    link.setAttribute("href", url);
    link.setAttribute("download", `hoj_bookings_${new Date().toISOString().split("T")[0]}.csv`);
    link.style.visibility = "hidden";
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  }

  const statusColors: Record<string, string> = {
    PENDING: "text-amber-800 bg-amber-50 border border-amber-300",
    APPROVED: "text-emerald-800 bg-emerald-50 border border-emerald-300",
    REJECTED: "text-red-800 bg-red-50 border border-red-300",
    CANCELLED: "text-stone-700 bg-stone-100 border border-stone-300",
    COMPLETED: "text-blue-800 bg-blue-50 border border-blue-300",
  };

  const modalRooms = rooms.filter(
    (r) => r.listingId === approvalModal.listingId && r.status === "VACANT"
  );

  return (
    <div>
      <div className="flex flex-col md:flex-row justify-between items-start md:items-center mb-8 gap-4">
        <div>
          <span className="inline-block text-xs font-bold uppercase tracking-widest text-[#E04600] mb-1">
            Reservations &amp; Renewals
          </span>
          <h1 className="font-display text-3xl text-[#111111]">Booking Management</h1>
          <p className="text-[#57534e] text-sm mt-1">
            Review, approve, or assign room numbers for new bookings and QR renewals.
          </p>
        </div>

        <div className="flex flex-col sm:flex-row items-center gap-3 w-full md:w-auto">
          {filtered.length > 0 && (
            <button
              type="button"
              onClick={exportCSV}
              title="Export to CSV"
              className="shrink-0 flex items-center justify-center gap-2 px-3.5 py-2 rounded-xl bg-white border border-[#ddd3c6] text-[#111111] font-semibold text-sm hover:bg-[#f7f1ea] transition"
            >
              <Download size={16} />
            </button>
          )}

          <div className="relative w-full sm:w-[250px]">
            <div className="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none">
              <Search size={16} className="text-[#57534e]" />
            </div>
            <input
              type="text"
              placeholder="Search bookings..."
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              className="w-full bg-white border border-[#ddd3c6] rounded-xl pl-10 pr-4 py-2 text-sm text-[#1c1917] font-medium focus:outline-none focus:border-[#111111] transition-all placeholder:text-[#6B625A]/75"
            />
          </div>

          <div className="flex gap-2 w-full sm:w-auto overflow-x-auto custom-scrollbar pb-1 sm:pb-0">
            {["all", "PENDING", "APPROVED", "REJECTED", "CANCELLED", "COMPLETED"].map((f) => (
              <button
                type="button"
                key={f}
                onClick={() => setFilter(f)}
                className={`px-4 py-2 rounded-full text-xs font-bold transition whitespace-nowrap ${
                  filter === f
                    ? "bg-[#111111] text-white"
                    : "bg-white text-[#57534e] border border-[#ddd3c6] hover:text-[#111111]"
                }`}
              >
                {f === "all" ? "All" : f.charAt(0) + f.slice(1).toLowerCase()}
              </button>
            ))}
          </div>
        </div>
      </div>

      <div className="space-y-4">
        {loading ? (
          <div className="glass p-10 text-center text-[#57534e]">Loading bookings...</div>
        ) : filtered.length === 0 ? (
          <div className="glass p-12 text-center flex flex-col items-center">
            <Search size={32} className="text-[#111111]/20 mb-3" />
            <p className="text-[#57534e] font-medium">
              No {filter !== "all" ? filter.toLowerCase() : ""} bookings found.
            </p>
          </div>
        ) : (
          filtered.map((booking: any) => (
            <div
              key={booking.id}
              className="glass p-6 hover:border-[#111111]/30 transition"
            >
              <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 mb-4">
                <div>
                  <div className="flex flex-wrap items-center gap-2">
                    <h3 className="font-display font-bold text-lg text-[#111111]">
                      {booking.residentName}
                    </h3>
                    <span className="text-xs font-mono text-[#E04600] font-bold tracking-wider">
                      #{booking.id.substring(booking.id.length - 8).toUpperCase()}
                    </span>
                    {booking.bookingType === "RENEWAL" && (
                      <span className="inline-flex items-center gap-1 text-[10px] px-2.5 py-0.5 rounded-full bg-blue-50 border border-blue-300 text-blue-800 font-bold">
                        <RefreshCw size={10} /> STAY RENEWAL
                      </span>
                    )}
                    {booking.referralSource && (
                      <span className="text-[10px] px-2.5 py-0.5 rounded-full bg-[#f7f1ea] border border-[#ddd3c6] text-[#1c1917] font-semibold">
                        Source: {booking.referralSource}
                      </span>
                    )}
                    {booking.discountApplied > 0 && (
                      <span className="inline-flex items-center gap-1 text-[10px] px-2.5 py-0.5 rounded-full bg-emerald-50 border border-emerald-300 text-emerald-800 font-bold">
                        <Award size={10} /> 3% VIP (-₦{booking.discountApplied.toLocaleString()})
                      </span>
                    )}
                  </div>
                  <p className="text-sm text-[#57534e] mt-0.5 font-medium">
                    {booking.residentEmail || booking.user?.email || "No email"} ·{" "}
                    {booking.residentPhone}
                  </p>
                </div>
                <span
                  className={`px-3 py-1 rounded-full text-xs font-bold self-start ${
                    statusColors[booking.status] || ""
                  }`}
                >
                  {booking.status}
                </span>
              </div>

              <div className="grid grid-cols-2 md:grid-cols-4 gap-4 text-sm mb-4 pb-4 border-b border-[#ddd3c6]">
                <div>
                  <span className="text-[#57534e] text-xs font-bold uppercase block mb-1">
                    Requested Space
                  </span>
                  <span className="text-[#1c1917] font-semibold">
                    1 Space in [{booking.listing?.title}]
                    {booking.room?.roomNumber ? ` · ${booking.room.roomNumber}` : ""}
                  </span>
                </div>
                <div>
                  <span className="text-[#57534e] text-xs font-bold uppercase block mb-1">
                    House
                  </span>
                  <span className="text-[#1c1917] font-semibold">
                    {booking.listing?.house?.name}
                  </span>
                </div>
                <div>
                  <span className="text-[#57534e] text-xs font-bold uppercase block mb-1">
                    Check-in
                  </span>
                  <span className="text-[#1c1917] font-semibold">
                    {new Date(booking.checkInDate).toLocaleDateString()}
                  </span>
                </div>
                <div>
                  <span className="text-[#57534e] text-xs font-bold uppercase block mb-1">
                    Duration
                  </span>
                  <span className="text-[#1c1917] font-semibold">
                    {booking.durationCount} {booking.duration?.toLowerCase()}
                  </span>
                </div>
              </div>

              <div className="grid grid-cols-2 md:grid-cols-4 gap-4 text-sm mb-4">
                <div>
                  <span className="text-[#57534e] text-xs font-bold uppercase block mb-1">
                    Emergency Contact
                  </span>
                  <span className="text-[#1c1917] font-medium">
                    {booking.emergencyContact
                      ? `${booking.emergencyContact} (${booking.emergencyRel || "Contact"})`
                      : "On file from prior stay"}
                  </span>
                </div>
                <div>
                  <span className="text-[#57534e] text-xs font-bold uppercase block mb-1">
                    Address
                  </span>
                  <span className="text-[#1c1917] font-medium">
                    {booking.residentAddress || "Not provided"}
                  </span>
                </div>
                {booking.totalPrice !== null && booking.totalPrice !== undefined && (
                  <div>
                    <span className="text-[#57534e] text-xs font-bold uppercase block mb-1">
                      Est. Total
                    </span>
                    <span className="text-[#111111] font-bold text-base">
                      ₦{booking.totalPrice?.toLocaleString()}
                    </span>
                  </div>
                )}
                <div>
                  <span className="text-[#57534e] text-xs font-bold uppercase block mb-1">
                    ID Document
                  </span>
                  {booking.idDocumentUrl ? (
                    <div className="flex flex-col items-start gap-1">
                      <a
                        href={booking.idDocumentUrl}
                        target="_blank"
                        rel="noreferrer"
                        className="text-[#111111] font-bold hover:text-[#E04600] underline flex items-center gap-1 text-xs mb-1"
                      >
                        <Eye size={12} /> View Document
                      </a>
                      <div className="flex gap-2 items-center">
                        <span
                          className={`text-[10px] font-bold px-2 py-0.5 rounded-full border ${
                            booking.idStatus === "APPROVED"
                              ? "bg-emerald-50 text-emerald-800 border-emerald-300"
                              : booking.idStatus === "REJECTED"
                              ? "bg-red-50 text-red-800 border-red-300"
                              : "bg-amber-50 text-amber-800 border-amber-300"
                          }`}
                        >
                          {booking.idStatus}
                        </span>
                        {booking.idStatus === "PENDING" && (
                          <div className="flex gap-1">
                            <button
                              type="button"
                              onClick={() => updateIdStatus(booking.id, "APPROVED")}
                              className="text-[10px] text-white bg-emerald-700 hover:bg-emerald-800 px-2 py-0.5 rounded font-semibold transition"
                            >
                              Accept
                            </button>
                            <button
                              type="button"
                              onClick={() => updateIdStatus(booking.id, "REJECTED")}
                              className="text-[10px] text-white bg-red-700 hover:bg-red-800 px-2 py-0.5 rounded font-semibold transition"
                            >
                              Reject
                            </button>
                          </div>
                        )}
                      </div>
                    </div>
                  ) : (
                    <span className="text-[#57534e] italic text-xs">Not uploaded</span>
                  )}
                </div>
              </div>

              {booking.notes && (
                <div className="text-sm mb-4 p-3.5 rounded-xl bg-[#f7f1ea] border border-[#ddd3c6]">
                  <span className="text-[#111111] font-bold">Notes: </span>
                  <span className="text-[#1c1917]">{booking.notes}</span>
                </div>
              )}

              {booking.status === "PENDING" && (
                <div className="flex gap-3">
                  <button
                    type="button"
                    onClick={() =>
                      setApprovalModal({
                        isOpen: true,
                        bookingId: booking.id,
                        listingId: booking.listingId,
                        residentName: booking.residentName,
                        checkInDate: new Date(booking.checkInDate).toISOString().split("T")[0],
                        adminNotes: "",
                        roomId: booking.roomId || "",
                      })
                    }
                    className="flex items-center gap-2 px-5 py-2.5 rounded-full bg-[#111111] text-white text-sm font-semibold hover:bg-[#000000] transition"
                  >
                    <CheckCircle size={16} /> Approve
                  </button>
                  <button
                    type="button"
                    onClick={() => updateStatus(booking.id, "REJECTED")}
                    className="flex items-center gap-2 px-5 py-2.5 rounded-full bg-red-50 text-red-800 text-sm font-bold border border-red-300 hover:bg-red-100 transition"
                  >
                    <XCircle size={16} /> Reject
                  </button>
                </div>
              )}
              {booking.status === "APPROVED" && (
                <div className="flex gap-3">
                  <button
                    type="button"
                    onClick={() => updateStatus(booking.id, "COMPLETED")}
                    className="flex items-center gap-2 px-5 py-2.5 rounded-full bg-[#111111] text-white text-sm font-semibold hover:bg-[#000000] transition"
                  >
                    <CheckCircle size={16} /> Mark Completed
                  </button>
                  <button
                    type="button"
                    onClick={() => updateStatus(booking.id, "CANCELLED")}
                    className="flex items-center gap-2 px-5 py-2.5 rounded-full bg-[#f7f1ea] text-[#57534e] text-sm font-bold border border-[#ddd3c6] hover:bg-[#ddd3c6]/50 transition"
                  >
                    <XCircle size={16} /> Cancel
                  </button>
                </div>
              )}
            </div>
          ))
        )}
      </div>

      {approvalModal.isOpen &&
        typeof window !== "undefined" &&
        createPortal(
          <div className="fixed inset-0 z-[9999] flex items-start pt-[12vh] justify-center bg-black/60 backdrop-blur-sm p-4 overflow-y-auto">
            <div className="bg-white border border-[#ddd3c6] p-6 md:p-8 rounded-2xl w-full max-w-md shadow-2xl mb-10 text-[#1c1917]">
              <h2 className="text-2xl font-display text-[#111111] mb-2">Approve Booking</h2>
              <p className="text-[#57534e] text-sm mb-6">
                Review details for{" "}
                <strong className="text-[#111111]">{approvalModal.residentName}</strong>.
              </p>

              <form onSubmit={handleApproveSubmit} className="space-y-4">
                <div>
                  <label className="block text-xs font-bold uppercase tracking-wider text-[#111111] mb-1.5">
                    Confirmed Check-In Date
                  </label>
                  <input
                    type="date"
                    value={approvalModal.checkInDate}
                    onChange={(e) =>
                      setApprovalModal({ ...approvalModal, checkInDate: e.target.value })
                    }
                    required
                    className="w-full bg-[#f7f1ea] border border-[#ddd3c6] rounded-xl px-4 py-3 text-[#1c1917] font-medium focus:outline-none focus:border-[#111111]"
                  />
                </div>

                {modalRooms.length > 0 && (
                  <div>
                    <label className="block text-xs font-bold uppercase tracking-wider text-[#111111] mb-1.5">
                      Assign Vacant Room Number (Optional)
                    </label>
                    <select
                      value={approvalModal.roomId}
                      onChange={(e) =>
                        setApprovalModal({ ...approvalModal, roomId: e.target.value })
                      }
                      className="w-full bg-[#f7f1ea] border border-[#ddd3c6] rounded-xl px-4 py-3 text-[#1c1917] font-medium focus:outline-none focus:border-[#111111]"
                    >
                      <option value="">Assign Later</option>
                      {modalRooms.map((r) => (
                        <option key={r.id} value={r.id}>
                          {r.roomNumber} {r.label ? `(${r.label})` : ""}
                        </option>
                      ))}
                    </select>
                  </div>
                )}

                <div>
                  <label className="block text-xs font-bold uppercase tracking-wider text-[#111111] mb-1.5">
                    Admin Notes (Optional)
                  </label>
                  <textarea
                    value={approvalModal.adminNotes}
                    onChange={(e) =>
                      setApprovalModal({ ...approvalModal, adminNotes: e.target.value })
                    }
                    placeholder="Will be appended to booking notes..."
                    className="w-full bg-[#f7f1ea] border border-[#ddd3c6] rounded-xl px-4 py-3 text-[#1c1917] font-medium focus:outline-none focus:border-[#111111] min-h-[100px] resize-none"
                  />
                </div>

                <div className="flex gap-3 mt-6">
                  <button
                    type="button"
                    onClick={() => setApprovalModal((prev) => ({ ...prev, isOpen: false }))}
                    className="flex-1 px-4 py-3 rounded-full bg-[#f7f1ea] border border-[#ddd3c6] text-[#1c1917] font-semibold hover:bg-[#ddd3c6]/50 transition"
                  >
                    Cancel
                  </button>
                  <button
                    type="submit"
                    className="flex-1 px-4 py-3 rounded-full bg-[#111111] text-white font-semibold hover:bg-[#000000] transition shadow-sm"
                  >
                    Confirm Approval
                  </button>
                </div>
              </form>
            </div>
          </div>,
          document.body
        )}
    </div>
  );
}
