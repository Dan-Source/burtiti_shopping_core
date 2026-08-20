import type { Order } from "@/types/api";

export type TimelineStepKey =
  | "placed"
  | "payment"
  | "processing"
  | "shipped"
  | "delivered";

export type TimelineStepStatus = "complete" | "active" | "pending" | "error";

export type TimelineStep = {
  key: TimelineStepKey;
  label: string;
  status: TimelineStepStatus;
};

const STATUS_PIPELINE: Record<string, TimelineStepKey> = {
  Pending: "placed",
  "Payment Declined": "payment",
  Authorized: "payment",
  "Being processed": "processing",
  Complete: "delivered",
  Cancelled: "placed",
};

export function getTimelineSteps(order: Order): TimelineStep[] {
  const status = order.status || "Pending";
  const paymentStatus = String(order.payment_status || "").toLowerCase();

  const currentKey = STATUS_PIPELINE[status] || "placed";
  const isCancelled = status === "Cancelled";
  const isDeclined = status === "Payment Declined";

  const steps: { key: TimelineStepKey; label: string; order: number }[] = [
    { key: "placed", label: "Pedido realizado", order: 0 },
    { key: "payment", label: "Pagamento aprovado", order: 1 },
    { key: "processing", label: "Preparando pedido", order: 2 },
    { key: "shipped", label: "Pedido enviado", order: 3 },
    { key: "delivered", label: "Pedido entregue", order: 4 },
  ];

  const currentOrder =
    steps.find((s) => s.key === currentKey)?.order ?? 0;

  return steps.map((step): TimelineStep => {
    if (isCancelled) {
      if (step.order < currentOrder) {
        return { key: step.key, label: step.label, status: "complete" };
      }
      if (step.order === currentOrder) {
        return { key: step.key, label: `${step.label} (cancelado)`, status: "error" };
      }
      return { key: step.key, label: step.label, status: "pending" };
    }

    if (isDeclined && step.key === "payment") {
      return { key: step.key, label: "Pagamento recusado", status: "error" };
    }

    if (step.order < currentOrder) {
      return { key: step.key, label: step.label, status: "complete" };
    }

    if (step.order === currentOrder) {
      if (step.key === "payment" && paymentStatus === "paid") {
        return { key: step.key, label: step.label, status: "complete" };
      }
      return { key: step.key, label: step.label, status: "active" };
    }

    return { key: step.key, label: step.label, status: "pending" };
  });
}

export type PaymentBadge = {
  label: string;
  variant: "default" | "success" | "warning" | "error";
};

export function getPaymentBadge(order: Order): PaymentBadge | null {
  const ps = String(order.payment_status || "").toLowerCase();
  if (ps === "paid" || ps === "complete" || ps === "completed") {
    return { label: "Pagamento aprovado", variant: "success" };
  }
  if (ps === "pending") {
    return { label: "Aguardando pagamento", variant: "warning" };
  }
  if (ps === "expired") {
    return { label: "Pagamento expirado", variant: "error" };
  }
  return null;
}

export type OrderAction = {
  label: string;
  href?: string;
  onClick?: "scroll-to-pix";
  variant: "default" | "outline" | "destructive";
};

export function getOrderPrimaryAction(order: Order): OrderAction | null {
  const status = order.status || "Pending";
  const ps = String(order.payment_status || "").toLowerCase();
  const hasPix = Boolean(order.pix_copy_paste || order.pix_qr_code_image);

  if (status === "Payment Declined") {
    return { label: "Tentar novamente", href: "/checkout", variant: "default" };
  }

  if (status === "Cancelled") {
    return null;
  }

  if (ps === "pending" && hasPix) {
    return { label: "Pagar pedido", onClick: "scroll-to-pix", variant: "default" };
  }

  if (status === "Complete") {
    return { label: "Comprar novamente", href: "/products", variant: "default" };
  }

  if (status === "Authorized" || status === "Being processed") {
    return { label: "Acompanhar pedido", variant: "outline" };
  }

  return null;
}

export function formatDate(dateStr?: string): string {
  if (!dateStr) return "";
  try {
    return new Date(dateStr).toLocaleDateString("pt-BR", {
      day: "2-digit",
      month: "long",
      year: "numeric",
    });
  } catch {
    return dateStr;
  }
}

export function formatDateTime(dateStr?: string): string {
  if (!dateStr) return "";
  try {
    return new Date(dateStr).toLocaleString("pt-BR", {
      day: "2-digit",
      month: "short",
      hour: "2-digit",
      minute: "2-digit",
    });
  } catch {
    return dateStr;
  }
}
