import { Card, CardContent, CardFooter, CardHeader } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { StatusBadge } from "./StatusBadge";
import { format } from "date-fns";
import { Package, Calendar, DollarSign, ChevronRight } from "lucide-react";
import type { OrderWithRelations } from "@shared/models/orders";

interface OrderCardProps {
  order: OrderWithRelations;
  onClick?: () => void;
  showReceiving?: boolean;
}

export function OrderCard({ order, onClick }: OrderCardProps) {
  const itemCount = order.items?.length || 0;
  const totalAmount = order.items?.reduce((sum, item) => {
    const price = parseFloat(item.unitPrice);
    return sum + price * item.quantity;
  }, 0) || 0;

  return (
    <Card
      className="hover-elevate cursor-pointer"
      onClick={onClick}
      data-testid={`card-order-${order.id}`}
    >
      <CardHeader className="flex flex-row items-start justify-between gap-2 pb-2">
        <div className="space-y-1">
          <h3 className="font-semibold text-lg" data-testid={`text-order-number-${order.id}`}>
            {order.orderNumber}
          </h3>
          <p className="text-sm text-muted-foreground">
            {order.property?.name}
          </p>
        </div>
        <StatusBadge status={order.status} />
      </CardHeader>

      <CardContent className="space-y-3">
        <div className="flex items-center gap-4 text-sm text-muted-foreground">
          <div className="flex items-center gap-1">
            <Calendar className="h-4 w-4" />
            <span>{order.createdAt ? format(new Date(order.createdAt), "MMM d, yyyy") : "N/A"}</span>
          </div>
          <div className="flex items-center gap-1">
            <Package className="h-4 w-4" />
            <span>{itemCount} item{itemCount !== 1 ? "s" : ""}</span>
          </div>
        </div>

        {order.user && (
          <p className="text-sm">
            Requested by: <span className="font-medium">{order.user.firstName} {order.user.lastName}</span>
          </p>
        )}
      </CardContent>

      <CardFooter className="flex items-center justify-between gap-2">
        <div className="flex items-center gap-1 text-lg font-semibold">
          <DollarSign className="h-4 w-4" />
          <span data-testid={`text-order-total-${order.id}`}>{totalAmount.toFixed(2)}</span>
        </div>
        <Button variant="ghost" size="sm" className="gap-1">
          View Details
          <ChevronRight className="h-4 w-4" />
        </Button>
      </CardFooter>
    </Card>
  );
}
