"use client";

import { useState, useEffect, useMemo } from "react";
import { QrCode, Printer, Download, Copy, Check } from "lucide-react";
import { generateQrMatrix } from "@/lib/qr";

export default function AdminQrPage() {
  const [origin, setOrigin] = useState("https://hojhostel.vercel.app");
  const [mode, setMode] = useState<"express" | "new" | "renew">("express");
  const [listings, setListings] = useState<any[]>([]);
  const [selectedListingId, setSelectedListingId] = useState("");
  const [copied, setCopied] = useState(false);

  useEffect(() => {
    if (typeof window !== "undefined") {
      setOrigin(window.location.origin);
    }
    fetch("/api/listings")
      .then((r) => r.json())
      .then((data) => {
        if (Array.isArray(data)) setListings(data);
      })
      .catch(() => {});
  }, []);

  const targetUrl = useMemo(() => {
    const params = new URLSearchParams();
    params.set("qr", "1");
    if (mode === "renew") params.set("mode", "renew");
    if (selectedListingId) params.set("listingId", selectedListingId);
    return `${origin}/book?${params.toString()}`;
  }, [origin, mode, selectedListingId]);

  const matrix = useMemo(() => {
    try {
      return generateQrMatrix(targetUrl);
    } catch {
      return [];
    }
  }, [targetUrl]);

  const moduleCount = matrix.length;
  const quietZone = 4;
  const svgSize = moduleCount + quietZone * 2;

  function handleCopy() {
    navigator.clipboard.writeText(targetUrl);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  }

  function handleDownloadPng() {
    if (!moduleCount) return;
    const scale = 16;
    const canvas = document.createElement("canvas");
    canvas.width = svgSize * scale;
    canvas.height = svgSize * scale;
    const ctx = canvas.getContext("2d");
    if (!ctx) return;

    ctx.fillStyle = "#ffffff";
    ctx.fillRect(0, 0, canvas.width, canvas.height);

    ctx.fillStyle = "#111111";
    for (let r = 0; r < moduleCount; r++) {
      for (let c = 0; c < moduleCount; c++) {
        if (matrix[r][c]) {
          ctx.fillRect((c + quietZone) * scale, (r + quietZone) * scale, scale, scale);
        }
      }
    }

    const link = document.createElement("a");
    link.download = `hoj-qr-${mode}.png`;
    link.href = canvas.toDataURL("image/png");
    link.click();
  }

  return (
    <div>
      <div className="mb-8 print:hidden">
        <span className="inline-block text-xs font-bold uppercase tracking-widest text-[#E04600] mb-1">
          3-Click Self-Service
        </span>
        <h1 className="font-display text-3xl text-[#111111] flex items-center gap-3">
          <QrCode className="text-[#E04600]" /> Reception QR Code Generator
        </h1>
        <p className="text-[#57534e] text-sm mt-1">
          Print and display at reception so guests can book or renew their stay in 3 clicks.
        </p>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-8 items-start">
        {/* Controls */}
        <div className="glass p-6 space-y-6 print:hidden">
          <div>
            <label className="block text-xs font-bold uppercase tracking-wider text-[#111111] mb-2">
              QR Destination Mode
            </label>
            <div className="grid grid-cols-3 gap-2">
              <button
                type="button"
                onClick={() => setMode("express")}
                className={`py-2.5 px-3 rounded-xl border text-xs font-bold transition ${
                  mode === "express"
                    ? "bg-[#111111] border-[#111111] text-white"
                    : "bg-[#f7f1ea] border-[#ddd3c6] text-[#1c1917]"
                }`}
              >
                New + Renew Hub
              </button>
              <button
                type="button"
                onClick={() => setMode("renew")}
                className={`py-2.5 px-3 rounded-xl border text-xs font-bold transition ${
                  mode === "renew"
                    ? "bg-[#111111] border-[#111111] text-white"
                    : "bg-[#f7f1ea] border-[#ddd3c6] text-[#1c1917]"
                }`}
              >
                Direct Renewal
              </button>
              <button
                type="button"
                onClick={() => setMode("new")}
                className={`py-2.5 px-3 rounded-xl border text-xs font-bold transition ${
                  mode === "new"
                    ? "bg-[#111111] border-[#111111] text-white"
                    : "bg-[#f7f1ea] border-[#ddd3c6] text-[#1c1917]"
                }`}
              >
                New Booking
              </button>
            </div>
          </div>

          <div>
            <label className="block text-xs font-bold uppercase tracking-wider text-[#111111] mb-2">
              Pre-select Room / Space (Optional)
            </label>
            <select
              value={selectedListingId}
              onChange={(e) => setSelectedListingId(e.target.value)}
              className="w-full bg-[#f7f1ea] border border-[#ddd3c6] rounded-xl px-4 py-3 text-sm text-[#1c1917] font-medium focus:outline-none focus:border-[#111111]"
            >
              <option value="">All Rooms / Spaces (Let Guest Choose)</option>
              {listings.map((l) => (
                <option key={l.id} value={l.id}>
                  {l.house?.name} — {l.title} (₦{l.price?.toLocaleString()}/wk)
                </option>
              ))}
            </select>
          </div>

          <div>
            <label className="block text-xs font-bold uppercase tracking-wider text-[#111111] mb-2">
              QR Target URL
            </label>
            <div className="flex gap-2">
              <input
                type="text"
                readOnly
                value={targetUrl}
                className="flex-1 bg-[#f7f1ea] border border-[#ddd3c6] rounded-xl px-4 py-2.5 text-xs text-[#1c1917] font-mono"
              />
              <button
                type="button"
                onClick={handleCopy}
                className="px-4 py-2.5 rounded-xl bg-[#111111] hover:bg-[#000000] text-white text-xs font-bold flex items-center gap-1.5 transition"
              >
                {copied ? <Check size={14} className="text-[#FF5A00]" /> : <Copy size={14} />}
                {copied ? "Copied" : "Copy"}
              </button>
            </div>
          </div>

          <div className="flex flex-wrap gap-3 pt-2">
            <button
              type="button"
              onClick={handleDownloadPng}
              className="flex-1 py-3 px-4 rounded-full bg-[#111111] hover:bg-[#000000] text-white font-semibold text-sm flex items-center justify-center gap-2 transition-colors"
            >
              <Download size={16} /> Download QR PNG
            </button>
            <button
              type="button"
              onClick={() => window.print()}
              className="flex-1 py-3 px-4 rounded-full bg-[#FF5A00] hover:bg-[#FFB400] text-[#000000] font-bold text-sm flex items-center justify-center gap-2 transition-colors"
            >
              <Printer size={16} /> Print Poster
            </button>
          </div>
        </div>

        {/* Printable Reception Poster */}
        <div className="bg-white text-[#1c1917] rounded-3xl p-8 md:p-10 shadow-xl text-center border border-[#ddd3c6] print:shadow-none print:border-none print:mx-auto">
          <div className="inline-block px-4 py-1 rounded-full bg-[#111111] text-[#FF5A00] font-bold text-xs uppercase tracking-widest mb-4">
            House of Jesse Hostel
          </div>
          <h2 className="font-display text-3xl font-bold tracking-tight text-[#111111] mb-2">
            {mode === "renew" ? "Scan to Renew Your Stay" : "Scan to Book or Renew"}
          </h2>
          <p className="text-[#57534e] text-sm mb-6 max-w-sm mx-auto">
            Point your phone camera here to reserve a bed space or extend your stay in 3 quick
            clicks.
          </p>

          <div className="inline-block p-5 bg-white rounded-2xl border-2 border-[#ddd3c6] shadow-inner mb-6">
            {moduleCount > 0 && (
              <svg
                viewBox={`0 0 ${svgSize} ${svgSize}`}
                className="w-60 h-60 mx-auto"
                shapeRendering="crispEdges"
                role="img"
                aria-label="HOJ Hostel Booking QR Code"
              >
                <rect width={svgSize} height={svgSize} fill="#ffffff" />
                {matrix.map((row, r) =>
                  row.map((dark, c) =>
                    dark ? (
                      <rect
                        key={`${r}-${c}`}
                        x={c + quietZone}
                        y={r + quietZone}
                        width={1}
                        height={1}
                        fill="#111111"
                      />
                    ) : null
                  )
                )}
              </svg>
            )}
          </div>

          <div className="grid grid-cols-3 gap-2 text-xs text-[#1c1917] bg-[#f7f1ea] p-4 rounded-2xl border border-[#ddd3c6] max-w-sm mx-auto">
            <div>
              <strong className="block text-[#111111] text-sm">1. Scan</strong>
              Open camera
            </div>
            <div>
              <strong className="block text-[#111111] text-sm">2. Choose</strong>
              New or Extend
            </div>
            <div>
              <strong className="block text-[#111111] text-sm">3. Confirm</strong>
              3% VIP on 5+
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
