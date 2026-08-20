"use client";

import { cn } from "@/lib/cn";
import { getQrCodeImageSource, normalizePixStatus } from "@/lib/pix";
import { getPaymentBadge, formatDateTime } from "@/lib/order-status";
import type { Order } from "@/types/api";
import Image from "next/image";
import { useState } from "react";
import { toast } from "@/components/ui/toast";

type OrderPaymentProps = {
  order: Order;
};

const badgeStyles = {
  success: "bg-green-100 text-green-800",
  warning: "bg-yellow-100 text-yellow-800",
  error: "bg-red-100 text-red-800",
  default: "bg-zinc-100 text-zinc-800",
};

export function OrderPayment({ order }: OrderPaymentProps) {
  const badge = getPaymentBadge(order);
  const hasPix = Boolean(order.pix_copy_paste || order.pix_qr_code_image);
  const [copied, setCopied] = useState(false);

  const qrCode =
    getQrCodeImageSource(order.pix_qr_code_image) ||
    getQrCodeImageSource(order.pix_qr_code);

  const handleCopy = async () => {
    if (!order.pix_copy_paste) return;
    try {
      await navigator.clipboard.writeText(order.pix_copy_paste);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    } catch {
      toast.error("Falha ao copiar", {
        description: "Nao foi possivel copiar o codigo PIX.",
      });
    }
  };

  const pixStatus = normalizePixStatus(order);

  return (
    <div className="rounded-xl border border-zinc-200 bg-white p-5" id="payment-section">
      <h2 className="mb-3 text-sm font-semibold text-zinc-900">Pagamento</h2>

      {badge && (
        <span
          className={cn(
            "inline-flex items-center rounded-full px-2.5 py-0.5 text-xs font-medium",
            badgeStyles[badge.variant]
          )}
        >
          {badge.label}
        </span>
      )}

      {hasPix && pixStatus === "pending" && (
        <div className="mt-4 space-y-3">
          {qrCode && (
            <div className="flex justify-center">
              <Image
                src={qrCode}
                alt="QR Code PIX"
                width={192}
                height={192}
                unoptimized
                className="rounded-lg border border-zinc-200"
              />
            </div>
          )}
          {order.pix_copy_paste && (
            <div>
              <p className="mb-1 text-xs text-zinc-500">
                Copie o código abaixo para pagar:
              </p>
              <button
                onClick={handleCopy}
                className="w-full rounded-lg border border-zinc-200 bg-zinc-50 p-3 text-left text-xs text-zinc-700 break-all hover:bg-zinc-100 transition-colors"
              >
                {order.pix_copy_paste}
              </button>
              <p className="mt-1 text-center text-xs text-zinc-500">
                {copied ? "Copiado!" : "Toque para copiar"}
              </p>
            </div>
          )}
          {order.pix_expires_at && (
            <p className="text-center text-xs text-zinc-500">
              Expira em: {formatDateTime(order.pix_expires_at)}
            </p>
          )}
        </div>
      )}
    </div>
  );
}
