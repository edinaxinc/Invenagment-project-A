import { useState } from "react";
import { useMutation } from "@tanstack/react-query";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { ScrollArea } from "@/components/ui/scroll-area";
import { Separator } from "@/components/ui/separator";
import { Textarea } from "@/components/ui/textarea";
import { useToast } from "@/hooks/use-toast";
import { StatusBadge } from "./StatusBadge";
import { VendorGroup } from "./VendorGroup";
import { format } from "date-fns";
import { Calendar, User, Building2, DollarSign, Loader2 } from "lucide-react";
import { apiRequest, queryClient } from "@/lib/queryClient";
import type { OrderWithRelations, OrderStatus } from "@shared/models/orders";

interface OrderDetailProps {
  order: OrderWithRelations | null;
  open: boolean;
  onOpenChange: (open: boolean) => void;
  isAdmin?: boolean;
  showReceiving?: boolean;
}

export function OrderDetail({ order, open, onOpenChange, isAdmin = false, showReceiving = false }: OrderDetailProps) {
  const { toast } = useToast();
  const [rejectReason, setRejectReason] = useState("");
  const [showRejectInput, setShowRejectInput] = useState(false);

  const statusMutation = useMutation({
    mutationFn: async ({ status, rejectedReason }: { status: OrderStatus; rejectedReason?: string }) => {
      return apiRequest("POST", `/api/orders/${order?.id}/status`, { status, rejectedReason });
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/orders"] });
      onOpenChange(false);
      toast({
        title: "Order Updated",
        description: "Order status has been updated successfully.",
      });
    },
    onError: () => {
      toast({
        title: "Error",
        description: "Failed to update order status.",
        variant: "destructive",
      });
    },
  });

  if (!order) return null;

  const itemsByVendor = order.items?.reduce((acc, item) => {
    const vendorId = item.vendorId;
    const vendorName = item.vendor?.name || "Unknown Vendor";
    if (!acc[vendorId]) {
      acc[vendorId] = { vendorName, items: [] };
    }
    acc[vendorId].items.push(item);
    return acc;
  }, {} as Record<number, { vendorName: string; items: typeof order.items }>) || {};

  const totalAmount = order.items?.reduce((sum, item) => {
    const price = parseFloat(item.unitPrice);
    return sum + price * item.quantity;
  }, 0) || 0;

  const handleApprove = () => {
    statusMutation.mutate({ status: "approved" });
  };

  const handleReject = () => {
    if (!rejectReason.trim()) {
      toast({
        title: "Reason Required",
        description: "Please provide a reason for rejection.",
        variant: "destructive",
      });
      return;
    }
    statusMutation.mutate({ status: "rejected", rejectedReason: rejectReason });
  };

  const handleCancel = () => {
    statusMutation.mutate({ status: "cancelled" });
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-3xl max-h-[90vh] flex flex-col">
        <DialogHeader>
          <div className="flex items-start justify-between gap-2 flex-wrap">
            <div>
              <DialogTitle className="text-xl" data-testid="text-order-detail-number">
                {order.orderNumber}
              </DialogTitle>
              <DialogDescription className="mt-1">
                Order details and status
              </DialogDescription>
            </div>
            <StatusBadge status={order.status} />
          </div>
        </DialogHeader>

        <ScrollArea className="flex-1 -mx-6 px-6">
          <div className="space-y-6 pb-4">
            <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
              <div className="space-y-1">
                <p className="text-xs text-muted-foreground flex items-center gap-1">
                  <Calendar className="h-3 w-3" /> Created
                </p>
                <p className="text-sm font-medium">
                  {order.createdAt ? format(new Date(order.createdAt), "MMM d, yyyy h:mm a") : "N/A"}
                </p>
              </div>
              <div className="space-y-1">
                <p className="text-xs text-muted-foreground flex items-center gap-1">
                  <User className="h-3 w-3" /> Requested By
                </p>
                <p className="text-sm font-medium">
                  {order.user?.firstName} {order.user?.lastName}
                </p>
              </div>
              <div className="space-y-1">
                <p className="text-xs text-muted-foreground flex items-center gap-1">
                  <Building2 className="h-3 w-3" /> Property
                </p>
                <p className="text-sm font-medium">{order.property?.name}</p>
              </div>
              <div className="space-y-1">
                <p className="text-xs text-muted-foreground flex items-center gap-1">
                  <DollarSign className="h-3 w-3" /> Total
                </p>
                <p className="text-sm font-medium" data-testid="text-order-detail-total">
                  ${totalAmount.toFixed(2)}
                </p>
              </div>
            </div>

            {order.approvedBy && order.approver && (
              <div className="p-3 bg-muted/50 rounded-md">
                <p className="text-sm">
                  <span className="text-muted-foreground">Approved by:</span>{" "}
                  <span className="font-medium">
                    {order.approver.firstName} {order.approver.lastName}
                  </span>
                  {order.approvedAt && (
                    <span className="text-muted-foreground">
                      {" "}on {format(new Date(order.approvedAt), "MMM d, yyyy")}
                    </span>
                  )}
                </p>
              </div>
            )}

            {order.rejectedReason && (
              <div className="p-3 bg-destructive/10 border border-destructive/20 rounded-md">
                <p className="text-sm font-medium text-destructive">Rejection Reason:</p>
                <p className="text-sm mt-1">{order.rejectedReason}</p>
              </div>
            )}

            <Separator />

            <div className="space-y-4">
              <h3 className="font-semibold">Order Items by Vendor</h3>
              {Object.entries(itemsByVendor).map(([vendorId, { vendorName, items }]) => (
                <VendorGroup
                  key={vendorId}
                  vendorId={parseInt(vendorId)}
                  orderId={order.id}
                  vendorName={vendorName}
                  items={items}
                  showReceiving={showReceiving && ["approved", "processing", "shipped", "partial_received"].includes(order.status)}
                  isAdmin={isAdmin}
                />
              ))}
            </div>

            {showRejectInput && (
              <div className="space-y-2">
                <label className="text-sm font-medium">Rejection Reason</label>
                <Textarea
                  placeholder="Please provide a reason for rejection..."
                  value={rejectReason}
                  onChange={(e) => setRejectReason(e.target.value)}
                  data-testid="input-reject-reason"
                />
              </div>
            )}

            {order.notes && (
              <div className="space-y-2">
                <h3 className="font-semibold">Notes</h3>
                <p className="text-sm text-muted-foreground">{order.notes}</p>
              </div>
            )}
          </div>
        </ScrollArea>

        <DialogFooter className="flex-wrap gap-2">
          {isAdmin && order.status === "pending" && (
            <>
              {!showRejectInput ? (
                <>
                  <Button
                    variant="outline"
                    onClick={() => setShowRejectInput(true)}
                    data-testid="button-reject-order"
                  >
                    Reject
                  </Button>
                  <Button
                    onClick={handleApprove}
                    disabled={statusMutation.isPending}
                    data-testid="button-approve-order"
                  >
                    {statusMutation.isPending && <Loader2 className="h-4 w-4 mr-2 animate-spin" />}
                    Approve Order
                  </Button>
                </>
              ) : (
                <>
                  <Button
                    variant="outline"
                    onClick={() => setShowRejectInput(false)}
                  >
                    Cancel
                  </Button>
                  <Button
                    variant="destructive"
                    onClick={handleReject}
                    disabled={statusMutation.isPending}
                    data-testid="button-confirm-reject"
                  >
                    {statusMutation.isPending && <Loader2 className="h-4 w-4 mr-2 animate-spin" />}
                    Confirm Rejection
                  </Button>
                </>
              )}
            </>
          )}

          {!isAdmin && order.status === "pending" && (
            <Button
              variant="outline"
              onClick={handleCancel}
              disabled={statusMutation.isPending}
              data-testid="button-cancel-order"
            >
              {statusMutation.isPending && <Loader2 className="h-4 w-4 mr-2 animate-spin" />}
              Cancel Order
            </Button>
          )}

          <Button variant="outline" onClick={() => onOpenChange(false)}>
            Close
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
