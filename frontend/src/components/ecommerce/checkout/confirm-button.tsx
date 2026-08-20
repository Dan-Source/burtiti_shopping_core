"use client";

import { Button } from "@/components/ui/button";

type ConfirmButtonProps = {
  label: string;
  disabled?: boolean;
  loading?: boolean;
  onClick: () => void;
};

export function ConfirmButton({ label, disabled, loading, onClick }: ConfirmButtonProps) {
  return (
    <div className="sticky bottom-0 z-10 border-t border-zinc-200 bg-white p-4 lg:border-0 lg:p-0 lg:static">
      <Button
        className="w-full"
        size="lg"
        onClick={onClick}
        disabled={disabled || loading}
      >
        {loading ? "Processando..." : label}
      </Button>
    </div>
  );
}
