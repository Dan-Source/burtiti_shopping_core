import { cn } from "@/lib/cn";
import type { TimelineStep } from "@/lib/order-status";

type OrderTimelineProps = {
  steps: TimelineStep[];
};

const icon: Record<TimelineStep["status"], string> = {
  complete: "\u2713",
  active: "\u25CF",
  pending: "\u25CB",
  error: "\u2717",
};

const color: Record<TimelineStep["status"], string> = {
  complete: "text-green-600",
  active: "text-blue-600",
  pending: "text-zinc-300",
  error: "text-red-500",
};

const lineColor: Record<TimelineStep["status"], string> = {
  complete: "bg-green-600",
  active: "bg-blue-600",
  pending: "bg-zinc-200",
  error: "bg-red-500",
};

export function OrderTimeline({ steps }: OrderTimelineProps) {
  return (
    <div className="rounded-xl border border-zinc-200 bg-white p-5">
      <h2 className="mb-4 text-sm font-semibold text-zinc-900">
        Acompanhe seu pedido
      </h2>
      <div className="space-y-0">
        {steps.map((step, i) => {
          const isLast = i === steps.length - 1;
          const isNextActive =
            step.status === "complete" &&
            steps[i + 1]?.status === "active";

          return (
            <div key={step.key} className="flex gap-3">
              <div className="flex flex-col items-center">
                <span
                  className={cn(
                    "flex h-6 w-6 items-center justify-center rounded-full text-xs font-bold",
                    step.status === "complete" && "bg-green-100",
                    step.status === "active" && "bg-blue-100",
                    step.status === "pending" && "bg-zinc-100",
                    step.status === "error" && "bg-red-100",
                    color[step.status]
                  )}
                >
                  {icon[step.status]}
                </span>
                {!isLast && (
                  <div
                    className={cn(
                      "w-0.5 flex-1 min-h-6",
                      isNextActive || step.status === "active"
                        ? lineColor[step.status === "active" ? "active" : "complete"]
                        : step.status === "complete"
                          ? lineColor.complete
                          : lineColor.pending
                    )}
                  />
                )}
              </div>
              <div className={cn("pb-6", isLast && "pb-0")}>
                <p
                  className={cn(
                    "text-sm font-medium",
                    step.status === "pending"
                      ? "text-zinc-400"
                      : "text-zinc-900",
                    step.status === "error" && "text-red-600"
                  )}
                >
                  {step.label}
                </p>
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}
