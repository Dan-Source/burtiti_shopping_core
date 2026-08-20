"use client";

import { Card } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { cn } from "@/lib/cn";
import type { PaymentMethod } from "@/types/api";

type PaymentSectionProps = {
  methods: PaymentMethod[];
  selectedCode: string;
  isLoading?: boolean;
  onChange: (code: string) => void;
};

function PixInfo() {
  return (
    <div className="rounded-lg border border-emerald-200 bg-emerald-50 p-3 text-sm text-emerald-800">
      Pagamento instantaneo. Voce sera direcionado para o pagamento apos confirmar o pedido.
    </div>
  );
}

function CashInfo() {
  return (
    <div className="rounded-lg border border-amber-200 bg-amber-50 p-3 text-sm text-amber-800">
      Pagamento na entrega. Tenha o valor em mãos no momento do recebimento.
    </div>
  );
}

function CardForm() {
  return (
    <div className="space-y-3">
      <Input placeholder="Numero do cartao" inputMode="numeric" maxLength={19} />
      <Input placeholder="Nome impresso no cartao" autoComplete="cc-name" />
      <div className="grid grid-cols-2 gap-3">
        <Input placeholder="MM/AA" inputMode="numeric" maxLength={5} autoComplete="cc-exp" />
        <Input placeholder="CVV" inputMode="numeric" maxLength={4} autoComplete="cc-csc" />
      </div>
      <div className="space-y-1.5">
        <label className="text-sm font-medium text-zinc-700">Parcelamento</label>
        <select className="w-full rounded-lg border border-zinc-200 bg-white px-3 py-2.5 text-sm text-zinc-700">
          <option>1x de R$ 0,00</option>
        </select>
      </div>
    </div>
  );
}

export function PaymentSection({ methods, selectedCode, isLoading, onChange }: PaymentSectionProps) {
  return (
    <Card className="space-y-3">
      <h2 className="text-lg font-semibold text-zinc-900">Pagamento</h2>

      {isLoading ? (
        <p className="text-sm text-zinc-600">Carregando metodos...</p>
      ) : null}

      <div className="space-y-2">
        {methods.map((method) => {
          const label = method.name || method.label || method.code;
          const isSelected = selectedCode === method.code;

          return (
            <label
              key={method.code}
              className={cn(
                "flex cursor-pointer items-start gap-3 rounded-lg border p-3 transition-colors",
                isSelected ? "border-emerald-500 bg-emerald-50" : "border-zinc-200",
              )}
            >
              <input
                type="radio"
                name="payment_method_code"
                checked={isSelected}
                onChange={() => onChange(method.code)}
                className="mt-0.5"
              />
              <div className="min-w-0 flex-1">
                <span className="text-sm font-medium text-zinc-900">{label}</span>
                {method.description ? (
                  <p className="text-xs text-zinc-500">{method.description}</p>
                ) : null}
              </div>
            </label>
          );
        })}
      </div>

      {selectedCode === "pix" ? <PixInfo /> : null}
      {selectedCode === "credit_card" ? <CardForm /> : null}
      {selectedCode === "cash_on_delivery" ? <CashInfo /> : null}
    </Card>
  );
}
