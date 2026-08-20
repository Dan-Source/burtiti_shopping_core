import Image from "next/image";
import type { OrderLine } from "@/types/api";

type OrderItemsProps = {
  lines: OrderLine[];
};

export function OrderItems({ lines }: OrderItemsProps) {
  if (!lines.length) return null;

  return (
    <div className="rounded-xl border border-zinc-200 bg-white p-5">
      <h2 className="mb-4 text-sm font-semibold text-zinc-900">
        Produtos ({lines.length})
      </h2>
      <div className="space-y-4">
        {lines.map((line) => (
          <div key={line.id} className="flex gap-3">
            <div className="h-16 w-16 flex-shrink-0 overflow-hidden rounded-lg bg-zinc-100">
              {line.product.image ? (
                <Image
                  src={line.product.image}
                  alt={line.product.title || line.product.name}
                  width={64}
                  height={64}
                  unoptimized
                  className="h-full w-full object-cover"
                />
              ) : (
                <div className="flex h-full w-full items-center justify-center text-xs text-zinc-400">
                  --
                </div>
              )}
            </div>
            <div className="flex flex-1 justify-between">
              <div>
                <p className="text-sm font-medium text-zinc-900">
                  {line.product.title || line.product.name}
                </p>
                <p className="text-xs text-zinc-500">
                  {line.quantity}x{" "}
                  {line.product.price?.incl_tax
                    ? `R$ ${line.product.price.incl_tax}`
                    : ""}
                </p>
              </div>
              {line.line_price_incl_tax && (
                <p className="text-sm font-medium text-zinc-900">
                  R$ {line.line_price_incl_tax}
                </p>
              )}
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}
