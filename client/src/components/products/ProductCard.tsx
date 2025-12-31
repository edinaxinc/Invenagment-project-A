import { useState } from "react";
import { Package, ShoppingCart, Eye, Trash2 } from "lucide-react";
import { useMutation } from "@tanstack/react-query";
import { Card, CardContent } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { ConfirmDialog } from "@/components/common/ConfirmDialog";
import { useToast } from "@/hooks/use-toast";
import { apiRequest, queryClient } from "@/lib/queryClient";
import type { ProductWithRelations } from "@shared/models/products";

interface ProductCardProps {
  product: ProductWithRelations;
  onView: (product: ProductWithRelations) => void;
  onAddToCart?: (product: ProductWithRelations) => void;
  showAddToCart?: boolean;
  showActions?: boolean;
}

const accessTypeBadgeMap: Record<string, { label: string; variant: "secondary" | "outline" }> = {
  general: { label: "General", variant: "secondary" },
  property_specific: { label: "Property Only", variant: "outline" },
  unit_specific: { label: "Unit Only", variant: "outline" },
};

export function ProductCard({
  product,
  onView,
  onAddToCart,
  showAddToCart = true,
  showActions = false,
}: ProductCardProps) {
  const { toast } = useToast();
  const [deleteDialogOpen, setDeleteDialogOpen] = useState(false);

  const images = (product.images as string[] | null) || [];
  const hasImages = images.length > 0;
  const primaryImage = hasImages ? images[0] : null;
  
  const basePrice = parseFloat(product.basePrice);
  const variantAdjustments = product.variants?.map((v) => 
    parseFloat(v.priceAdjustment || "0")
  ) || [];
  const lowestTotal = variantAdjustments.length > 0 
    ? basePrice + Math.min(...variantAdjustments)
    : basePrice;

  const badge = accessTypeBadgeMap[product.accessType] || { label: product.accessType, variant: "secondary" as const };

  const deleteMutation = useMutation({
    mutationFn: () => apiRequest("DELETE", `/api/products/${product.id}`),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/products"] });
      toast({ title: "Product deleted successfully" });
      setDeleteDialogOpen(false);
    },
    onError: () => {
      toast({ title: "Failed to delete product", variant: "destructive" });
    },
  });

  return (
    <>
      <Card
        className="group overflow-visible hover-elevate cursor-pointer"
        onClick={() => onView(product)}
        data-testid={`card-product-${product.id}`}
      >
        <div className="aspect-[4/3] overflow-hidden rounded-t-lg bg-muted">
          {primaryImage ? (
            <img
              src={primaryImage}
              alt={product.name}
              className="w-full h-full object-cover transition-transform group-hover:scale-105"
            />
          ) : (
            <div className="w-full h-full flex items-center justify-center">
              <Package className="h-12 w-12 text-muted-foreground" />
            </div>
          )}
        </div>
        <CardContent className="p-4">
          <div className="space-y-2">
            <div className="flex items-start justify-between gap-2">
              <h3 className="font-medium text-sm line-clamp-2">{product.name}</h3>
              <Badge variant={badge.variant} className="shrink-0">
                {badge.label}
              </Badge>
            </div>

            {product.category && (
              <p className="text-xs text-muted-foreground">{product.category.name}</p>
            )}

            <div className="flex items-center justify-between gap-2 pt-2">
              <div>
                <span className="text-lg font-bold">
                  ${lowestTotal.toFixed(2)}
                  {product.variants && product.variants.length > 1 && (
                    <span className="text-xs font-normal text-muted-foreground ml-1">
                      +
                    </span>
                  )}
                </span>
              </div>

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
                {showActions && (
                  <Button
                    variant="ghost"
                    size="icon"
                    onClick={(e) => {
                      e.stopPropagation();
                      setDeleteDialogOpen(true);
                    }}
                    data-testid={`button-delete-product-${product.id}`}
                  >
                    <Trash2 className="h-4 w-4 text-destructive" />
                  </Button>
                )}
              </div>
            </div>

            {product.vendor && (
              <p className="text-xs text-muted-foreground truncate">
                Vendor: {product.vendor.name}
              </p>
            )}

            {product.hasVariants && product.variants && product.variants.length > 0 && (
              <p className="text-xs text-muted-foreground">
                {product.variants.length} variant{product.variants.length > 1 ? "s" : ""}
              </p>
            )}
          </div>
        </CardContent>
      </Card>

      <ConfirmDialog
        open={deleteDialogOpen}
        onOpenChange={setDeleteDialogOpen}
        title="Delete Product"
        description={`Are you sure you want to delete "${product.name}"? This action cannot be undone.`}
        confirmText="Delete"
        variant="destructive"
        onConfirm={() => deleteMutation.mutate()}
        isLoading={deleteMutation.isPending}
      />
    </>
  );
}
