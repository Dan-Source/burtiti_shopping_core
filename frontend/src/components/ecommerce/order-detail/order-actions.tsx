import Link from "next/link";
import { Button } from "@/components/ui/button";
import type { OrderAction } from "@/lib/order-status";

type OrderActionsProps = {
  action: OrderAction | null;
};

export function OrderActions({ action }: OrderActionsProps) {
  if (!action) return null;

  const handleClick = () => {
    if (action.onClick === "scroll-to-pix") {
      document
        .getElementById("payment-section")
        ?.scrollIntoView({ behavior: "smooth" });
    }
  };

  if (action.href) {
    return (
      <Button asChild className="w-full" variant={action.variant}>
        <Link href={action.href}>{action.label}</Link>
      </Button>
    );
  }

  return (
    <Button
      className="w-full"
      variant={action.variant}
      onClick={handleClick}
    >
      {action.label}
    </Button>
  );
}
