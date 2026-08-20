type OrderSummaryProps = {
  total?: string;
};

export function OrderSummary({ total }: OrderSummaryProps) {
  if (!total) return null;

  return (
    <div className="rounded-xl border border-zinc-200 bg-white p-5">
      <h2 className="mb-3 text-sm font-semibold text-zinc-900">
        Resumo do pedido
      </h2>
      <div className="flex items-center justify-between">
        <span className="text-sm text-zinc-600">Total</span>
        <span className="text-lg font-semibold text-zinc-900">
          R$ {total}
        </span>
      </div>
    </div>
  );
}
