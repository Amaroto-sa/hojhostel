"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";

export default function CancelBookingButton({ bookingId }: { bookingId: string }) {
  const [loading, setLoading] = useState(false);
  const router = useRouter();

  const handleCancel = async () => {
    if (!confirm("Are you sure you want to cancel this booking request?")) return;

    setLoading(true);
    try {
      const res = await fetch(`/api/bookings/${bookingId}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ status: "CANCELLED" }),
      });

      if (res.ok) {
        router.refresh();
      } else {
        alert("Failed to cancel booking.");
      }
    } catch {
      alert("Error canceling booking.");
    } finally {
      setLoading(false);
    }
  };

  return (
    <button
      type="button"
      onClick={handleCancel}
      disabled={loading}
      className="mt-3 px-4 py-2 bg-red-50 text-red-800 text-xs font-bold rounded-full hover:bg-red-100 transition-colors disabled:opacity-50 border border-red-300 w-full"
    >
      {loading ? "Canceling..." : "Cancel Booking"}
    </button>
  );
}
