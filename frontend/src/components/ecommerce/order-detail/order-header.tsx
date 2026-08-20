import { formatDate } from "@/lib/order-status";

type OrderHeaderProps = {
  number?: string | number;
  datePlaced?: string;
};

export function OrderHeader({ number, datePlaced }: OrderHeaderProps) {
  return (
    <div>
      <h1 className="text-2xl font-semibold text-zinc-900">
        Pedido #{number}
      </h1>
      {datePlaced && (
        <p className="mt-1 text-sm text-zinc-500">
          Realizado em {formatDate(datePlaced)}
        </p>
      )}
    </div>
  );
}
