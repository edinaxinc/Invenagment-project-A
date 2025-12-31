import { useState } from "react";
import { useMutation, useQuery } from "@tanstack/react-query";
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
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { useToast } from "@/hooks/use-toast";
import { useCart, type CartItem } from "@/contexts/CartContext";
import { useAuth } from "@/hooks/use-auth";
import { useAdminView } from "@/contexts/AdminViewContext";
import { CartItemCard } from "./CartItemCard";
import { ShoppingCart, Loader2, Store, Package, DollarSign, AlertCircle, Send, FileCheck } from "lucide-react";
import { apiRequest, queryClient } from "@/lib/queryClient";
import type { Property } from "@shared/models/properties";

interface CheckoutModalProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
}

function getItemPrice(item: CartItem): number {
  const basePrice = parseFloat(item.product.basePrice);
  const adjustment = item.variant ? parseFloat(item.variant.priceAdjustment || "0") : 0;
  return basePrice + adjustment;
}

function getItemKey(item: CartItem): string {
  return `${item.product.id}-${item.variant?.id || "no-variant"}-${item.purchaseType}`;
}

export function CheckoutModal({ open, onOpenChange }: CheckoutModalProps) {
  const { toast } = useToast();
  const { user } = useAuth();
  const { isAdminView } = useAdminView();
  const { items, getTotal, clearCart } = useCart();
  const [selectedPropertyId, setSelectedPropertyId] = useState<number | null>(null);
  const [notes, setNotes] = useState("");
  const [isSubmitting, setIsSubmitting] = useState(false);

  const isAdmin = user?.role === "admin" && isAdminView;

  const { data: properties = [] } = useQuery<Property[]>({
    queryKey: ["/api/properties"],
  });

  const itemsByVendor = items.reduce((acc, item) => {
    const vendorId = item.product.vendorId;
    const vendorName = item.product.vendor?.name || "Unknown Vendor";
    if (!acc[vendorId]) {
      acc[vendorId] = { vendorName, items: [] };
    }
    acc[vendorId].items.push(item);
    return acc;
  }, {} as Record<number, { vendorName: string; items: CartItem[] }>);

  const vendorCount = Object.keys(itemsByVendor).length;
  const totalItems = items.reduce((sum, item) => sum + item.quantity, 0);
  const totalAmount = getTotal();

  const createOrderMutation = useMutation({
    mutationFn: async () => {
      if (!selectedPropertyId) {
        throw new Error("Please select a property");
      }

      const orderItems = items.map((item) => ({
        productId: item.product.id,
        productVariantId: item.variant?.id,
        vendorId: item.product.vendorId,
        unitId: item.unitId,
        quantity: item.quantity,
        unitPrice: getItemPrice(item).toString(),
        purchaseType: item.purchaseType,
        notes: item.notes,
      }));

      return apiRequest("POST", "/api/orders", {
        propertyId: selectedPropertyId,
        notes,
        status: isAdmin ? "approved" : "pending",
        items: orderItems,
      });
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/orders"] });
      clearCart();
      onOpenChange(false);
      toast({
        title: isAdmin ? "Order Placed" : "Request Submitted",
        description: isAdmin 
          ? "Your order has been placed and approved."
          : "Your purchase request has been submitted for approval.",
      });
    },
    onError: (error: Error) => {
      toast({
        title: "Error",
        description: error.message || "Failed to create order.",
        variant: "destructive",
      });
    },
  });

  const handleSubmit = async () => {
    if (!selectedPropertyId) {
      toast({
        title: "Property Required",
        description: "Please select a property for this order.",
        variant: "destructive",
      });
      return;
    }

    if (items.length === 0) {
      toast({
        title: "Cart Empty",
        description: "Please add items to your cart before checking out.",
        variant: "destructive",
      });
      return;
    }

    setIsSubmitting(true);
    try {
      await createOrderMutation.mutateAsync();
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-2xl max-h-[90vh] flex flex-col">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2">
            <ShoppingCart className="h-5 w-5" />
            Checkout
          </DialogTitle>
          <DialogDescription>
            {isAdmin 
              ? "Review and place your order" 
              : "Review your order before submitting for approval"}
          </DialogDescription>
        </DialogHeader>

        {items.length === 0 ? (
          <div className="flex flex-col items-center justify-center py-12 text-center text-muted-foreground">
            <Package className="h-12 w-12 mb-4 opacity-50" />
            <p className="text-lg font-medium">Your cart is empty</p>
            <p className="text-sm">Add items to your cart before checking out</p>
          </div>
        ) : (
          <>
            <ScrollArea className="flex-1 -mx-6 px-6">
              <div className="space-y-6 pb-4">
                <div className="grid grid-cols-3 gap-4 p-4 bg-muted/50 rounded-lg">
                  <div className="text-center">
                    <p className="text-2xl font-bold">{vendorCount}</p>
                    <p className="text-xs text-muted-foreground">Vendor{vendorCount !== 1 ? "s" : ""}</p>
                  </div>
                  <div className="text-center">
                    <p className="text-2xl font-bold">{totalItems}</p>
                    <p className="text-xs text-muted-foreground">Item{totalItems !== 1 ? "s" : ""}</p>
                  </div>
                  <div className="text-center">
                    <p className="text-2xl font-bold">${totalAmount.toFixed(2)}</p>
                    <p className="text-xs text-muted-foreground">Total</p>
                  </div>
                </div>

                <div className="space-y-2">
                  <Label htmlFor="property">Property *</Label>
                  <Select
                    value={selectedPropertyId?.toString() || ""}
                    onValueChange={(value) => setSelectedPropertyId(parseInt(value))}
                  >
                    <SelectTrigger id="property" data-testid="select-checkout-property">
                      <SelectValue placeholder="Select a property" />
                    </SelectTrigger>
                    <SelectContent>
                      {properties.map((property) => (
                        <SelectItem key={property.id} value={property.id.toString()}>
                          {property.name}
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </div>

                <Separator />

                <div className="space-y-4">
                  <h3 className="font-semibold flex items-center gap-2">
                    <Store className="h-4 w-4" />
                    Items by Vendor
                  </h3>

                  {Object.entries(itemsByVendor).map(([vendorId, { vendorName, items: vendorItems }]) => {
                    const vendorSubtotal = vendorItems.reduce(
                      (sum, item) => sum + getItemPrice(item) * item.quantity,
                      0
                    );

                    return (
                      <div key={vendorId} className="border rounded-lg p-4 space-y-3">
                        <div className="flex items-center justify-between gap-2">
                          <h4 className="font-medium">{vendorName}</h4>
                          <span className="text-sm text-muted-foreground">
                            ${vendorSubtotal.toFixed(2)}
                          </span>
                        </div>
                        <div className="space-y-2">
                          {vendorItems.map((item) => (
                            <CartItemCard
                              key={getItemKey(item)}
                              item={item}
                            />
                          ))}
                        </div>
                      </div>
                    );
                  })}
                </div>

                <Separator />

                <div className="space-y-2">
                  <Label htmlFor="notes">Order Notes (Optional)</Label>
                  <Textarea
                    id="notes"
                    placeholder="Add any special instructions or notes for this order..."
                    value={notes}
                    onChange={(e) => setNotes(e.target.value)}
                    data-testid="input-checkout-notes"
                  />
                </div>

                <div className="p-3 bg-muted/50 rounded-lg flex items-start gap-2 text-sm">
                  <AlertCircle className="h-4 w-4 mt-0.5 text-muted-foreground flex-shrink-0" />
                  <p className="text-muted-foreground">
                    {isAdmin 
                      ? "As an admin, your order will be automatically approved and processed."
                      : "Your order will be submitted for admin approval. You will be notified once it has been reviewed."}
                  </p>
                </div>
              </div>
            </ScrollArea>

            <Separator />

            <DialogFooter className="flex-col sm:flex-row gap-2">
              <div className="flex items-center gap-2 mr-auto">
                <DollarSign className="h-5 w-5 text-muted-foreground" />
                <span className="text-lg font-bold" data-testid="text-checkout-total">
                  ${totalAmount.toFixed(2)}
                </span>
              </div>
              <Button variant="outline" onClick={() => onOpenChange(false)}>
                Continue Shopping
              </Button>
              <Button
                onClick={handleSubmit}
                disabled={isSubmitting || !selectedPropertyId || items.length === 0}
                data-testid="button-submit-order"
              >
                {isSubmitting && <Loader2 className="h-4 w-4 mr-2 animate-spin" />}
                {isAdmin ? (
                  <>
                    <FileCheck className="h-4 w-4 mr-2" />
                    Place Order
                  </>
                ) : (
                  <>
                    <Send className="h-4 w-4 mr-2" />
                    Send Purchase Request
                  </>
                )}
              </Button>
            </DialogFooter>
          </>
        )}
      </DialogContent>
    </Dialog>
  );
}
