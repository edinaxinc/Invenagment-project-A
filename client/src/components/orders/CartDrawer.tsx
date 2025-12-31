import { useState } from "react";
import { useMutation, useQuery } from "@tanstack/react-query";
import { Sheet, SheetContent, SheetHeader, SheetTitle, SheetDescription, SheetFooter } from "@/components/ui/sheet";
import { Button } from "@/components/ui/button";
import { ScrollArea } from "@/components/ui/scroll-area";
import { Separator } from "@/components/ui/separator";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Label } from "@/components/ui/label";
import { useCart, type CartItem } from "@/contexts/CartContext";
import { CartItemCard } from "./CartItemCard";
import { CheckoutModal } from "./CheckoutModal";
import { ShoppingCart, Trash2, Save, Loader2 } from "lucide-react";
import { useToast } from "@/hooks/use-toast";
import { apiRequest, queryClient } from "@/lib/queryClient";
import type { Property } from "@shared/models/properties";

interface CartDrawerProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
}

function getItemPrice(item: CartItem): number {
  const basePrice = parseFloat(item.product.basePrice);
  const adjustment = item.variant ? parseFloat(item.variant.priceAdjustment || "0") : 0;
  return basePrice + adjustment;
}

export function CartDrawer({ open, onOpenChange }: CartDrawerProps) {
  const { items, clearCart, getTotal, getItemCount } = useCart();
  const { toast } = useToast();
  const [checkoutOpen, setCheckoutOpen] = useState(false);
  const [showDraftSave, setShowDraftSave] = useState(false);
  const [selectedPropertyId, setSelectedPropertyId] = useState<number | null>(null);

  const { data: properties = [] } = useQuery<Property[]>({
    queryKey: ["/api/properties"],
  });

  const itemCount = getItemCount();
  const total = getTotal();

  const saveDraftMutation = useMutation({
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
        status: "draft",
        items: orderItems,
      });
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/orders"] });
      clearCart();
      onOpenChange(false);
      setShowDraftSave(false);
      toast({
        title: "Draft Saved",
        description: "Your order has been saved as a draft.",
      });
    },
    onError: (error: Error) => {
      toast({
        title: "Error",
        description: error.message || "Failed to save draft.",
        variant: "destructive",
      });
    },
  });

  const handleCheckout = () => {
    onOpenChange(false);
    setCheckoutOpen(true);
  };

  const handleSaveDraft = () => {
    if (!selectedPropertyId) {
      toast({
        title: "Property Required",
        description: "Please select a property for this draft.",
        variant: "destructive",
      });
      return;
    }
    saveDraftMutation.mutate();
  };

  return (
    <>
      <Sheet open={open} onOpenChange={onOpenChange}>
        <SheetContent className="flex flex-col w-full sm:max-w-md">
          <SheetHeader className="border-b pb-4">
            <div className="flex items-center justify-between gap-2">
              <div className="flex items-center gap-2">
                <ShoppingCart className="h-5 w-5" />
                <SheetTitle>Shopping Cart</SheetTitle>
              </div>
              {items.length > 0 && (
                <Button
                  variant="ghost"
                  size="sm"
                  onClick={clearCart}
                  className="text-muted-foreground"
                  data-testid="button-clear-cart"
                >
                  <Trash2 className="h-4 w-4 mr-1" />
                  Clear
                </Button>
              )}
            </div>
            <SheetDescription>
              {itemCount === 0
                ? "Your cart is empty"
                : `${itemCount} item${itemCount !== 1 ? "s" : ""} in your cart`}
            </SheetDescription>
          </SheetHeader>

          <ScrollArea className="flex-1 -mx-6 px-6">
            {items.length === 0 ? (
              <div className="flex flex-col items-center justify-center py-12 text-center text-muted-foreground">
                <ShoppingCart className="h-12 w-12 mb-4 opacity-50" />
                <p className="text-lg font-medium">No items yet</p>
                <p className="text-sm">Browse products to add items to your cart</p>
              </div>
            ) : (
              <div className="space-y-4 py-4">
                {items.map((item, index) => (
                  <CartItemCard key={`${item.product.id}-${item.variant?.id ?? "base"}-${index}`} item={item} />
                ))}
              </div>
            )}
          </ScrollArea>

          {items.length > 0 && (
            <>
              <Separator />
              <SheetFooter className="flex-col gap-4 pt-4">
                <div className="flex justify-between items-center w-full">
                  <span className="text-muted-foreground">Subtotal</span>
                  <span className="text-xl font-semibold" data-testid="text-cart-total">
                    ${total.toFixed(2)}
                  </span>
                </div>

                {showDraftSave && (
                  <div className="space-y-2 w-full">
                    <Label htmlFor="draft-property">Select Property for Draft</Label>
                    <Select
                      value={selectedPropertyId?.toString() || ""}
                      onValueChange={(value) => setSelectedPropertyId(parseInt(value))}
                    >
                      <SelectTrigger id="draft-property" data-testid="select-draft-property">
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
                )}

                <div className="flex gap-2 w-full">
                  {!showDraftSave ? (
                    <Button
                      variant="outline"
                      className="flex-1"
                      onClick={() => setShowDraftSave(true)}
                      data-testid="button-save-draft-toggle"
                    >
                      <Save className="h-4 w-4 mr-2" />
                      Save as Draft
                    </Button>
                  ) : (
                    <>
                      <Button
                        variant="outline"
                        onClick={() => setShowDraftSave(false)}
                      >
                        Cancel
                      </Button>
                      <Button
                        variant="secondary"
                        className="flex-1"
                        onClick={handleSaveDraft}
                        disabled={saveDraftMutation.isPending || !selectedPropertyId}
                        data-testid="button-save-draft-confirm"
                      >
                        {saveDraftMutation.isPending && <Loader2 className="h-4 w-4 mr-2 animate-spin" />}
                        Save Draft
                      </Button>
                    </>
                  )}
                </div>

                {!showDraftSave && (
                  <Button
                    className="w-full"
                    size="lg"
                    onClick={handleCheckout}
                    data-testid="button-checkout"
                  >
                    Proceed to Checkout
                  </Button>
                )}
              </SheetFooter>
            </>
          )}
        </SheetContent>
      </Sheet>

      <CheckoutModal open={checkoutOpen} onOpenChange={setCheckoutOpen} />
    </>
  );
}
