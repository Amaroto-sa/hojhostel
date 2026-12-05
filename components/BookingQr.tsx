"use client";

import { useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { QrCode, UserPlus } from "lucide-react";
import { generateQrMatrix } from "@/lib/qr";

/**
 * Public QR card shown on the booking page.
 * Scanning it opens the express flow: New Booking / Extend Stay (3 clicks).
 */
export default function BookingQr() {
  const [origin, setOrigin] = useState("");

  useEffect(() => {
    setOrigin(window.location.origin);
  }, []);

  const targetUrl = origin ? `${origin}/book?qr=1` : "";

  const matrix = useMemo(() => {
    if (!targetUrl) return [];
    try {
      return generateQrMatrix(targetUrl);
    } catch {
      return [];
    }
  }, [targetUrl]);

  const quietZone = 4;
  const size = matrix.length + quietZone * 2;

  return (
    <div className="bg-white border border-[#ddd3c6] rounded-2xl p-6 shadow-sm text-center">
      <h3 className="font-display text-lg text-[#111111] mb-1 flex items-center justify-center gap-2">
        <QrCode size={18} /> Scan to Book or Extend
      </h3>
      <p className="text-xs text-[#57534e] mb-4">Open your phone camera and point it here.</p>

      <div className="inline-block p-3 bg-white rounded-xl border border-[#ddd3c6]">
        {matrix.length > 0 ? (
          <svg
            viewBox={`0 0 ${size} ${size}`}
            className="w-44 h-44"
            shapeRendering="crispEdges"
            role="img"
            aria-label="HOJ Hostel booking QR code"
          >
            <rect width={size} height={size} fill="#ffffff" />
            {matrix.map((row, r) =>
              row.map((dark, c) =>
                dark ? <rect key={`${r}-${c}`} x={c + quietZone} y={r + quietZone} width={1} height={1} fill="#111111" /> : null
              )
            )}
          </svg>
        ) : (
          <div className="w-44 h-44" />
        )}
      </div>

      <Link
        href="/guest"
        className="mt-5 inline-flex items-center gap-1.5 text-xs font-semibold text-[#111111] underline underline-offset-2"
      >
        <UserPlus size={13} /> Visiting a resident? Register as a guest
      </Link>
    </div>
  );
}
