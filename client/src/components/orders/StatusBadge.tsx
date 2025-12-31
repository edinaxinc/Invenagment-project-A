import { Badge } from "@/components/ui/badge";
import type { OrderStatus, POStatus } from "@shared/models/orders";

interface StatusBadgeProps {
  status: OrderStatus | POStatus | string;
  type?: "order" | "po";
}

const orderStatusConfig: Record<string, { label: string; variant: "default" | "secondary" | "destructive" | "outline" }> = {
  draft: { label: "Draft", variant: "secondary" },
  pending: { label: "Pending Approval", variant: "outline" },
  approved: { label: "Approved", variant: "default" },
  rejected: { label: "Rejected", variant: "destructive" },
  processing: { label: "Processing", variant: "default" },
  shipped: { label: "Shipped", variant: "default" },
  partial_received: { label: "Partially Received", variant: "outline" },
  received: { label: "Received", variant: "default" },
  completed: { label: "Completed", variant: "default" },
  cancelled: { label: "Cancelled", variant: "secondary" },
};

const poStatusConfig: Record<string, { label: string; variant: "default" | "secondary" | "destructive" | "outline" }> = {
  draft: { label: "Draft", variant: "secondary" },
  sent: { label: "Sent", variant: "default" },
  confirmed: { label: "Confirmed", variant: "default" },
  shipped: { label: "Shipped", variant: "default" },
  delivered: { label: "Delivered", variant: "default" },
  cancelled: { label: "Cancelled", variant: "secondary" },
};

export function StatusBadge({ status, type = "order" }: StatusBadgeProps) {
  const config = type === "po" ? poStatusConfig : orderStatusConfig;
  const statusInfo = config[status] || { label: status, variant: "secondary" as const };

  return (
    <Badge variant={statusInfo.variant} data-testid={`badge-status-${status}`}>
      {statusInfo.label}
    </Badge>
  );
}
