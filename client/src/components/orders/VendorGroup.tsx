import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Store, Package } from "lucide-react";
import type { OrderItemWithRelations } from "@shared/models/orders";

interface VendorGroupProps {
  vendorName: string;
  vendorId: number;
  items: OrderItemWithRelations[];
  showReceiving?: boolean;
  onItemReceive?: (itemId: number, receivedQty: number) => void;
  children?: React.ReactNode;
}

export function VendorGroup({ 
  vendorName, 
  vendorId, 
  items,
  children 
}: VendorGroupProps) {
  const totalItems = items.reduce((sum, item) => sum + item.quantity, 0);
  const subtotal = items.reduce((sum, item) => {
    const price = parseFloat(item.unitPrice);
    return sum + price * item.quantity;
  }, 0);

  return (
    <Card data-testid={`vendor-group-${vendorId}`}>
      <CardHeader className="flex flex-row items-center justify-between gap-2 pb-2">
        <div className="flex items-center gap-2">
          <Store className="h-5 w-5 text-muted-foreground" />
          <CardTitle className="text-base">{vendorName}</CardTitle>
        </div>
        <div className="flex items-center gap-2">
          <Badge variant="secondary" className="flex items-center gap-1">
            <Package className="h-3 w-3" />
            {totalItems} item{totalItems !== 1 ? "s" : ""}
          </Badge>
          <Badge variant="outline" data-testid={`text-vendor-subtotal-${vendorId}`}>
            ${subtotal.toFixed(2)}
          </Badge>
        </div>
      </CardHeader>

      <CardContent className="space-y-3">
        {items.map((item) => (
          <div
            key={item.id}
            className="flex items-start justify-between gap-3 p-3 bg-muted/30 rounded-md"
            data-testid={`order-item-${item.id}`}
          >
            <div className="flex gap-3">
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
              <div className="min-w-0">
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
        ))}
        {children}
      </CardContent>
    </Card>
  );
}
