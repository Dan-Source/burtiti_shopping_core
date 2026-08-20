"use client";

import { Card, Section, toast } from "@/components";
import { useOrderById } from "@/hooks";
import { normalizePixStatus } from "@/lib/pix";
import {
  getTimelineSteps,
  getOrderPrimaryAction,
} from "@/lib/order-status";
import { OrderHeader } from "@/components/ecommerce/order-detail/order-header";
import { OrderTimeline } from "@/components/ecommerce/order-detail/order-timeline";
import { OrderItems } from "@/components/ecommerce/order-detail/order-items";
import { OrderPayment } from "@/components/ecommerce/order-detail/order-payment";
import { OrderSummary } from "@/components/ecommerce/order-detail/order-summary";
import { OrderActions } from "@/components/ecommerce/order-detail/order-actions";
import { OrderDetailSkeleton } from "@/components/ecommerce/order-detail/loading-skeleton";
import { useParams } from "next/navigation";
import { useEffect, useRef } from "react";

export default function OrderDetailPage() {
  const params = useParams<{ id: string }>();
  const id = params.id;
  const order = useOrderById(id, {
    enablePolling: true,
    pollIntervalMs: 5000,
  });
  const lastPaymentStatus = useRef<string | undefined>(undefined);

  useEffect(() => {
    if (!order.data) return;

    const status = normalizePixStatus(order.data);
    if (status === "paid" && lastPaymentStatus.current === "pending") {
      toast.success("Pagamento confirmado", {
        description: "O pagamento foi aprovado.",
      });
    }
    lastPaymentStatus.current = status;
  }, [order.data]);

  if (order.isLoading) {
    return (
      <Section className="py-6">
        <OrderDetailSkeleton />
      </Section>
    );
  }

  if (order.isError || !order.data) {
    return (
      <Section className="py-6">
        <Card>
          <h1 className="text-lg font-semibold text-zinc-900">
            Pedido nao encontrado
          </h1>
          <p className="mt-2 text-sm text-zinc-600">
            Nao foi possivel encontrar o pedido informado.
          </p>
        </Card>
      </Section>
    );
  }

  const steps = getTimelineSteps(order.data);
  const action = getOrderPrimaryAction(order.data);

  return (
    <Section className="space-y-4 py-6">
      <OrderHeader
        number={order.data.number || order.data.id}
        datePlaced={order.data.date_placed}
      />

      <OrderTimeline steps={steps} />

      {Array.isArray(order.data.lines) && order.data.lines.length > 0 && (
        <OrderItems lines={order.data.lines} />
      )}

      <OrderPayment order={order.data} />

      <OrderSummary total={order.data.total_incl_tax} />

      <OrderActions action={action} />
    </Section>
  );
}
