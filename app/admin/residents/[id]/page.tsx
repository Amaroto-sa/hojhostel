import { getServerSession } from "next-auth/next";
import { authOptions } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { redirect } from "next/navigation";
import Link from "next/link";
import { ArrowLeft, Calendar, FileText } from "lucide-react";

export const dynamic = "force-dynamic";

export default async function ResidentDetailPage({ params }: { params: { id: string } }) {
  const session = await getServerSession(authOptions);
  if (!session || (session.user.role !== "ADMIN" && session.user.role !== "SUPER_ADMIN")) {
    redirect("/login");
  }

  const resident = await prisma.resident.findUnique({
    where: { id: params.id },
    include: {
      listing: { include: { house: true } },
      renewals: { orderBy: { createdAt: "desc" } },
      receipts: { orderBy: { createdAt: "desc" } },
      customerProfile: { include: { user: true } },
      booking: true,
    },
  });

  if (!resident) {
    return (
      <div className="text-center p-10 text-[#1c1917]">
        <h1 className="text-2xl font-display font-bold text-[#111111] mb-4">
          Resident Not Found
        </h1>
        <Link
          href="/admin/residents"
          className="text-[#111111] font-semibold hover:text-[#E04600] underline"
        >
          Return to Residents
        </Link>
      </div>
    );
  }

  const statusColors: Record<string, string> = {
    ACTIVE: "text-emerald-800 bg-emerald-50 border border-emerald-300",
    INACTIVE: "text-stone-700 bg-stone-100 border border-stone-300",
    OVERDUE: "text-red-800 bg-red-50 border border-red-300",
    MOVED_OUT: "text-blue-800 bg-blue-50 border border-blue-300",
  };

  const statusLabels: Record<string, string> = {
    ACTIVE: "ACTIVE RESIDENT",
    INACTIVE: "INACTIVE",
    OVERDUE: "OVERDUE",
    MOVED_OUT: "CHECKED OUT",
  };

  return (
    <div>
      <div className="flex items-center gap-4 mb-8">
        <Link
          href="/admin/residents"
          className="p-2.5 rounded-xl bg-white border border-[#ddd3c6] hover:bg-[#f7f1ea] text-[#111111] transition"
        >
          <ArrowLeft size={20} />
        </Link>
        <div>
          <h1 className="font-display text-3xl text-[#111111]">Resident Details</h1>
          <p className="text-[#57534e] text-sm mt-1">
            History, renewals, and receipts for {resident.name}
          </p>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
        {/* Left Col: Info */}
        <div className="lg:col-span-1 space-y-6">
          <div className="glass p-6">
            <div className="w-16 h-16 rounded-full bg-[#111111] border border-[#FF5A00]/40 flex items-center justify-center text-2xl font-display font-bold text-[#FF5A00] mb-4">
              {resident.name.charAt(0).toUpperCase()}
            </div>
            <h2 className="text-xl font-display font-bold text-[#111111] mb-2">
              {resident.name}
            </h2>
            <span
              className={`px-3 py-1 rounded-full text-xs font-bold inline-block mb-4 ${
                statusColors[resident.status] || ""
              }`}
            >
              {statusLabels[resident.status] || resident.status.replace("_", " ")}
            </span>

            <div className="space-y-3 text-sm border-t border-[#ddd3c6] pt-4 mt-2">
              <div className="flex justify-between items-center">
                <span className="text-[#57534e]">Phone</span>
                <span className="text-[#1c1917] font-semibold">{resident.phone}</span>
              </div>
              <div className="flex justify-between items-center">
                <span className="text-[#57534e]">Email</span>
                <span className="text-[#1c1917] font-semibold">{resident.email || "N/A"}</span>
              </div>
              <div className="flex justify-between items-center">
                <span className="text-[#57534e]">Accommodation</span>
                <span
                  className="text-[#1c1917] font-semibold text-right max-w-[160px] truncate"
                  title={resident.listing?.title}
                >
                  {resident.listing?.title || "N/A"}
                </span>
              </div>
              <div className="flex justify-between items-center mt-2">
                <span className="text-[#57534e]">Check-in Date</span>
                <span className="text-[#1c1917] font-semibold">
                  {new Date(resident.checkInDate).toDateString()}
                </span>
              </div>
              <div className="flex justify-between items-center">
                <span className="text-[#57534e]">Current Due Date</span>
                <span className="text-[#111111] font-bold">
                  {new Date(resident.dueDate).toDateString()}
                </span>
              </div>
              {resident.booking?.idDocumentUrl && (
                <div className="flex justify-between items-center mt-2">
                  <span className="text-[#57534e]">ID Document</span>
                  <a
                    href={resident.booking.idDocumentUrl}
                    target="_blank"
                    rel="noreferrer"
                    className="text-[#111111] hover:text-[#E04600] underline text-sm font-bold"
                  >
                    View Document
                  </a>
                </div>
              )}
            </div>
          </div>
        </div>

        {/* Right Col: Timeline & Receipts */}
        <div className="lg:col-span-2 space-y-8">
          <div className="glass p-6">
            <h3 className="flex items-center gap-2 font-display text-xl text-[#111111] mb-6">
              <Calendar size={20} className="text-[#E04600]" />
              Renewal History
            </h3>

            {resident.renewals.length === 0 ? (
              <p className="text-sm text-[#57534e] text-center py-4">
                No renewal history recorded.
              </p>
            ) : (
              <div className="relative border-l-2 border-[#ddd3c6] ml-3 pl-6 space-y-6">
                {resident.renewals.map((renewal) => (
                  <div key={renewal.id} className="relative">
                    <span className="absolute -left-[31px] top-1 w-4 h-4 rounded-full bg-white border-2 border-[#111111]" />
                    <p className="text-sm text-[#111111] font-bold mb-1">
                      Extended by {renewal.durationCount} {renewal.duration.toLowerCase()}
                      {renewal.durationCount > 1 ? "s" : ""}
                    </p>
                    <p className="text-xs text-[#57534e] mb-2">
                      {new Date(renewal.createdAt).toLocaleString()}
                    </p>
                    <div className="bg-[#f7f1ea] border border-[#ddd3c6] rounded-xl p-3 text-xs text-[#1c1917]">
                      <p>Previous Due: {new Date(renewal.previousDueDate).toDateString()}</p>
                      <p className="text-[#111111] mt-1 font-bold">
                        New Due: {new Date(renewal.newDueDate).toDateString()}
                      </p>
                      {renewal.notes && (
                        <p className="mt-2 pt-2 border-t border-[#ddd3c6] text-[#57534e]">
                          Note: {renewal.notes}
                        </p>
                      )}
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>

          <div className="glass p-6">
            <h3 className="flex items-center gap-2 font-display text-xl text-[#111111] mb-6">
              <FileText size={20} className="text-[#E04600]" />
              Receipts
            </h3>

            {resident.receipts.length === 0 ? (
              <p className="text-sm text-[#57534e] text-center py-4">
                No receipts generated yet.
              </p>
            ) : (
              <div className="overflow-x-auto">
                <table className="w-full text-sm text-left">
                  <thead className="bg-[#f7f1ea] text-[#111111] border-b border-[#ddd3c6]">
                    <tr>
                      <th className="py-3 px-4 font-bold">Receipt No.</th>
                      <th className="py-3 px-4 font-bold">Date</th>
                      <th className="py-3 px-4 font-bold">Description</th>
                      <th className="py-3 px-4 font-bold">Amount</th>
                      <th className="py-3 px-4 font-bold text-right">Action</th>
                    </tr>
                  </thead>
                  <tbody>
                    {resident.receipts.map((receipt) => (
                      <tr key={receipt.id} className="border-b border-[#ddd3c6]/60">
                        <td className="py-3 px-4 font-mono text-xs text-[#111111] font-bold">
                          {receipt.receiptNumber}
                        </td>
                        <td className="py-3 px-4 text-[#57534e]">
                          {new Date(receipt.createdAt).toLocaleDateString()}
                        </td>
                        <td className="py-3 px-4 text-[#1c1917]">
                          <span className="block font-medium">{receipt.description}</span>
                          <span className="text-[10px] uppercase font-bold text-[#E04600]">
                            {receipt.type}
                          </span>
                        </td>
                        <td className="py-3 px-4 font-bold text-[#111111]">
                          ₦{receipt.amount.toLocaleString()}
                        </td>
                        <td className="py-3 px-4 text-right">
                          <Link
                            href={`/admin/receipts/${receipt.id}`}
                            target="_blank"
                            className="text-xs px-3.5 py-1.5 rounded-full bg-[#111111] text-white hover:bg-[#000000] transition-colors inline-block font-semibold"
                          >
                            View
                          </Link>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
