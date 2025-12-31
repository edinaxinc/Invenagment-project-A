import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Badge } from "@/components/ui/badge";
import { useCart, type CartItem } from "@/contexts/CartContext";
import { Minus, Plus, Trash2 } from "lucide-react";

interface CartItemCardProps {
  item: CartItem;
}

export function CartItemCard({ item }: CartItemCardProps) {
  const { updateQuantity, removeFromCart } = useCart();
  const { product, variant, quantity, purchaseType } = item;

  const basePrice = parseFloat(product.basePrice);
  const adjustment = variant ? parseFloat(variant.priceAdjustment || "0") : 0;
  const unitPrice = basePrice + adjustment;
  const totalPrice = unitPrice * quantity;

  const handleQuantityChange = (newQty: number) => {
    if (newQty >= 1) {
      updateQuantity(product.id, variant?.id, newQty);
    }
  };

  const handleRemove = () => {
    removeFromCart(product.id, variant?.id);
  };

  const variantLabel = variant?.variantCombination
    ? Object.entries(variant.variantCombination as Record<string, string>)
        .map(([, value]) => value)
        .join(" / ")
    : null;

  const purchaseTypeLabels: Record<string, string> = {
    "one-time": "One-time",
    restock: "Restock",
    inventory: "Inventory",
  };

  return (
    <div className="flex gap-3 p-3 bg-muted/30 rounded-md" data-testid={`card-cart-item-${product.id}`}>
      <div className="w-16 h-16 rounded-md overflow-hidden bg-muted flex-shrink-0">
        {product.images && Array.isArray(product.images) && product.images.length > 0 ? (
          <img
            src={product.images[0] as string}
            alt={product.name}
            className="w-full h-full object-cover"
          />
        ) : (
          <div className="w-full h-full flex items-center justify-center text-muted-foreground text-xs">
            No image
          </div>
        )}
      </div>

      <div className="flex-1 min-w-0">
        <div className="flex items-start justify-between gap-2">
          <div className="min-w-0">
            <h4 className="font-medium text-sm truncate" data-testid={`text-cart-item-name-${product.id}`}>
              {product.name}
            </h4>
            {variantLabel && (
              <p className="text-xs text-muted-foreground truncate">{variantLabel}</p>
            )}
            {product.sku && (
              <p className="text-xs text-muted-foreground">SKU: {product.sku}</p>
            )}
          </div>
          <Button
            variant="ghost"
            size="icon"
            className="h-8 w-8 text-muted-foreground"
            onClick={handleRemove}
            data-testid={`button-remove-cart-item-${product.id}`}
          >
            <Trash2 className="h-4 w-4" />
          </Button>
        </div>

        <div className="flex items-center gap-2 mt-1 flex-wrap">
          <Badge variant="secondary" className="text-xs">
            {purchaseTypeLabels[purchaseType] || purchaseType}
          </Badge>
        </div>

        <div className="flex items-center justify-between mt-2 gap-2">
          <div className="flex items-center gap-1">
            <Button
              variant="outline"
              size="icon"
              className="h-7 w-7"
              onClick={() => handleQuantityChange(quantity - 1)}
              disabled={quantity <= 1}
              data-testid={`button-decrease-qty-${product.id}`}
            >
              <Minus className="h-3 w-3" />
            </Button>
            <Input
              type="number"
              value={quantity}
              onChange={(e) => handleQuantityChange(parseInt(e.target.value) || 1)}
              className="w-12 h-7 text-center text-sm"
              min={1}
              data-testid={`input-quantity-${product.id}`}
            />
            <Button
              variant="outline"
              size="icon"
              className="h-7 w-7"
              onClick={() => handleQuantityChange(quantity + 1)}
              data-testid={`button-increase-qty-${product.id}`}
            >
              <Plus className="h-3 w-3" />
            </Button>
          </div>
          <div className="text-right">
            <p className="text-sm font-medium" data-testid={`text-cart-item-total-${product.id}`}>
              ${totalPrice.toFixed(2)}
            </p>
            <p className="text-xs text-muted-foreground">
              ${unitPrice.toFixed(2)} each
            </p>
          </div>
        </div>
      </div>
    </div>
  );
}
