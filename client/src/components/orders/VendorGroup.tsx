import { useState } from "react";
import { useMutation } from "@tanstack/react-query";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Checkbox } from "@/components/ui/checkbox";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Store, Package, Check, Loader2 } from "lucide-react";
import { apiRequest, queryClient } from "@/lib/queryClient";
import { useToast } from "@/hooks/use-toast";
import type { OrderItemWithRelations } from "@shared/models/orders";

interface VendorGroupProps {
  vendorName: string;
  vendorId: number;
  orderId?: number;
  items: OrderItemWithRelations[];
  showReceiving?: boolean;
  isAdmin?: boolean;
  onApproveGroup?: () => void;
  onRejectGroup?: () => void;
  onItemReceived?: () => void;
  children?: React.ReactNode;
}

export function VendorGroup({ 
  vendorName, 
  vendorId, 
  orderId,
  items,
  showReceiving = false,
  isAdmin = false,
  onApproveGroup,
  onRejectGroup,
  onItemReceived,
  children 
}: VendorGroupProps) {
  const { toast } = useToast();
  const [receivedItems, setReceivedItems] = useState<Record<number, number>>({});

  const totalItems = items.reduce((sum, item) => sum + item.quantity, 0);
  const subtotal = items.reduce((sum, item) => {
    const price = parseFloat(item.unitPrice);
    return sum + price * item.quantity;
  }, 0);

  const receiveMutation = useMutation({
    mutationFn: async ({ itemId, receivedQuantity }: { itemId: number; receivedQuantity: number }) => {
      return apiRequest("POST", `/api/order-items/${itemId}/receive`, { receivedQuantity });
    },
    onSuccess: () => {
      // Invalidate all order-related queries
      queryClient.invalidateQueries({ queryKey: ["/api/orders"], exact: false });
      onItemReceived?.();
      toast({
        title: "Item Received",
        description: "Item has been marked as received.",
      });
    },
    onError: () => {
      toast({
        title: "Error",
        description: "Failed to mark item as received.",
        variant: "destructive",
      });
    },
  });

  const handleReceiveItem = (itemId: number, maxQty: number) => {
    const qty = receivedItems[itemId] ?? maxQty;
    receiveMutation.mutate({ itemId, receivedQuantity: qty });
  };

  const handleQuantityChange = (itemId: number, value: string) => {
    const qty = parseInt(value) || 0;
    setReceivedItems(prev => ({ ...prev, [itemId]: qty }));
  };

  const allItemsReceived = items.every(
    item => (item.receivedQuantity || 0) >= item.quantity
  );

  return (
    <Card data-testid={`vendor-group-${vendorId}`}>
      <CardHeader className="flex flex-row items-center justify-between gap-2 pb-2 flex-wrap">
        <div className="flex items-center gap-2">
          <Store className="h-5 w-5 text-muted-foreground" />
          <CardTitle className="text-base">{vendorName}</CardTitle>
        </div>
        <div className="flex items-center gap-2 flex-wrap">
          <Badge variant="secondary" className="flex items-center gap-1">
            <Package className="h-3 w-3" />
            {totalItems} item{totalItems !== 1 ? "s" : ""}
          </Badge>
          <Badge variant="outline" data-testid={`text-vendor-subtotal-${vendorId}`}>
            ${subtotal.toFixed(2)}
          </Badge>
          {allItemsReceived && (
            <Badge variant="default" className="bg-green-600">
              <Check className="h-3 w-3 mr-1" />
              Received
            </Badge>
          )}
        </div>
      </CardHeader>

      <CardContent className="space-y-3">
        {items.map((item) => {
          const isFullyReceived = (item.receivedQuantity || 0) >= item.quantity;
          const receivedQty = item.receivedQuantity || 0;

          return (
            <div
              key={item.id}
              className={`flex items-start justify-between gap-3 p-3 rounded-md ${
                isFullyReceived ? "bg-green-500/10 border border-green-500/20" : "bg-muted/30"
              }`}
              data-testid={`order-item-${item.id}`}
            >
              <div className="flex gap-3 flex-1">
                {showReceiving && (
                  <div className="flex items-center">
                    <Checkbox
                      checked={isFullyReceived}
                      disabled={isFullyReceived || receiveMutation.isPending}
                      onCheckedChange={() => handleReceiveItem(item.id, item.quantity)}
                      data-testid={`checkbox-receive-${item.id}`}
                    />
                  </div>
                )}
                <div className="w-12 h-12 rounded-md overflow-hidden bg-muted flex-shrink-0">
                  {item.product?.images && Array.isArray(item.product.images) && item.product.images.length > 0 ? (
                    <img
                      src={item.product.images[0] as string}
                      alt={item.product.name}
                      className="w-full h-full object-cover"
                    />
                  ) : (
                    <div className="w-full h-full flex items-center justify-center text-muted-foreground text-xs">
                      <Package className="h-4 w-4" />
                    </div>
                  )}
                </div>
                <div className="min-w-0 flex-1">
                  <p className="font-medium text-sm truncate">{item.product?.name}</p>
                  {item.productVariant?.sku && (
                    <p className="text-xs text-muted-foreground">SKU: {item.productVariant.sku}</p>
                  )}
                  {item.unit && (
                    <p className="text-xs text-muted-foreground">Unit: {item.unit.name}</p>
                  )}
                  {item.notes && (
                    <p className="text-xs text-muted-foreground italic mt-1">{item.notes}</p>
                  )}
                  {showReceiving && !isFullyReceived && (
                    <div className="flex items-center gap-2 mt-2">
                      <Label className="text-xs">Qty to receive:</Label>
                      <Input
                        type="number"
                        min={0}
                        max={item.quantity - receivedQty}
                        value={receivedItems[item.id] ?? (item.quantity - receivedQty)}
                        onChange={(e) => handleQuantityChange(item.id, e.target.value)}
                        className="w-16 h-7 text-xs"
                        data-testid={`input-receive-qty-${item.id}`}
                      />
                      <Button
                        size="sm"
                        variant="outline"
                        onClick={() => handleReceiveItem(item.id, receivedItems[item.id] ?? (item.quantity - receivedQty))}
                        disabled={receiveMutation.isPending}
                        data-testid={`button-receive-${item.id}`}
                      >
                        {receiveMutation.isPending ? (
                          <Loader2 className="h-3 w-3 animate-spin" />
                        ) : (
                          "Receive"
                        )}
                      </Button>
                    </div>
                  )}
                  {showReceiving && receivedQty > 0 && receivedQty < item.quantity && (
                    <p className="text-xs text-amber-600 mt-1">
                      Partially received: {receivedQty} of {item.quantity}
                    </p>
                  )}
                </div>
              </div>
              <div className="text-right flex-shrink-0">
                <p className="font-medium text-sm">
                  ${(parseFloat(item.unitPrice) * item.quantity).toFixed(2)}
                </p>
                <p className="text-xs text-muted-foreground">
                  {item.quantity} x ${parseFloat(item.unitPrice).toFixed(2)}
                </p>
              </div>
            </div>
          );
        })}

        {isAdmin && (onApproveGroup || onRejectGroup) && (
          <div className="flex gap-2 pt-2 border-t">
            {onRejectGroup && (
              <Button variant="outline" size="sm" onClick={onRejectGroup} data-testid={`button-reject-group-${vendorId}`}>
                Reject Group
              </Button>
            )}
            {onApproveGroup && (
              <Button size="sm" onClick={onApproveGroup} data-testid={`button-approve-group-${vendorId}`}>
                Approve & Send PO
              </Button>
            )}
          </div>
        )}

        {children}
      </CardContent>
    </Card>
  );
}
