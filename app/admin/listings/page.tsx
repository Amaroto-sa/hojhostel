"use client";

import { useState, useEffect } from "react";
import {
  Plus,
  Edit,
  Trash2,
  Eye,
  EyeOff,
  Star,
  DoorOpen,
  Wrench,
  UserPlus,
  Check,
  X,
} from "lucide-react";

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
  const [editingRoom, setEditingRoom] = useState<{
    id: string;
    roomNumber: string;
    label: string;
  } | null>(null);
  const [assigningRoomId, setAssigningRoomId] = useState<string | null>(null);

  const [form, setForm] = useState<any>({
    houseId: "",
    title: "",
    type: "BED_SPACE",
    price: "",
    capacity: "",
    description: "",
    isFeatured: false,
    isPublished: true,
  });

  const [houseForm, setHouseForm] = useState({
    name: "",
    location: "",
    address: "",
    description: "",
    isActive: true,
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
    setForm({
      houseId: "",
      title: "",
      type: "BED_SPACE",
      price: "",
      capacity: "",
      description: "",
      isFeatured: false,
      isPublished: true,
    });
    fetchData();
  }

  async function handleDelete(id: string) {
    if (!confirm("Are you sure you want to delete this listing?")) return;
    const res = await fetch(`/api/listings/${id}`, { method: "DELETE" });
    const data = await res.json().catch(() => ({}));
    if (!res.ok) {
      alert(data.error || "Failed to delete listing.");
      return;
    }
    if (data.hidden) {
      alert(data.message || "Listing has history and was hidden from public view.");
    }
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
      houseId: listing.houseId,
      title: listing.title,
      type: listing.type,
      price: listing.price,
      capacity: listing.capacity,
      description: listing.description || "",
      isFeatured: listing.isFeatured,
      isPublished: listing.isPublished,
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
    if (
      !confirm(
        "Are you sure? This will delete the house AND all its associated listings and bookings!"
      )
    )
      return;
    await fetch(`/api/houses/${id}`, { method: "DELETE" });
    fetchData();
  }

  function startEditHouse(house: any) {
    setHouseForm({
      name: house.name,
      location: house.location,
      address: house.address || "",
      description: house.description || "",
      isActive: house.isActive,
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
    AVAILABLE: "text-[#854400] bg-[#FFF6E5] border border-[#FFD166]",
    LIMITED: "text-amber-800 bg-amber-50 border border-amber-300",
    OCCUPIED: "text-stone-800 bg-stone-100 border border-stone-300",
    MAINTENANCE: "text-gray-700 bg-gray-100 border border-gray-300",
  };

  const occupiedRoomsCount = rooms.filter((r) => r.status === "OCCUPIED").length;
  const vacantRoomsCount = rooms.filter((r) => r.status === "VACANT").length;
  const activeResidents = residents.filter((r) => r.status === "ACTIVE" || r.status === "OVERDUE");

  return (
    <div>
      <div className="flex flex-col md:flex-row justify-between items-start md:items-center mb-8 gap-4">
        <div>
          <span className="inline-block text-xs font-bold uppercase tracking-widest text-[#E04600] mb-1">
            Property &amp; Room Inventory
          </span>
          <h1 className="font-display text-3xl text-[#111111]">
            Listings, Houses &amp; Room Map
          </h1>
          <p className="text-[#57534e] text-sm mt-1">
            Manage properties, listings, and labeled room numbers (Green = Occupied, Red = Vacant).
          </p>
        </div>
        <div className="flex bg-[#f7f1ea] border border-[#ddd3c6] rounded-full p-1">
          <button
            type="button"
            onClick={() => setActiveTab("houses")}
            className={`px-4 py-2 rounded-full text-sm font-bold transition ${activeTab === "houses"
              ? "bg-[#111111] text-white"
              : "text-[#57534e] hover:text-[#111111]"
              }`}
          >
            Houses
          </button>
          <button
            type="button"
            onClick={() => setActiveTab("listings")}
            className={`px-4 py-2 rounded-full text-sm font-bold transition ${activeTab === "listings"
              ? "bg-[#111111] text-white"
              : "text-[#57534e] hover:text-[#111111]"
              }`}
          >
            Listings
          </button>
          <button
            type="button"
            onClick={() => setActiveTab("rooms")}
            className={`px-4 py-2 rounded-full text-sm font-bold transition flex items-center gap-1.5 ${activeTab === "rooms"
              ? "bg-[#111111] text-white"
              : "text-[#57534e] hover:text-[#111111]"
              }`}
          >
            <DoorOpen size={15} /> Room Map ({rooms.length})
          </button>
        </div>
        <button
          type="button"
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
          className="flex items-center gap-2 px-5 py-2.5 rounded-full bg-[#111111] hover:bg-[#000000] text-white font-semibold text-sm transition-colors"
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
        <div className="glass p-6 mb-8">
          <h2 className="font-display text-xl mb-4 text-[#111111]">
            {editingId ? "Edit Listing" : "Create New Listing"}
          </h2>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-5 mb-5">
            <div>
              <label className="block text-xs font-bold uppercase tracking-wider text-[#111111] mb-2">
                House / Location *
              </label>
              <select
                value={form.houseId}
                onChange={(e) => setForm({ ...form, houseId: e.target.value })}
                className="w-full bg-[#f7f1ea] border border-[#ddd3c6] rounded-xl px-4 py-3 text-[#1c1917] font-medium focus:outline-none focus:border-[#111111]"
              >
                <option value="">Select house</option>
                {houses.map((h: any) => (
                  <option key={h.id} value={h.id}>
                    {h.name} — {h.location}
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label className="block text-xs font-bold uppercase tracking-wider text-[#111111] mb-2">
                Title *
              </label>
              <input
                type="text"
                value={form.title}
                onChange={(e) => setForm({ ...form, title: e.target.value })}
                placeholder="e.g. 7 Bed Spaces"
                className="w-full bg-[#f7f1ea] border border-[#ddd3c6] rounded-xl px-4 py-3 text-[#1c1917] font-medium focus:outline-none focus:border-[#111111]"
              />
            </div>
            <div>
              <label className="block text-xs font-bold uppercase tracking-wider text-[#111111] mb-2">
                Type *
              </label>
              <select
                value={form.type}
                onChange={(e) => setForm({ ...form, type: e.target.value })}
                className="w-full bg-[#f7f1ea] border border-[#ddd3c6] rounded-xl px-4 py-3 text-[#1c1917] font-medium focus:outline-none focus:border-[#111111]"
              >
                <option value="BED_SPACE">Bed Space</option>
                <option value="SINGLE_ROOM">Single Room</option>
                <option value="PREMIUM_SINGLE_ROOM">Premium Single Room</option>
                <option value="APARTMENT">Apartment</option>
              </select>
            </div>
            <div>
              <label className="block text-xs font-bold uppercase tracking-wider text-[#111111] mb-2">
                Price (₦ / week) *
              </label>
              <input
                type="number"
                value={form.price}
                onChange={(e) => setForm({ ...form, price: e.target.value })}
                className="w-full bg-[#f7f1ea] border border-[#ddd3c6] rounded-xl px-4 py-3 text-[#1c1917] font-medium focus:outline-none focus:border-[#111111]"
              />
            </div>
            <div>
              <label className="block text-xs font-bold uppercase tracking-wider text-[#111111] mb-2">
                Capacity *
              </label>
              <input
                type="number"
                value={form.capacity}
                onChange={(e) => setForm({ ...form, capacity: e.target.value })}
                min="1"
                className="w-full bg-[#f7f1ea] border border-[#ddd3c6] rounded-xl px-4 py-3 text-[#1c1917] font-medium focus:outline-none focus:border-[#111111]"
              />
            </div>
            <div>
              <label className="block text-xs font-bold uppercase tracking-wider text-[#111111] mb-2">
                Description
              </label>
              <input
                type="text"
                value={form.description}
                onChange={(e) => setForm({ ...form, description: e.target.value })}
                className="w-full bg-[#f7f1ea] border border-[#ddd3c6] rounded-xl px-4 py-3 text-[#1c1917] font-medium focus:outline-none focus:border-[#111111]"
              />
            </div>
          </div>
          <div className="flex items-center gap-6 mb-6">
            <label className="flex items-center gap-2 text-sm text-[#1c1917] font-medium cursor-pointer">
              <input
                type="checkbox"
                checked={form.isFeatured}
                onChange={(e) => setForm({ ...form, isFeatured: e.target.checked })}
                className="accent-[#111111]"
              />
              Mark as Featured
            </label>
            <label className="flex items-center gap-2 text-sm text-[#1c1917] font-medium cursor-pointer">
              <input
                type="checkbox"
                checked={form.isPublished}
                onChange={(e) => setForm({ ...form, isPublished: e.target.checked })}
                className="accent-[#111111]"
              />
              Published (visible on site)
            </label>
          </div>
          <div className="flex gap-3">
            <button
              type="button"
              onClick={handleSave}
              className="px-6 py-2.5 rounded-full bg-[#111111] hover:bg-[#000000] text-white font-semibold text-sm transition-colors"
            >
              {editingId ? "Save Changes" : "Create Listing"}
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

      {/* House Management */}
      {activeTab === "houses" && (
        <div className="space-y-6">
          {showHouseForm && (
            <div className="glass p-6">
              <h2 className="font-display text-xl mb-4 text-[#111111]">
                {editingHouseId ? "Edit House" : "Create New House"}
              </h2>
              <div className="grid grid-cols-1 md:grid-cols-2 gap-5 mb-5">
                <div>
                  <label className="block text-xs font-bold uppercase tracking-wider text-[#111111] mb-2">
                    House Name *
                  </label>
                  <input
                    type="text"
                    value={houseForm.name}
                    onChange={(e) => setHouseForm({ ...houseForm, name: e.target.value })}
                    placeholder="e.g. HOJ 1: Golden Rays Estate"
                    className="w-full bg-[#f7f1ea] border border-[#ddd3c6] rounded-xl px-4 py-3 text-[#1c1917] font-medium focus:outline-none focus:border-[#111111]"
                  />
                </div>
                <div>
                  <label className="block text-xs font-bold uppercase tracking-wider text-[#111111] mb-2">
                    Location Label *
                  </label>
                  <input
                    type="text"
                    value={houseForm.location}
                    onChange={(e) => setHouseForm({ ...houseForm, location: e.target.value })}
                    placeholder="e.g. Olokonla, Ajah, Lagos"
                    className="w-full bg-[#f7f1ea] border border-[#ddd3c6] rounded-xl px-4 py-3 text-[#1c1917] font-medium focus:outline-none focus:border-[#111111]"
                  />
                </div>
                <div>
                  <label className="block text-xs font-bold uppercase tracking-wider text-[#111111] mb-2">
                    Full Address
                  </label>
                  <input
                    type="text"
                    value={houseForm.address}
                    onChange={(e) => setHouseForm({ ...houseForm, address: e.target.value })}
                    className="w-full bg-[#f7f1ea] border border-[#ddd3c6] rounded-xl px-4 py-3 text-[#1c1917] font-medium focus:outline-none focus:border-[#111111]"
                  />
                </div>
                <div>
                  <label className="block text-xs font-bold uppercase tracking-wider text-[#111111] mb-2">
                    Description
                  </label>
                  <input
                    type="text"
                    value={houseForm.description}
                    onChange={(e) => setHouseForm({ ...houseForm, description: e.target.value })}
                    className="w-full bg-[#f7f1ea] border border-[#ddd3c6] rounded-xl px-4 py-3 text-[#1c1917] font-medium focus:outline-none focus:border-[#111111]"
                  />
                </div>
              </div>
              <div className="flex items-center gap-6 mb-6">
                <label className="flex items-center gap-2 text-sm text-[#1c1917] font-medium cursor-pointer">
                  <input
                    type="checkbox"
                    checked={houseForm.isActive}
                    onChange={(e) => setHouseForm({ ...houseForm, isActive: e.target.checked })}
                    className="accent-[#111111]"
                  />
                  Active / Open for bookings
                </label>
              </div>
              <div className="flex gap-3">
                <button
                  type="button"
                  onClick={handleSaveHouse}
                  className="px-6 py-2.5 rounded-full bg-[#111111] hover:bg-[#000000] text-white font-semibold text-sm transition-colors"
                >
                  {editingHouseId ? "Save Changes" : "Create House"}
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setShowHouseForm(false);
                    setEditingHouseId(null);
                  }}
                  className="px-6 py-2.5 rounded-full bg-[#f7f1ea] border border-[#ddd3c6] text-[#1c1917] font-semibold text-sm"
                >
                  Cancel
                </button>
              </div>
            </div>
          )}

          <div className="grid grid-cols-1 md:grid-cols-3 gap-5">
            {loading ? (
              <div className="text-[#57534e] text-center col-span-3">Loading...</div>
            ) : houses.length === 0 ? (
              <div className="glass p-10 text-center text-[#57534e] rounded-2xl col-span-3">
                No houses created yet. Create a house to add listings.
              </div>
            ) : (
              houses.map((h: any) => (
                <div key={h.id} className="glass p-5 flex flex-col items-start gap-2 relative">
                  <h3 className="font-display font-bold text-lg text-[#111111]">{h.name}</h3>
                  <p className="text-[#57534e] text-sm font-medium">{h.location}</p>
                  <div className="text-xs text-[#57534e] mb-2">
                    {h.listings?.length || 0} Listings inside
                  </div>
                  <div className="flex gap-2 mt-auto w-full pt-4 border-t border-[#ddd3c6]">
                    <button
                      type="button"
                      onClick={() => startEditHouse(h)}
                      className="flex-1 px-3 py-2 bg-[#f7f1ea] hover:bg-[#ddd3c6]/60 border border-[#ddd3c6] rounded-xl text-sm font-semibold text-[#111111] transition flex items-center justify-center gap-2"
                    >
                      <Edit size={14} /> Edit
                    </button>
                    <button
                      type="button"
                      onClick={() => handleDeleteHouse(h.id)}
                      className="px-3 py-2 bg-red-50 hover:bg-red-100 border border-red-300 rounded-xl text-red-700 font-semibold transition flex items-center justify-center"
                    >
                      <Trash2 size={14} />
                    </button>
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
            <thead className="bg-[#f7f1ea] text-[#111111] border-b border-[#ddd3c6]">
              <tr>
                <th className="py-3.5 px-5 font-bold">Listing</th>
                <th className="py-3.5 px-5 font-bold">House</th>
                <th className="py-3.5 px-5 font-bold">Price</th>
                <th className="py-3.5 px-5 font-bold">Capacity &amp; Rooms</th>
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
              ) : listings.length === 0 ? (
                <tr>
                  <td colSpan={6} className="py-10 text-center text-[#57534e]">
                    No listings yet. Create your first listing above.
                  </td>
                </tr>
              ) : (
                listings.map((l: any) => (
                  <tr
                    key={l.id}
                    className="border-b border-[#ddd3c6]/60 hover:bg-[#f7f1ea]/50"
                  >
                    <td className="py-4 px-5">
                      <div className="flex items-center gap-2">
                        {l.isFeatured && <Star size={14} className="text-[#E04600]" />}
                        <span className="font-semibold text-[#111111]">{l.title}</span>
                      </div>
                      <span className="text-xs text-[#57534e]">{l.type.replace(/_/g, " ")}</span>
                    </td>
                    <td className="py-4 px-5 text-[#1c1917] font-medium">{l.house?.name}</td>
                    <td className="py-4 px-5 text-[#111111] font-bold">
                      ₦{l.price?.toLocaleString()}/wk
                    </td>
                    <td className="py-4 px-5 text-[#1c1917] font-medium">
                      <div>
                        {l.occupied}/{l.capacity}
                      </div>
                      {Array.isArray(l.rooms) && l.rooms.length > 0 && (
                        <div className="flex items-center gap-1.5 mt-1 text-[11px]">
                          <span className="px-2 py-0.5 rounded-full bg-green-100 text-green-900 border border-green-400 font-bold">
                            {l.rooms.filter((r: any) => r.status === "OCCUPIED").length} Occupied
                          </span>
                          <span className="px-2 py-0.5 rounded-full bg-red-100 text-red-900 border border-red-400 font-bold">
                            {l.rooms.filter((r: any) => r.status === "VACANT").length} Vacant
                          </span>
                        </div>
                      )}
                    </td>
                    <td className="py-4 px-5">
                      <span
                        className={`px-2.5 py-1 rounded-full text-xs font-bold ${statusColors[l.status] || ""
                          }`}
                      >
                        {l.status}
                      </span>
                    </td>
                    <td className="py-4 px-5 text-right">
                      <div className="flex items-center justify-end gap-2">
                        <button
                          type="button"
                          onClick={() => toggleStatus(l.id, "isPublished", l.isPublished)}
                          className="p-2 rounded-lg hover:bg-[#f7f1ea]"
                          title={l.isPublished ? "Unpublish" : "Publish"}
                        >
                          {l.isPublished ? (
                            <Eye size={16} className="text-[#A85A00]" />
                          ) : (
                            <EyeOff size={16} className="text-[#57534e]" />
                          )}
                        </button>
                        <button
                          type="button"
                          onClick={() => startEdit(l)}
                          className="p-2 rounded-lg hover:bg-[#f7f1ea]"
                        >
                          <Edit size={16} className="text-[#111111]" />
                        </button>
                        <button
                          type="button"
                          onClick={() => handleDelete(l.id)}
                          className="p-2 rounded-lg hover:bg-red-50"
                        >
                          <Trash2 size={16} className="text-red-700" />
                        </button>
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
              <span className="inline-flex items-center gap-2 px-3.5 py-1.5 rounded-full bg-green-100 border border-green-400 text-green-900 font-bold">
                <span className="w-2.5 h-2.5 rounded-full bg-green-600" />
                Occupied: {occupiedRoomsCount}
              </span>
              <span className="inline-flex items-center gap-2 px-3.5 py-1.5 rounded-full bg-red-100 border border-red-400 text-red-900 font-bold">
                <span className="w-2.5 h-2.5 rounded-full bg-red-600" />
                Vacant: {vacantRoomsCount}
              </span>
              <span className="text-xs text-[#57534e] font-medium">
                Green room numbers are occupied; Red room numbers are vacant.
              </span>
            </div>
          </div>

          {showRoomForm && (
            <form onSubmit={handleCreateRooms} className="glass p-6 space-y-5">
              <div className="flex items-center justify-between">
                <h2 className="font-display text-xl text-[#111111]">
                  Add &amp; Label Room Numbers
                </h2>
                <button
                  type="button"
                  onClick={() => setShowRoomForm(false)}
                  className="text-[#57534e] hover:text-[#111111]"
                >
                  <X size={18} />
                </button>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-bold uppercase tracking-wider text-[#111111] mb-1.5">
                    Listing *
                  </label>
                  <select
                    required
                    value={roomForm.listingId}
                    onChange={(e) => setRoomForm({ ...roomForm, listingId: e.target.value })}
                    className="w-full bg-[#f7f1ea] border border-[#ddd3c6] rounded-xl px-4 py-3 text-[#1c1917] font-medium text-sm"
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
                  <label className="block text-xs font-bold uppercase tracking-wider text-[#111111] mb-1.5">
                    Creation Mode
                  </label>
                  <div className="grid grid-cols-2 gap-2">
                    <button
                      type="button"
                      onClick={() => setRoomForm({ ...roomForm, mode: "bulk" })}
                      className={`py-2.5 rounded-xl border text-xs font-bold ${roomForm.mode === "bulk"
                        ? "bg-[#111111] border-[#111111] text-white"
                        : "bg-[#f7f1ea] border-[#ddd3c6] text-[#1c1917]"
                        }`}
                    >
                      Bulk Generate (e.g. Room 1–7)
                    </button>
                    <button
                      type="button"
                      onClick={() => setRoomForm({ ...roomForm, mode: "single" })}
                      className={`py-2.5 rounded-xl border text-xs font-bold ${roomForm.mode === "single"
                        ? "bg-[#111111] border-[#111111] text-white"
                        : "bg-[#f7f1ea] border-[#ddd3c6] text-[#1c1917]"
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
                    <label className="block text-xs font-bold uppercase tracking-wider text-[#111111] mb-1">
                      Prefix (e.g. Room or Bed)
                    </label>
                    <input
                      type="text"
                      value={roomForm.prefix}
                      onChange={(e) => setRoomForm({ ...roomForm, prefix: e.target.value })}
                      className="w-full bg-[#f7f1ea] border border-[#ddd3c6] rounded-xl px-4 py-2.5 text-[#1c1917] font-medium text-sm"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-bold uppercase tracking-wider text-[#111111] mb-1">
                      Start Number
                    </label>
                    <input
                      type="number"
                      min="1"
                      value={roomForm.startNumber}
                      onChange={(e) =>
                        setRoomForm({ ...roomForm, startNumber: Number(e.target.value) })
                      }
                      className="w-full bg-[#f7f1ea] border border-[#ddd3c6] rounded-xl px-4 py-2.5 text-[#1c1917] font-medium text-sm"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-bold uppercase tracking-wider text-[#111111] mb-1">
                      How Many Rooms/Beds
                    </label>
                    <input
                      type="number"
                      min="1"
                      max="50"
                      value={roomForm.bulkCount}
                      onChange={(e) =>
                        setRoomForm({ ...roomForm, bulkCount: Number(e.target.value) })
                      }
                      className="w-full bg-[#f7f1ea] border border-[#ddd3c6] rounded-xl px-4 py-2.5 text-[#1c1917] font-medium text-sm"
                    />
                  </div>
                </div>
              ) : (
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <div>
                    <label className="block text-xs font-bold uppercase tracking-wider text-[#111111] mb-1">
                      Room / Bed Number *
                    </label>
                    <input
                      type="text"
                      required
                      placeholder="e.g. Room 101 or Bed A1"
                      value={roomForm.roomNumber}
                      onChange={(e) => setRoomForm({ ...roomForm, roomNumber: e.target.value })}
                      className="w-full bg-[#f7f1ea] border border-[#ddd3c6] rounded-xl px-4 py-2.5 text-[#1c1917] font-medium text-sm"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-bold uppercase tracking-wider text-[#111111] mb-1">
                      Label / Wing Note (Optional)
                    </label>
                    <input
                      type="text"
                      placeholder="e.g. Ground Floor, Window Bed"
                      value={roomForm.label}
                      onChange={(e) => setRoomForm({ ...roomForm, label: e.target.value })}
                      className="w-full bg-[#f7f1ea] border border-[#ddd3c6] rounded-xl px-4 py-2.5 text-[#1c1917] font-medium text-sm"
                    />
                  </div>
                </div>
              )}

              <div className="flex gap-3">
                <button
                  type="submit"
                  className="px-6 py-2.5 rounded-full bg-[#111111] hover:bg-[#000000] text-white font-semibold text-sm transition-colors"
                >
                  Create Room Labels
                </button>
              </div>
            </form>
          )}

          {listings.map((l: any) => {
            const listingRooms = rooms.filter((r) => r.listingId === l.id);
            return (
              <div key={l.id} className="glass p-6 space-y-4">
                <div className="flex flex-wrap items-center justify-between gap-3 border-b border-[#ddd3c6] pb-3">
                  <div>
                    <h3 className="font-display text-xl text-[#111111]">
                      {l.house?.name} — {l.title}
                    </h3>
                    <p className="text-xs text-[#57534e] font-medium">
                      {listingRooms.length} labeled units ·{" "}
                      {listingRooms.filter((r) => r.status === "OCCUPIED").length} Occupied ·{" "}
                      {listingRooms.filter((r) => r.status === "VACANT").length} Vacant
                    </p>
                  </div>
                  <button
                    type="button"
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
                    className="text-xs px-3.5 py-1.5 rounded-full bg-[#f7f1ea] border border-[#ddd3c6] text-[#111111] font-semibold hover:bg-[#111111] hover:text-white transition"
                  >
                    + Label Rooms Here
                  </button>
                </div>

                {listingRooms.length === 0 ? (
                  <p className="text-sm text-[#57534e] italic">
                    No room numbers labeled yet for this listing.
                  </p>
                ) : (
                  <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-3">
                    {listingRooms.map((room: any) => {
                      const occupant = room.residents?.[0];
                      const isOccupied = room.status === "OCCUPIED";
                      const isMaint = room.status === "MAINTENANCE";

                      const cardStyle = isMaint
                        ? "bg-gray-100 border-gray-300 text-gray-800"
                        : isOccupied
                          ? "bg-green-100 border-green-400 text-green-950"
                          : "bg-red-100 border-red-400 text-red-950";

                      return (
                        <div
                          key={room.id}
                          className={`rounded-2xl border p-4 flex flex-col gap-2 ${cardStyle}`}
                        >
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
                                className="w-full bg-white border border-[#ddd3c6] rounded-lg px-2.5 py-1 text-xs text-[#1c1917] font-semibold"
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
                                className="w-full bg-white border border-[#ddd3c6] rounded-lg px-2.5 py-1 text-xs text-[#1c1917]"
                              />
                              <div className="flex gap-1.5">
                                <button
                                  type="button"
                                  onClick={handleSaveRoomLabel}
                                  className="flex-1 py-1 bg-[#111111] text-white rounded text-xs font-bold flex items-center justify-center gap-1"
                                >
                                  <Check size={12} /> Save
                                </button>
                                <button
                                  type="button"
                                  onClick={() => setEditingRoom(null)}
                                  className="px-2 py-1 bg-white border border-[#ddd3c6] text-[#1c1917] rounded text-xs"
                                >
                                  Cancel
                                </button>
                              </div>
                            </div>
                          ) : (
                            <>
                              <div className="flex items-start justify-between gap-2">
                                <div>
                                  <span className="font-bold text-base block">
                                    {room.roomNumber}
                                  </span>
                                  {room.label && (
                                    <span className="text-[11px] opacity-85 font-medium">
                                      {room.label}
                                    </span>
                                  )}
                                </div>
                                <span
                                  className={`text-[10px] font-black uppercase px-2 py-0.5 rounded-full ${isMaint
                                    ? "bg-gray-600 text-white"
                                    : isOccupied
                                      ? "bg-green-700 text-white"
                                      : "bg-red-700 text-white"
                                    }`}
                                >
                                  {isMaint ? "MAINT" : isOccupied ? "OCCUPIED" : "VACANT"}
                                </span>
                              </div>

                              <div className="text-xs mt-1">
                                {occupant ? (
                                  <div className="font-semibold truncate">
                                    {occupant.name}
                                    <span className="block text-[10px] opacity-80">
                                      Due: {new Date(occupant.dueDate).toLocaleDateString()}
                                    </span>
                                  </div>
                                ) : (
                                  <span className="text-xs opacity-80 font-medium">
                                    {isMaint ? "Under maintenance" : "Ready for occupancy"}
                                  </span>
                                )}
                              </div>

                              {assigningRoomId === room.id && (
                                <select
                                  defaultValue={occupant?.id || ""}
                                  onChange={(e) => handleAssignResident(room.id, e.target.value)}
                                  className="w-full bg-white border border-[#ddd3c6] rounded-lg px-2 py-1.5 text-xs text-[#1c1917] font-medium mt-1"
                                >
                                  <option value="">-- Unassign (Mark Vacant) --</option>
                                  {activeResidents.map((r) => (
                                    <option key={r.id} value={r.id}>
                                      {r.name} ({r.listing?.title})
                                    </option>
                                  ))}
                                </select>
                              )}

                              <div className="flex items-center gap-1.5 mt-auto pt-2 border-t border-black/10">
                                <button
                                  type="button"
                                  onClick={() =>
                                    setAssigningRoomId(
                                      assigningRoomId === room.id ? null : room.id
                                    )
                                  }
                                  title="Assign / Unassign Resident"
                                  className="p-1.5 rounded-lg bg-white/80 hover:bg-white text-[#111111] border border-black/10 transition"
                                >
                                  <UserPlus size={13} />
                                </button>
                                <button
                                  type="button"
                                  onClick={() =>
                                    setEditingRoom({
                                      id: room.id,
                                      roomNumber: room.roomNumber,
                                      label: room.label || "",
                                    })
                                  }
                                  title="Rename Room Number"
                                  className="p-1.5 rounded-lg bg-white/80 hover:bg-white text-[#111111] border border-black/10 transition"
                                >
                                  <Edit size={13} />
                                </button>
                                <button
                                  type="button"
                                  onClick={() => handleToggleMaintenance(room)}
                                  title="Toggle Maintenance"
                                  className="p-1.5 rounded-lg bg-white/80 hover:bg-white text-[#111111] border border-black/10 transition"
                                >
                                  <Wrench size={13} />
                                </button>
                                <button
                                  type="button"
                                  onClick={() => handleDeleteRoom(room.id)}
                                  title="Delete Room Label"
                                  className="p-1.5 rounded-lg bg-white/80 hover:bg-red-600 hover:text-white text-red-700 border border-black/10 ml-auto transition"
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
