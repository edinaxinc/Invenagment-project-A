import { useState } from "react";
import { Sheet, SheetContent, SheetHeader, SheetTitle, SheetDescription, SheetFooter } from "@/components/ui/sheet";
import { Button } from "@/components/ui/button";
import { ScrollArea } from "@/components/ui/scroll-area";
import { Separator } from "@/components/ui/separator";
import { useCart } from "@/contexts/CartContext";
import { CartItemCard } from "./CartItemCard";
import { CheckoutModal } from "./CheckoutModal";
import { ShoppingCart, Trash2 } from "lucide-react";

interface CartDrawerProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
}

export function CartDrawer({ open, onOpenChange }: CartDrawerProps) {
  const { items, clearCart, getTotal, getItemCount } = useCart();
  const [checkoutOpen, setCheckoutOpen] = useState(false);

  const itemCount = getItemCount();
  const total = getTotal();

  const handleCheckout = () => {
    onOpenChange(false);
    setCheckoutOpen(true);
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
                <Button
                  className="w-full"
                  size="lg"
                  onClick={handleCheckout}
                  data-testid="button-checkout"
                >
                  Proceed to Checkout
                </Button>
              </SheetFooter>
            </>
          )}
        </SheetContent>
      </Sheet>

      <CheckoutModal open={checkoutOpen} onOpenChange={setCheckoutOpen} />
    </>
  );
}
