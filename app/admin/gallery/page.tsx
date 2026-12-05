"use client";

import { useState, useEffect } from "react";
import { Trash2, UploadCloud, Loader2 } from "lucide-react";

export default function AdminGalleryPage() {
  const [images, setImages] = useState<any[]>([]);
  const [houses, setHouses] = useState<any[]>([]);
  const [selectedHouseId, setSelectedHouseId] = useState<string>("general");
  const [loading, setLoading] = useState(true);
  const [uploading, setUploading] = useState(false);

  useEffect(() => {
    fetchGallery();
    fetchHouses();
  }, []);

  async function fetchHouses() {
    try {
      const res = await fetch("/api/houses");
      const data = await res.json();
      setHouses(Array.isArray(data) ? data : []);
    } catch {
      console.error("Failed to fetch houses");
    }
  }

  async function fetchGallery() {
    try {
      const res = await fetch("/api/gallery");
      const data = await res.json();
      setImages(Array.isArray(data) ? data : []);
    } catch {
      //
    } finally {
      setLoading(false);
    }
  }

  async function handleFileChange(e: React.ChangeEvent<HTMLInputElement>) {
    if (!e.target.files?.length) return;
    const file = e.target.files[0];

    try {
      setUploading(true);
      const formData = new FormData();
      formData.append("file", file);

      const uploadRes = await fetch("/api/upload", {
        method: "POST",
        body: formData,
      });

      if (!uploadRes.ok) {
        throw new Error("Failed to upload image.");
      }

      const uploadData = await uploadRes.json();

      await fetch("/api/gallery", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          url: uploadData.url,
          houseId: selectedHouseId === "general" ? null : selectedHouseId,
        }),
      });

      await fetchGallery();
    } catch {
      alert(
        "Error uploading image. Ensure your Cloudinary credentials are set properly in .env."
      );
    } finally {
      setUploading(false);
      e.target.value = "";
    }
  }

  async function handleDelete(id: string) {
    if (!confirm("Are you sure you want to delete this image?")) return;

    await fetch(`/api/gallery/${id}`, {
      method: "DELETE",
    });
    setImages(images.filter((img) => img.id !== id));
  }

  if (loading) {
    return (
      <div>
        <h1 className="font-display text-3xl text-[#111111] mb-8">Gallery Management</h1>
        <div className="glass p-10 text-center text-[#57534e]">Loading gallery...</div>
      </div>
    );
  }

  return (
    <div>
      <div className="flex justify-between items-center mb-8">
        <div>
          <span className="inline-block text-xs font-bold uppercase tracking-widest text-[#e0660f] mb-1">
            Media &amp; Photography
          </span>
          <h1 className="font-display text-3xl text-[#111111]">Gallery Management</h1>
          <p className="text-[#57534e] text-sm mt-1">
            Manage photos shown on the public gallery section.
          </p>
        </div>
      </div>

      <div className="mb-8 p-8 glass border-dashed border-2 border-[#ddd3c6] flex flex-col items-center justify-center text-center rounded-2xl">
        <UploadCloud size={40} className="text-[#111111] mb-4" />
        <h3 className="text-[#111111] font-display font-bold text-lg mb-1">
          Upload New Image
        </h3>
        <p className="text-sm text-[#57534e] mb-4">
          Select an image to add it immediately to your public gallery.
        </p>

        <div className="mb-6 w-full max-w-xs text-left">
          <label className="block text-xs font-bold uppercase tracking-wider text-[#111111] mb-2">
            Assign Location (Optional)
          </label>
          <select
            value={selectedHouseId}
            onChange={(e) => setSelectedHouseId(e.target.value)}
            className="w-full bg-[#f7f1ea] border border-[#ddd3c6] text-[#1c1917] font-medium text-sm rounded-xl px-4 py-2.5 outline-none focus:border-[#111111]"
          >
            <option value="general">General Gallery</option>
            {houses.map((h) => (
              <option key={h.id} value={h.id}>
                {h.name}
              </option>
            ))}
          </select>
        </div>

        <label
          className={`cursor-pointer inline-block px-8 py-3 rounded-full font-semibold text-sm ${
            uploading
              ? "bg-[#f7f1ea] text-[#57534e]"
              : "bg-[#111111] hover:bg-[#000000] text-white transition-colors shadow-sm"
          }`}
        >
          {uploading ? (
            <span className="flex items-center gap-2">
              <Loader2 className="animate-spin" size={16} /> Uploading...
            </span>
          ) : (
            "Select & Upload Image"
          )}
          <input
            type="file"
            className="hidden"
            accept="image/*"
            onChange={handleFileChange}
            disabled={uploading}
          />
        </label>
      </div>

      {images.length === 0 ? (
        <div className="glass p-10 text-center text-[#57534e] rounded-2xl">
          No images in gallery yet. Upload above!
        </div>
      ) : (
        <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-4">
          {images.map((img) => (
            <div
              key={img.id}
              className="relative group rounded-xl overflow-hidden border border-[#ddd3c6] aspect-[4/3] bg-white shadow-sm"
            >
              <img
                src={img.url}
                alt="Gallery item"
                className="w-full h-full object-cover transition-transform duration-500 group-hover:scale-105"
              />

              {img.house && (
                <span className="absolute top-2 left-2 bg-[#000000]/90 px-2.5 py-1 rounded-full text-[0.65rem] font-bold text-white">
                  {img.house.name}
                </span>
              )}

              <div className="absolute inset-0 bg-[#000000]/60 opacity-0 group-hover:opacity-100 transition-opacity flex flex-col items-center justify-center">
                <button
                  type="button"
                  onClick={() => handleDelete(img.id)}
                  className="w-10 h-10 rounded-full bg-red-600 text-white flex items-center justify-center hover:bg-red-700 transition-colors shadow-lg"
                  title="Delete Image"
                >
                  <Trash2 size={18} />
                </button>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
