import { getServerSession } from "next-auth";
import { authOptions } from "@/lib/auth";
import { redirect } from "next/navigation";
import { prisma } from "@/lib/prisma";
import BroadcastClient from "./BroadcastClient";

export const dynamic = "force-dynamic";

export default async function BroadcastPage() {
  const session = await getServerSession(authOptions);

  if (!session || (session.user.role !== "ADMIN" && session.user.role !== "SUPER_ADMIN")) {
    redirect("/login");
  }

  const [
    broadcasts,
    activeCount,
    checkedOutCount,
    overdueCount,
    allResidentsCount,
    bookingsCount,
    templateSetting,
  ] = await Promise.all([
    prisma.broadcast.findMany({
      orderBy: { createdAt: "desc" },
      include: {
        _count: { select: { recipients: true } },
        recipients: { select: { status: true, error: true, phone: true } },
      },
      take: 25,
    }),
    prisma.resident.count({ where: { status: "ACTIVE" } }),
    prisma.resident.count({ where: { status: { in: ["MOVED_OUT", "INACTIVE"] } } }),
    prisma.resident.count({ where: { status: "OVERDUE" } }),
    prisma.resident.count(),
    prisma.booking.count(),
    prisma.setting.findUnique({ where: { key: "whatsapp_broadcast_template" } }),
  ]);

  const formattedHistory = broadcasts.map((b) => {
    let sent = 0;
    let delivered = 0;
    let read = 0;
    let failed = 0;
    const errors: { phone: string; error: string }[] = [];

    b.recipients.forEach((r) => {
      if (r.status === "SENT") sent++;
      if (r.status === "DELIVERED") delivered++;
      if (r.status === "READ") read++;
      if (r.status === "FAILED") {
        failed++;
        if (r.error && errors.length < 5) {
          errors.push({ phone: r.phone, error: r.error });
        }
      }
    });

    sent = sent + delivered + read;

    return {
      id: b.id,
      message: b.message,
      templateName: b.templateName,
      type: b.type,
      status: b.status,
      createdAt: b.createdAt.toISOString(),
      totalRecipients: b._count.recipients,
      stats: { sent, delivered, read, failed },
      errors,
    };
  });

  const activeTemplateName =
    templateSetting?.value?.trim() ||
    process.env.WHATSAPP_BROADCAST_TEMPLATE ||
    "appointment_reminder";

  return (
    <div className="w-full max-w-7xl mx-auto">
      <div className="mb-8">
        <span className="inline-block text-xs font-bold uppercase tracking-widest text-[#E04600] mb-1">
          Meta Cloud API
        </span>
        <h1 className="text-3xl font-display font-bold text-[#111111] mb-2">
          WhatsApp Broadcasts
        </h1>
        <p className="text-[#57534e]">
          Send announcements directly to residents&apos; WhatsApp numbers — works even if they
          haven&apos;t messaged you first.
        </p>
      </div>

      <BroadcastClient
        initialHistory={formattedHistory}
        audienceCounts={{
          activeCount,
          checkedOutCount,
          overdueCount,
          allResidentsCount,
          bookingsCount,
        }}
        defaultTemplateName={activeTemplateName}
      />
    </div>
  );
}
