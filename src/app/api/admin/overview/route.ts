import { handleRouteError, ok } from "@/shared/lib/http";
import { prisma } from "@/shared/lib/prisma";
import { requireRole } from "@/shared/lib/session";

export async function GET() {
  try {
    await requireRole("ADMIN");

    const [users, threads, crowdPins, preOrders, reviews] = await Promise.all([
      prisma.user.findMany({
        orderBy: { createdAt: "desc" },
        select: {
          id: true,
          name: true,
          email: true,
          role: true,
          isSuspended: true,
          suspendedReason: true,
          createdAt: true,
          vendor: {
            select: {
              id: true,
              businessName: true,
              mobility: true,
              isOpen: true,
            },
          },
          _count: {
            select: {
              threads: true,
              preOrders: true,
              crowdPins: true,
              reviews: true,
            },
          },
        },
      }),
      prisma.communityThread.findMany({
        orderBy: { createdAt: "desc" },
        take: 40,
        include: {
          author: { select: { id: true, name: true, email: true } },
          vendor: { select: { businessName: true } },
        },
      }),
      prisma.crowdsourcedPin.findMany({
        orderBy: { createdAt: "desc" },
        take: 40,
        include: {
          reporter: { select: { id: true, name: true, email: true } },
        },
      }),
      prisma.preOrder.findMany({
        orderBy: { createdAt: "desc" },
        take: 40,
        include: {
          customer: { select: { id: true, name: true, email: true } },
          vendor: { select: { businessName: true } },
        },
      }),
      prisma.verifiedReview.findMany({
        orderBy: { createdAt: "desc" },
        take: 40,
        include: {
          user: { select: { id: true, name: true, email: true } },
          vendor: { select: { businessName: true } },
        },
      }),
    ]);

    const logs = [
      ...threads.map((t) => ({
        id: `thread-${t.id}`,
        targetId: t.id,
        type: "THREAD" as const,
        actorId: t.author.id,
        actorName: t.vendor?.businessName ?? t.author.name,
        actorEmail: t.author.email,
        summary: `Posting Komunitas: "${t.content.slice(0, 80)}"`,
        createdAt: t.createdAt.toISOString(),
      })),
      ...crowdPins.map((p) => ({
        id: `pin-${p.id}`,
        targetId: p.id,
        type: "CROWD_PIN" as const,
        actorId: p.reporter.id,
        actorName: p.reporter.name,
        actorEmail: p.reporter.email,
        summary: `Lapor Pedagang: "${p.label ?? "Laporan warga"}"`,
        createdAt: p.createdAt.toISOString(),
      })),
      ...preOrders.map((o) => ({
        id: `order-${o.id}`,
        targetId: o.id,
        type: "PREORDER" as const,
        actorId: o.customer.id,
        actorName: o.customer.name,
        actorEmail: o.customer.email,
        summary: `Pre-Order ke ${o.vendor.businessName} (Rp${o.totalAmount.toLocaleString("id-ID")} - ${o.status})`,
        createdAt: o.createdAt.toISOString(),
      })),
      ...reviews.map((r) => ({
        id: `review-${r.id}`,
        targetId: r.id,
        type: "REVIEW" as const,
        actorId: r.user.id,
        actorName: r.user.name,
        actorEmail: r.user.email,
        summary: `Ulasan ${r.rating}/5 untuk ${r.vendor.businessName}: "${r.content.slice(0, 60)}"`,
        createdAt: r.createdAt.toISOString(),
      })),
    ].sort((a, b) => Date.parse(b.createdAt) - Date.parse(a.createdAt));

    return ok({
      users: users.map((u) => ({
        ...u,
        createdAt: u.createdAt.toISOString(),
      })),
      logs,
    });
  } catch (err) {
    return handleRouteError(err);
  }
}
