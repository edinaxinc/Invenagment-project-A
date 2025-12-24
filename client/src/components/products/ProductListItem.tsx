import { Package, ShoppingCart, Eye, MoreVertical } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import type { ProductWithRelations } from "@shared/models/products";

interface ProductListItemProps {
  product: ProductWithRelations;
  onView: (product: ProductWithRelations) => void;
  onAddToCart?: (product: ProductWithRelations) => void;
  onEdit?: (product: ProductWithRelations) => void;
  onDelete?: (product: ProductWithRelations) => void;
  showAddToCart?: boolean;
  showActions?: boolean;
}

const accessTypeBadgeMap: Record<string, { label: string; variant: "secondary" | "outline" }> = {
  general: { label: "General", variant: "secondary" },
  property_specific: { label: "Property Only", variant: "outline" },
  unit_specific: { label: "Unit Only", variant: "outline" },
};

export function ProductListItem({
  product,
  onView,
  onAddToCart,
  onEdit,
  onDelete,
  showAddToCart = true,
  showActions = false,
}: ProductListItemProps) {
  const images = (product.images as string[] | null) || [];
  const primaryImage = images.length > 0 ? images[0] : null;
  
  const basePrice = parseFloat(product.basePrice);
  const badge = accessTypeBadgeMap[product.accessType] || { label: product.accessType, variant: "secondary" as const };

  return (
    <div
      className="flex items-center gap-4 p-4 border rounded-lg hover-elevate cursor-pointer"
      onClick={() => onView(product)}
      data-testid={`row-product-${product.id}`}
    >
      <div className="w-16 h-16 rounded-md overflow-hidden bg-muted flex-shrink-0">
        {primaryImage ? (
          <img
            src={primaryImage}
            alt={product.name}
            className="w-full h-full object-cover"
          />
        ) : (
          <div className="w-full h-full flex items-center justify-center">
            <Package className="h-6 w-6 text-muted-foreground" />
          </div>
        )}
      </div>

      <div className="flex-1 min-w-0">
        <div className="flex items-center gap-2 flex-wrap">
          <h3 className="font-medium truncate">{product.name}</h3>
          <Badge variant={badge.variant}>{badge.label}</Badge>
        </div>
        <p className="text-sm text-muted-foreground truncate">
          {product.category?.name || "Uncategorized"} | {product.vendor?.name}
        </p>
        {product.hasVariants && product.variants && (
          <p className="text-xs text-muted-foreground mt-1">
            {product.variants.length} variant{product.variants.length > 1 ? "s" : ""}
          </p>
        )}
      </div>

      <div className="flex items-center gap-4">
        <span className="text-lg font-bold whitespace-nowrap">
          ${basePrice.toFixed(2)}
        </span>

        <div className="flex items-center gap-1">
          <Button
            variant="ghost"
            size="icon"
            onClick={(e) => {
              e.stopPropagation();
              onView(product);
            }}
            data-testid={`button-view-product-${product.id}`}
          >
            <Eye className="h-4 w-4" />
          </Button>

          {showAddToCart && onAddToCart && (
            <Button
              variant="default"
              size="icon"
              onClick={(e) => {
                e.stopPropagation();
                onAddToCart(product);
              }}
              data-testid={`button-add-to-cart-${product.id}`}
            >
              <ShoppingCart className="h-4 w-4" />
            </Button>
          )}

          {showActions && (onEdit || onDelete) && (
            <DropdownMenu>
              <DropdownMenuTrigger asChild>
                <Button
                  variant="ghost"
                  size="icon"
                  onClick={(e) => e.stopPropagation()}
                  data-testid={`button-more-product-${product.id}`}
                >
                  <MoreVertical className="h-4 w-4" />
                </Button>
              </DropdownMenuTrigger>
              <DropdownMenuContent align="end">
                {onEdit && (
                  <DropdownMenuItem
                    onClick={(e) => {
                      e.stopPropagation();
                      onEdit(product);
                    }}
                    data-testid={`menu-edit-product-${product.id}`}
                  >
                    Edit
                  </DropdownMenuItem>
                )}
                {onDelete && (
                  <DropdownMenuItem
                    onClick={(e) => {
                      e.stopPropagation();
                      onDelete(product);
                    }}
                    className="text-destructive"
                    data-testid={`menu-delete-product-${product.id}`}
                  >
                    Delete
                  </DropdownMenuItem>
                )}
              </DropdownMenuContent>
            </DropdownMenu>
          )}
        </div>
      </div>
    </div>
  );
}
