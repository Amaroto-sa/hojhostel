"use client";

import { useState, useEffect } from "react";
import { Plus, Edit, Trash2, Eye, EyeOff, Star, DoorOpen, Wrench, UserPlus, Check, X } from "lucide-react";

export default function AdminListingsPage() {
  const [listings, setListings] = useState<any[]>([]);
  const [houses, setHouses] = useState<any[]>([]);
  const [rooms, setRooms] = useState<any[]>([]);
  const [residents, setResidents] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [showForm, setShowForm] = useState(false);
  const [showHouseForm, setShowHouseForm] = useState(false);
  const [showRoomForm, setShowRoomForm] = useState(false);

  const [activeTab, setActiveTab] = useState<"listings" | "houses" | "rooms">("listings");

  const [editingId, setEditingId] = useState<string | null>(null);
  const [editingHouseId, setEditingHouseId] = useState<string | null>(null);
  const [editingRoom, setEditingRoom] = useState<{ id: string; roomNumber: string; label: string } | null>(null);
  const [assigningRoomId, setAssigningRoomId] = useState<string | null>(null);

  const [form, setForm] = useState<any>({
    houseId: "", title: "", type: "BED_SPACE", price: "", capacity: "",
    description: "", isFeatured: false, isPublished: true,
  });

  const [houseForm, setHouseForm] = useState({
    name: "", location: "", address: "", description: "", isActive: true,
  });

  const [roomForm, setRoomForm] = useState({
    listingId: "",
    mode: "bulk" as "bulk" | "single",
    roomNumber: "",
    label: "",
    prefix: "Room",
    startNumber: 1,
    bulkCount: 4,
  });

  useEffect(() => {
    fetchData();
  }, []);

  async function fetchData() {
    const [listingsRes, housesRes, roomsRes, residentsRes] = await Promise.all([
      fetch("/api/listings"),
      fetch("/api/houses"),
      fetch("/api/rooms"),
      fetch("/api/residents"),
    ]);
    const [lData, hData, rData, resData] = await Promise.all([
      listingsRes.json(),
      housesRes.json(),
      roomsRes.json(),
      residentsRes.json(),
    ]);
    setListings(Array.isArray(lData) ? lData : []);
    setHouses(Array.isArray(hData) ? hData : []);
    setRooms(Array.isArray(rData) ? rData : []);
    setResidents(Array.isArray(resData) ? resData : []);
    setLoading(false);
  }

  async function handleSave() {
    const payload = {
      ...form,
      price: Number(form.price) || 0,
      capacity: Number(form.capacity) || 1,
    };
    const url = editingId ? `/api/listings/${editingId}` : "/api/listings";
    const method = editingId ? "PATCH" : "POST";

    await fetch(url, {
      method,
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(payload),
    });

    setShowForm(false);
    setEditingId(null);
    setForm({ houseId: "", title: "", type: "BED_SPACE", price: "", capacity: "", description: "", isFeatured: false, isPublished: true });
    fetchData();
  }

  async function handleDelete(id: string) {
    if (!confirm("Are you sure you want to delete this listing?")) return;
    await fetch(`/api/listings/${id}`, { method: "DELETE" });
    fetchData();
  }

  async function toggleStatus(id: string, field: string, currentValue: any) {
    await fetch(`/api/listings/${id}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ [field]: !currentValue }),
    });
    fetchData();
  }

  function startEdit(listing: any) {
    setForm({
      houseId: listing.houseId, title: listing.title, type: listing.type,
      price: listing.price, capacity: listing.capacity, description: listing.description || "",
      isFeatured: listing.isFeatured, isPublished: listing.isPublished,
    });
    setEditingId(listing.id);
    setShowForm(true);
  }

  async function handleSaveHouse() {
    const url = editingHouseId ? `/api/houses/${editingHouseId}` : "/api/houses";
    const method = editingHouseId ? "PATCH" : "POST";

    await fetch(url, {
      method,
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(houseForm),
    });

    setShowHouseForm(false);
    setEditingHouseId(null);
    setHouseForm({ name: "", location: "", address: "", description: "", isActive: true });
    fetchData();
  }

  async function handleDeleteHouse(id: string) {
    if (!confirm("Are you sure? This will delete the house AND all its associated listings and bookings!")) return;
    await fetch(`/api/houses/${id}`, { method: "DELETE" });
    fetchData();
  }

  function startEditHouse(house: any) {
    setHouseForm({
      name: house.name, location: house.location, address: house.address || "",
      description: house.description || "", isActive: house.isActive,
    });
    setEditingHouseId(house.id);
    setShowHouseForm(true);
  }

  async function handleCreateRooms(e: React.FormEvent) {
    e.preventDefault();
    const res = await fetch("/api/rooms", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(
        roomForm.mode === "bulk"
          ? {
              listingId: roomForm.listingId,
              prefix: roomForm.prefix,
              startNumber: Number(roomForm.startNumber) || 1,
              bulkCount: Number(roomForm.bulkCount) || 1,
              label: roomForm.label,
            }
          : {
              listingId: roomForm.listingId,
              roomNumber: roomForm.roomNumber,
              label: roomForm.label,
            }
      ),
    });
    if (!res.ok) {
      const data = await res.json();
      alert(data.error || "Failed to add rooms");
      return;
    }
    setShowRoomForm(false);
    setRoomForm({ ...roomForm, roomNumber: "", label: "" });
    fetchData();
  }

  async function handleSaveRoomLabel() {
    if (!editingRoom) return;
    await fetch(`/api/rooms/${editingRoom.id}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ roomNumber: editingRoom.roomNumber, label: editingRoom.label }),
    });
    setEditingRoom(null);
    fetchData();
  }

  async function handleAssignResident(roomId: string, residentId: string) {
    await fetch(`/api/rooms/${roomId}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ residentId: residentId || null }),
    });
    setAssigningRoomId(null);
    fetchData();
  }

  async function handleToggleMaintenance(room: any) {
    const nextStatus = room.status === "MAINTENANCE" ? "VACANT" : "MAINTENANCE";
    await fetch(`/api/rooms/${room.id}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ status: nextStatus }),
    });
    fetchData();
  }

  async function handleDeleteRoom(id: string) {
    if (!confirm("Delete this room number label?")) return;
    await fetch(`/api/rooms/${id}`, { method: "DELETE" });
    fetchData();
  }

  const statusColors: Record<string, string> = {
    AVAILABLE: "text-green-400 bg-green-500/10",
    LIMITED: "text-yellow-400 bg-yellow-500/10",
    OCCUPIED: "text-red-400 bg-red-500/10",
    MAINTENANCE: "text-gray-400 bg-gray-500/10",
  };

  const occupiedRoomsCount = rooms.filter((r) => r.status === "OCCUPIED").length;
  const vacantRoomsCount = rooms.filter((r) => r.status === "VACANT").length;
  const activeResidents = residents.filter((r) => r.status === "ACTIVE" || r.status === "OVERDUE");

  return (
    <div>
      <div className="flex flex-col md:flex-row justify-between items-start md:items-center mb-8 gap-4">
        <div>
          <h1 className="font-display text-3xl text-white">Listings, Houses &amp; Room Map</h1>
          <p className="text-[#b1b1ba] text-sm mt-1">
            Manage properties, listings, and labeled room numbers (Green = Occupied, Red = Vacant).
          </p>
        </div>
        <div className="flex bg-[rgba(255,255,255,0.05)] border border-[rgba(255,255,255,0.08)] rounded-full p-1">
          <button
            onClick={() => setActiveTab("houses")}
            className={`px-4 py-2 rounded-full text-sm font-bold transition ${
              activeTab === "houses" ? "bg-[#ff7a1a] text-[#111]" : "text-[#b1b1ba] hover:text-white"
            }`}
          >
            Houses
          </button>
          <button
            onClick={() => setActiveTab("listings")}
            className={`px-4 py-2 rounded-full text-sm font-bold transition ${
              activeTab === "listings" ? "bg-[#ff7a1a] text-[#111]" : "text-[#b1b1ba] hover:text-white"
            }`}
          >
            Listings
          </button>
          <button
            onClick={() => setActiveTab("rooms")}
            className={`px-4 py-2 rounded-full text-sm font-bold transition flex items-center gap-1.5 ${
              activeTab === "rooms" ? "bg-[#ff7a1a] text-[#111]" : "text-[#b1b1ba] hover:text-white"
            }`}
          >
            <DoorOpen size={15} /> Room Map ({rooms.length})
          </button>
        </div>
        <button
          onClick={() => {
            if (activeTab === "listings") {
              setShowForm(true);
              setEditingId(null);
            } else if (activeTab === "houses") {
              setShowHouseForm(true);
              setEditingHouseId(null);
            } else {
              setRoomForm((prev) => ({
                ...prev,
                listingId: prev.listingId || listings[0]?.id || "",
              }));
              setShowRoomForm(true);
            }
          }}
          className="flex items-center gap-2 px-5 py-2.5 rounded-full bg-gradient-to-br from-[#ff7a1a] to-[#ff9f5a] text-[#111] font-bold text-sm"
        >
          <Plus size={16} />{" "}
          {activeTab === "listings"
            ? "New Listing"
            : activeTab === "houses"
            ? "New House"
            : "Add / Label Rooms"}
        </button>
      </div>

      {/* Create/Edit Listing Form */}
      {showForm && (
        <div className="glass p-6 mb-8 border-[#ff7a1a]/20">
          <h2 className="font-display text-xl mb-4 text-white">{editingId ? "Edit Listing" : "Create New Listing"}</h2>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-5 mb-5">
            <div>
              <label className="block text-sm font-medium mb-2 text-gray-300">House / Location *</label>
              <select value={form.houseId} onChange={(e) => setForm({ ...form, houseId: e.target.value })}
                className="w-full bg-[rgba(255,255,255,0.06)] border border-[rgba(255,255,255,0.1)] rounded-xl px-4 py-3 text-white focus:outline-none focus:border-[#ff7a1a]">
                <option value="" className="bg-[#121216] text-white">Select house</option>
                {houses.map((h: any) => <option key={h.id} value={h.id} className="bg-[#121216] text-white">{h.name} — {h.location}</option>)}
              </select>
            </div>
            <div>
              <label className="block text-sm font-medium mb-2 text-gray-300">Title *</label>
              <input type="text" value={form.title} onChange={(e) => setForm({ ...form, title: e.target.value })}
                placeholder="e.g. 7 Bed Spaces" className="w-full bg-[rgba(255,255,255,0.06)] border border-[rgba(255,255,255,0.1)] rounded-xl px-4 py-3 text-white focus:outline-none focus:border-[#ff7a1a]" />
            </div>
            <div>
              <label className="block text-sm font-medium mb-2 text-gray-300">Type *</label>
              <select value={form.type} onChange={(e) => setForm({ ...form, type: e.target.value })}
                className="w-full bg-[rgba(255,255,255,0.06)] border border-[rgba(255,255,255,0.1)] rounded-xl px-4 py-3 text-white focus:outline-none focus:border-[#ff7a1a]">
                <option value="BED_SPACE" className="bg-[#121216] text-white">Bed Space</option>
                <option value="SINGLE_ROOM" className="bg-[#121216] text-white">Single Room</option>
                <option value="PREMIUM_SINGLE_ROOM" className="bg-[#121216] text-white">Premium Single Room</option>
                <option value="APARTMENT" className="bg-[#121216] text-white">Apartment</option>
              </select>
            </div>
            <div>
              <label className="block text-sm font-medium mb-2 text-gray-300">Price (₦ / week) *</label>
              <input type="number" value={form.price} onChange={(e) => setForm({ ...form, price: e.target.value })}
                className="w-full bg-[rgba(255,255,255,0.06)] border border-[rgba(255,255,255,0.1)] rounded-xl px-4 py-3 text-white focus:outline-none focus:border-[#ff7a1a]" />
            </div>
            <div>
              <label className="block text-sm font-medium mb-2 text-gray-300">Capacity *</label>
              <input type="number" value={form.capacity} onChange={(e) => setForm({ ...form, capacity: e.target.value })} min="1"
                className="w-full bg-[rgba(255,255,255,0.06)] border border-[rgba(255,255,255,0.1)] rounded-xl px-4 py-3 text-white focus:outline-none focus:border-[#ff7a1a]" />
            </div>
            <div>
              <label className="block text-sm font-medium mb-2 text-gray-300">Description</label>
              <input type="text" value={form.description} onChange={(e) => setForm({ ...form, description: e.target.value })}
                className="w-full bg-[rgba(255,255,255,0.06)] border border-[rgba(255,255,255,0.1)] rounded-xl px-4 py-3 text-white focus:outline-none focus:border-[#ff7a1a]" />
            </div>
          </div>
          <div className="flex items-center gap-6 mb-6">
            <label className="flex items-center gap-2 text-sm text-gray-300 cursor-pointer">
              <input type="checkbox" checked={form.isFeatured} onChange={(e) => setForm({ ...form, isFeatured: e.target.checked })} className="accent-[#ff7a1a]" />
              Mark as Featured
            </label>
            <label className="flex items-center gap-2 text-sm text-gray-300 cursor-pointer">
              <input type="checkbox" checked={form.isPublished} onChange={(e) => setForm({ ...form, isPublished: e.target.checked })} className="accent-[#ff7a1a]" />
              Published (visible on site)
            </label>
          </div>
          <div className="flex gap-3">
            <button onClick={handleSave} className="px-6 py-2.5 rounded-full bg-gradient-to-br from-[#ff7a1a] to-[#ff9f5a] text-[#111] font-bold text-sm">
              {editingId ? "Save Changes" : "Create Listing"}
            </button>
            <button onClick={() => { setShowForm(false); setEditingId(null); }} className="px-6 py-2.5 rounded-full bg-[rgba(255,255,255,0.05)] border border-[rgba(255,255,255,0.1)] text-white font-bold text-sm">
              Cancel
            </button>
          </div>
        </div>
      )}

      {/* House Management */}
      {activeTab === "houses" && (
        <div className="space-y-6">
          {showHouseForm && (
            <div className="glass p-6 border-[#ff7a1a]/20">
              <h2 className="font-display text-xl mb-4 text-white">{editingHouseId ? "Edit House" : "Create New House"}</h2>
              <div className="grid grid-cols-1 md:grid-cols-2 gap-5 mb-5">
                <div>
                  <label className="block text-sm font-medium mb-2 text-gray-300">House Name *</label>
                  <input type="text" value={houseForm.name} onChange={(e) => setHouseForm({ ...houseForm, name: e.target.value })}
                    placeholder="e.g. Royal Villa" className="w-full bg-[rgba(255,255,255,0.06)] border border-[rgba(255,255,255,0.1)] rounded-xl px-4 py-3 text-white focus:outline-none focus:border-[#ff7a1a]" />
                </div>
                <div>
                  <label className="block text-sm font-medium mb-2 text-gray-300">Location Label *</label>
                  <input type="text" value={houseForm.location} onChange={(e) => setHouseForm({ ...houseForm, location: e.target.value })}
                    placeholder="e.g. Ajah" className="w-full bg-[rgba(255,255,255,0.06)] border border-[rgba(255,255,255,0.1)] rounded-xl px-4 py-3 text-white focus:outline-none focus:border-[#ff7a1a]" />
                </div>
                <div>
                  <label className="block text-sm font-medium mb-2 text-gray-300">Full Address</label>
                  <input type="text" value={houseForm.address} onChange={(e) => setHouseForm({ ...houseForm, address: e.target.value })}
                    className="w-full bg-[rgba(255,255,255,0.06)] border border-[rgba(255,255,255,0.1)] rounded-xl px-4 py-3 text-white focus:outline-none focus:border-[#ff7a1a]" />
                </div>
                <div>
                  <label className="block text-sm font-medium mb-2 text-gray-300">Description</label>
                  <input type="text" value={houseForm.description} onChange={(e) => setHouseForm({ ...houseForm, description: e.target.value })}
                    className="w-full bg-[rgba(255,255,255,0.06)] border border-[rgba(255,255,255,0.1)] rounded-xl px-4 py-3 text-white focus:outline-none focus:border-[#ff7a1a]" />
                </div>
              </div>
              <div className="flex items-center gap-6 mb-6">
                <label className="flex items-center gap-2 text-sm text-gray-300 cursor-pointer">
                  <input type="checkbox" checked={houseForm.isActive} onChange={(e) => setHouseForm({ ...houseForm, isActive: e.target.checked })} className="accent-[#ff7a1a]" />
                  Active / Open for bookings
                </label>
              </div>
              <div className="flex gap-3">
                <button onClick={handleSaveHouse} className="px-6 py-2.5 rounded-full bg-gradient-to-br from-[#ff7a1a] to-[#ff9f5a] text-[#111] font-bold text-sm">
                  {editingHouseId ? "Save Changes" : "Create House"}
                </button>
                <button onClick={() => { setShowHouseForm(false); setEditingHouseId(null); }} className="px-6 py-2.5 rounded-full bg-[rgba(255,255,255,0.05)] border border-[rgba(255,255,255,0.1)] text-white font-bold text-sm">
                  Cancel
                </button>
              </div>
            </div>
          )}

          <div className="grid grid-cols-1 md:grid-cols-3 gap-5">
            {loading ? (
              <div className="text-gray-500 text-center col-span-3">Loading...</div>
            ) : houses.length === 0 ? (
              <div className="glass p-10 text-center text-gray-500 rounded-2xl col-span-3">No houses created yet. Create a house to add listings.</div>
            ) : (
              houses.map((h: any) => (
                <div key={h.id} className="glass p-5 flex flex-col items-start gap-2 relative">
                  <h3 className="font-bold text-lg text-white">{h.name}</h3>
                  <p className="text-[#b1b1ba] text-sm">{h.location}</p>
                  <div className="text-xs text-gray-500 mb-2">
                    {h.listings?.length || 0} Listings inside
                  </div>
                  <div className="flex gap-2 mt-auto w-full pt-4 border-t border-[rgba(255,255,255,0.05)]">
                    <button onClick={() => startEditHouse(h)} className="flex-1 px-3 py-2 bg-[rgba(255,255,255,0.05)] hover:bg-[rgba(255,255,255,0.1)] rounded-xl text-sm font-medium text-white transition flex items-center justify-center gap-2"><Edit size={14} /> Edit</button>
                    <button onClick={() => handleDeleteHouse(h.id)} className="px-3 py-2 bg-red-500/10 hover:bg-red-500/20 rounded-xl text-red-500 font-medium transition flex items-center justify-center"><Trash2 size={14} /></button>
                  </div>
                </div>
              ))
            )}
          </div>
        </div>
      )}

      {/* Listings Table */}
      {activeTab === "listings" && (
        <div className="glass overflow-hidden">
          <table className="w-full text-sm text-left">
            <thead className="bg-[#121216] text-[#b1b1ba] border-b border-[rgba(255,255,255,0.08)]">
              <tr>
                <th className="py-3 px-5 font-medium">Listing</th>
                <th className="py-3 px-5 font-medium">House</th>
                <th className="py-3 px-5 font-medium">Price</th>
                <th className="py-3 px-5 font-medium">Capacity</th>
                <th className="py-3 px-5 font-medium">Status</th>
                <th className="py-3 px-5 font-medium text-right">Actions</th>
              </tr>
            </thead>
            <tbody>
              {loading ? (
                <tr><td colSpan={6} className="py-10 text-center text-gray-500">Loading...</td></tr>
              ) : listings.length === 0 ? (
                <tr><td colSpan={6} className="py-10 text-center text-gray-500">No listings yet. Create your first listing above.</td></tr>
              ) : (
                listings.map((l: any) => (
                  <tr key={l.id} className="border-b border-[rgba(255,255,255,0.05)] hover:bg-[rgba(255,255,255,0.02)]">
                    <td className="py-4 px-5">
                      <div className="flex items-center gap-2">
                        {l.isFeatured && <Star size={14} className="text-[#ff7a1a]" />}
                        <span className="font-medium text-white">{l.title}</span>
                      </div>
                      <span className="text-xs text-gray-500">{l.type.replace(/_/g, " ")}</span>
                    </td>
                    <td className="py-4 px-5 text-[#b1b1ba]">{l.house?.name}</td>
                    <td className="py-4 px-5 text-[#ff7a1a] font-semibold">₦{l.price?.toLocaleString()}/wk</td>
                    <td className="py-4 px-5 text-[#b1b1ba]">
                      <div>{l.occupied}/{l.capacity}</div>
                      {Array.isArray(l.rooms) && l.rooms.length > 0 && (
                        <div className="flex items-center gap-1.5 mt-1 text-[11px]">
                          <span className="px-1.5 py-0.5 rounded bg-green-500/15 text-green-400 border border-green-500/30 font-bold">
                            {l.rooms.filter((r: any) => r.status === "OCCUPIED").length} Occupied
                          </span>
                          <span className="px-1.5 py-0.5 rounded bg-red-500/15 text-red-400 border border-red-500/30 font-bold">
                            {l.rooms.filter((r: any) => r.status === "VACANT").length} Vacant
                          </span>
                        </div>
                      )}
                    </td>
                    <td className="py-4 px-5">
                      <span className={`px-2 py-1 rounded-full text-xs font-bold ${statusColors[l.status]}`}>{l.status}</span>
                    </td>
                    <td className="py-4 px-5 text-right">
                      <div className="flex items-center justify-end gap-2">
                        <button onClick={() => toggleStatus(l.id, "isPublished", l.isPublished)} className="p-2 rounded-lg hover:bg-[rgba(255,255,255,0.05)]" title={l.isPublished ? "Unpublish" : "Publish"}>
                          {l.isPublished ? <Eye size={16} className="text-green-400" /> : <EyeOff size={16} className="text-gray-500" />}
                        </button>
                        <button onClick={() => startEdit(l)} className="p-2 rounded-lg hover:bg-[rgba(255,255,255,0.05)]"><Edit size={16} className="text-[#b1b1ba]" /></button>
                        <button onClick={() => handleDelete(l.id)} className="p-2 rounded-lg hover:bg-red-500/10"><Trash2 size={16} className="text-red-400" /></button>
                      </div>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      )}

      {/* Room Map & Labeling Tab (Green = Occupied, Red = Vacant) */}
      {activeTab === "rooms" && (
        <div className="space-y-6">
          {/* Legend & Summary */}
          <div className="glass p-5 flex flex-wrap items-center justify-between gap-4">
            <div className="flex flex-wrap items-center gap-4 text-sm">
              <span className="inline-flex items-center gap-2 px-3 py-1.5 rounded-full bg-green-500/15 border border-green-500/30 text-green-400 font-bold">
                <span className="w-2.5 h-2.5 rounded-full bg-green-400"></span>
                Occupied: {occupiedRoomsCount}
              </span>
              <span className="inline-flex items-center gap-2 px-3 py-1.5 rounded-full bg-red-500/15 border border-red-500/30 text-red-400 font-bold">
                <span className="w-2.5 h-2.5 rounded-full bg-red-400"></span>
                Vacant: {vacantRoomsCount}
              </span>
              <span className="text-xs text-[#b1b1ba]">
                Green room numbers are occupied; Red room numbers are vacant.
              </span>
            </div>
          </div>

          {showRoomForm && (
            <form onSubmit={handleCreateRooms} className="glass p-6 border-[#ff7a1a]/20 space-y-5">
              <div className="flex items-center justify-between">
                <h2 className="font-display text-xl text-white">Add &amp; Label Room Numbers</h2>
                <button type="button" onClick={() => setShowRoomForm(false)} className="text-gray-400 hover:text-white">
                  <X size={18} />
                </button>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div>
                  <label className="block text-sm text-gray-300 mb-1.5">Listing *</label>
                  <select
                    required
                    value={roomForm.listingId}
                    onChange={(e) => setRoomForm({ ...roomForm, listingId: e.target.value })}
                    className="w-full bg-[#0a0a0c] border border-white/10 rounded-xl px-4 py-3 text-white text-sm"
                  >
                    <option value="">Select listing</option>
                    {listings.map((l) => (
                      <option key={l.id} value={l.id}>
                        {l.house?.name} — {l.title}
                      </option>
                    ))}
                  </select>
                </div>

                <div>
                  <label className="block text-sm text-gray-300 mb-1.5">Creation Mode</label>
                  <div className="grid grid-cols-2 gap-2">
                    <button
                      type="button"
                      onClick={() => setRoomForm({ ...roomForm, mode: "bulk" })}
                      className={`py-2.5 rounded-xl border text-xs font-bold ${
                        roomForm.mode === "bulk"
                          ? "bg-[#ff7a1a]/15 border-[#ff7a1a] text-[#ff7a1a]"
                          : "bg-white/5 border-white/10 text-[#b1b1ba]"
                      }`}
                    >
                      Bulk Generate (e.g. Room 1–7)
                    </button>
                    <button
                      type="button"
                      onClick={() => setRoomForm({ ...roomForm, mode: "single" })}
                      className={`py-2.5 rounded-xl border text-xs font-bold ${
                        roomForm.mode === "single"
                          ? "bg-[#ff7a1a]/15 border-[#ff7a1a] text-[#ff7a1a]"
                          : "bg-white/5 border-white/10 text-[#b1b1ba]"
                      }`}
                    >
                      Single Room Label
                    </button>
                  </div>
                </div>
              </div>

              {roomForm.mode === "bulk" ? (
                <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                  <div>
                    <label className="block text-xs text-gray-400 mb-1">Prefix (e.g. Room or Bed)</label>
                    <input
                      type="text"
                      value={roomForm.prefix}
                      onChange={(e) => setRoomForm({ ...roomForm, prefix: e.target.value })}
                      className="w-full bg-white/5 border border-white/10 rounded-xl px-4 py-2.5 text-white text-sm"
                    />
                  </div>
                  <div>
                    <label className="block text-xs text-gray-400 mb-1">Start Number</label>
                    <input
                      type="number"
                      min="1"
                      value={roomForm.startNumber}
                      onChange={(e) => setRoomForm({ ...roomForm, startNumber: Number(e.target.value) })}
                      className="w-full bg-white/5 border border-white/10 rounded-xl px-4 py-2.5 text-white text-sm"
                    />
                  </div>
                  <div>
                    <label className="block text-xs text-gray-400 mb-1">How Many Rooms/Beds</label>
                    <input
                      type="number"
                      min="1"
                      max="50"
                      value={roomForm.bulkCount}
                      onChange={(e) => setRoomForm({ ...roomForm, bulkCount: Number(e.target.value) })}
                      className="w-full bg-white/5 border border-white/10 rounded-xl px-4 py-2.5 text-white text-sm"
                    />
                  </div>
                </div>
              ) : (
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <div>
                    <label className="block text-xs text-gray-400 mb-1">Room / Bed Number *</label>
                    <input
                      type="text"
                      required
                      placeholder="e.g. Room 101 or Bed A1"
                      value={roomForm.roomNumber}
                      onChange={(e) => setRoomForm({ ...roomForm, roomNumber: e.target.value })}
                      className="w-full bg-white/5 border border-white/10 rounded-xl px-4 py-2.5 text-white text-sm"
                    />
                  </div>
                  <div>
                    <label className="block text-xs text-gray-400 mb-1">Label / Wing Note (Optional)</label>
                    <input
                      type="text"
                      placeholder="e.g. Ground Floor, Window Bed"
                      value={roomForm.label}
                      onChange={(e) => setRoomForm({ ...roomForm, label: e.target.value })}
                      className="w-full bg-white/5 border border-white/10 rounded-xl px-4 py-2.5 text-white text-sm"
                    />
                  </div>
                </div>
              )}

              <div className="flex gap-3">
                <button type="submit" className="px-6 py-2.5 rounded-full bg-[#ff7a1a] text-[#111] font-bold text-sm">
                  Create Room Labels
                </button>
              </div>
            </form>
          )}

          {listings.map((l: any) => {
            const listingRooms = rooms.filter((r) => r.listingId === l.id);
            return (
              <div key={l.id} className="glass p-6 space-y-4">
                <div className="flex flex-wrap items-center justify-between gap-3 border-b border-white/10 pb-3">
                  <div>
                    <h3 className="font-display text-xl text-white">
                      {l.house?.name} — {l.title}
                    </h3>
                    <p className="text-xs text-[#b1b1ba]">
                      {listingRooms.length} labeled units · {listingRooms.filter((r) => r.status === "OCCUPIED").length} Occupied ·{" "}
                      {listingRooms.filter((r) => r.status === "VACANT").length} Vacant
                    </p>
                  </div>
                  <button
                    onClick={() => {
                      setRoomForm({
                        listingId: l.id,
                        mode: "bulk",
                        roomNumber: "",
                        label: "",
                        prefix: l.type === "BED_SPACE" ? "Bed" : "Room",
                        startNumber: listingRooms.length + 1,
                        bulkCount: Math.max(1, l.capacity - listingRooms.length),
                      });
                      setShowRoomForm(true);
                    }}
                    className="text-xs px-3 py-1.5 rounded-full bg-white/5 border border-white/10 text-white hover:bg-white/10 transition"
                  >
                    + Label Rooms Here
                  </button>
                </div>

                {listingRooms.length === 0 ? (
                  <p className="text-sm text-gray-500 italic">No room numbers labeled yet for this listing.</p>
                ) : (
                  <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-3">
                    {listingRooms.map((room: any) => {
                      const occupant = room.residents?.[0];
                      const isOccupied = room.status === "OCCUPIED";
                      const isMaint = room.status === "MAINTENANCE";

                      const cardStyle = isMaint
                        ? "bg-gray-500/10 border-gray-500/30 text-gray-300"
                        : isOccupied
                        ? "bg-green-500/15 border-green-500/40 text-green-300"
                        : "bg-red-500/15 border-red-500/40 text-red-300";

                      return (
                        <div key={room.id} className={`rounded-2xl border p-4 flex flex-col gap-2 ${cardStyle}`}>
                          {editingRoom && editingRoom.id === room.id ? (
                            <div className="space-y-2">
                              <input
                                type="text"
                                value={editingRoom.roomNumber}
                                onChange={(e) =>
                                  setEditingRoom((prev) =>
                                    prev ? { ...prev, roomNumber: e.target.value } : null
                                  )
                                }
                                className="w-full bg-black/50 border border-white/20 rounded-lg px-2.5 py-1 text-xs text-white"
                              />
                              <input
                                type="text"
                                placeholder="Note/label"
                                value={editingRoom.label}
                                onChange={(e) =>
                                  setEditingRoom((prev) =>
                                    prev ? { ...prev, label: e.target.value } : null
                                  )
                                }
                                className="w-full bg-black/50 border border-white/20 rounded-lg px-2.5 py-1 text-xs text-white"
                              />
                              <div className="flex gap-1.5">
                                <button onClick={handleSaveRoomLabel} className="flex-1 py-1 bg-green-600 text-white rounded text-xs font-bold flex items-center justify-center gap-1">
                                  <Check size={12} /> Save
                                </button>
                                <button onClick={() => setEditingRoom(null)} className="px-2 py-1 bg-white/10 text-white rounded text-xs">
                                  Cancel
                                </button>
                              </div>
                            </div>
                          ) : (
                            <>
                              <div className="flex items-start justify-between gap-2">
                                <div>
                                  <span className="font-bold text-base text-white block">{room.roomNumber}</span>
                                  {room.label && <span className="text-[11px] text-gray-300">{room.label}</span>}
                                </div>
                                <span
                                  className={`text-[10px] font-black uppercase px-2 py-0.5 rounded-full ${
                                    isMaint
                                      ? "bg-gray-500/30 text-gray-200"
                                      : isOccupied
                                      ? "bg-green-500 text-green-950"
                                      : "bg-red-500 text-white"
                                  }`}
                                >
                                  {isMaint ? "MAINT" : isOccupied ? "OCCUPIED" : "VACANT"}
                                </span>
                              </div>

                              <div className="text-xs mt-1">
                                {occupant ? (
                                  <div className="text-white/90 font-medium truncate">
                                    {occupant.name}
                                    <span className="block text-[10px] text-green-300/80">
                                      Due: {new Date(occupant.dueDate).toLocaleDateString()}
                                    </span>
                                  </div>
                                ) : (
                                  <span className="text-xs opacity-75">
                                    {isMaint ? "Under maintenance" : "Ready for occupancy"}
                                  </span>
                                )}
                              </div>

                              {assigningRoomId === room.id && (
                                <select
                                  defaultValue={occupant?.id || ""}
                                  onChange={(e) => handleAssignResident(room.id, e.target.value)}
                                  className="w-full bg-black/70 border border-white/20 rounded-lg px-2 py-1.5 text-xs text-white mt-1"
                                >
                                  <option value="">-- Unassign (Mark Vacant) --</option>
                                  {activeResidents.map((r) => (
                                    <option key={r.id} value={r.id}>
                                      {r.name} ({r.listing?.title})
                                    </option>
                                  ))}
                                </select>
                              )}

                              <div className="flex items-center gap-1.5 mt-auto pt-2 border-t border-white/10">
                                <button
                                  onClick={() => setAssigningRoomId(assigningRoomId === room.id ? null : room.id)}
                                  title="Assign / Unassign Resident"
                                  className="p-1.5 rounded-lg bg-black/25 hover:bg-black/45 text-white transition"
                                >
                                  <UserPlus size={13} />
                                </button>
                                <button
                                  onClick={() =>
                                    setEditingRoom({
                                      id: room.id,
                                      roomNumber: room.roomNumber,
                                      label: room.label || "",
                                    })
                                  }
                                  title="Rename Room Number"
                                  className="p-1.5 rounded-lg bg-black/25 hover:bg-black/45 text-white transition"
                                >
                                  <Edit size={13} />
                                </button>
                                <button
                                  onClick={() => handleToggleMaintenance(room)}
                                  title="Toggle Maintenance"
                                  className="p-1.5 rounded-lg bg-black/25 hover:bg-black/45 text-white transition"
                                >
                                  <Wrench size={13} />
                                </button>
                                <button
                                  onClick={() => handleDeleteRoom(room.id)}
                                  title="Delete Room Label"
                                  className="p-1.5 rounded-lg bg-black/25 hover:bg-red-600/50 text-white ml-auto transition"
                                >
                                  <Trash2 size={13} />
                                </button>
                              </div>
                            </>
                          )}
                        </div>
                      );
                    })}
                  </div>
                )}
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}
