"use client";

import { Card } from "@/components/ui/card";
import { Separator } from "@/components/ui/separator";
import type { Cart, ShippingMethod } from "@/types/api";

type OrderSummaryProps = {
  cart?: Cart;
  shippingMethod?: ShippingMethod;
};

export function OrderSummary({ cart, shippingMethod }: OrderSummaryProps) {
  const lines = Array.isArray(cart?.lines) ? cart.lines : [];

  return (
    <Card className="space-y-3">
      <h2 className="text-lg font-semibold text-zinc-900">Resumo</h2>

      <div className="space-y-2">
        {lines.map((line) => (
          <div key={line.id} className="flex items-center justify-between text-sm text-zinc-700">
            <span className="truncate pr-2">
              {line.product.name} x {line.quantity}
            </span>
            <span className="shrink-0">{line.price_incl_tax || "-"}</span>
          </div>
        ))}
      </div>

      <Separator />

      <div className="space-y-1 text-sm">
        <div className="flex justify-between text-zinc-600">
          <span>Subtotal</span>
          <span>{cart?.total_incl_tax || "-"}</span>
        </div>
        <div className="flex justify-between text-zinc-600">
          <span>Frete</span>
          <span>{shippingMethod?.price_incl_tax || "A calcular"}</span>
        </div>
      </div>

      <Separator />

      <div className="flex justify-between text-base font-semibold text-zinc-900">
        <span>Total</span>
        <span>{cart?.total_incl_tax || "-"}</span>
      </div>
    </Card>
  );
}
