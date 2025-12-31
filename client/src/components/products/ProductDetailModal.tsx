import { useState } from "react";
import { useLocation } from "wouter";
import { ShoppingCart, Package, ChevronDown, ChevronRight, Settings } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogDescription,
} from "@/components/ui/dialog";
import { Card, CardContent } from "@/components/ui/card";
import { Collapsible, CollapsibleContent, CollapsibleTrigger } from "@/components/ui/collapsible";
import { ImageSlider } from "./ImageSlider";
import { useAuth } from "@/hooks/use-auth";
import { useAdminView } from "@/contexts/AdminViewContext";
import type { ProductWithRelations } from "@shared/models/products";

interface ProductDetailModalProps {
  product: ProductWithRelations | null;
  open: boolean;
  onClose: () => void;
  onAddToCart?: (product: ProductWithRelations) => void;
  showAddToCart?: boolean;
}

const accessTypeBadgeMap: Record<string, { label: string; variant: "secondary" | "outline" }> = {
  general: { label: "General", variant: "secondary" },
  property_specific: { label: "Property Only", variant: "outline" },
  unit_specific: { label: "Unit Only", variant: "outline" },
};

export function ProductDetailModal({
  product,
  open,
  onClose,
  onAddToCart,
  showAddToCart = true,
}: ProductDetailModalProps) {
  const { user } = useAuth();
  const { isAdminView } = useAdminView();
  const [, setLocation] = useLocation();
  const [alternateOpen, setAlternateOpen] = useState(false);
  
  const isAdmin = user?.role === "admin" && isAdminView;

  if (!product) return null;

  const images = (product.images as string[] | null) || [];
  const basePrice = parseFloat(product.basePrice);
  const badge = accessTypeBadgeMap[product.accessType] || { label: product.accessType, variant: "secondary" as const };

  const handleManageProduct = () => {
    onClose();
    setLocation(`/products/management?edit=${product.id}`);
  };

  return (
    <Dialog open={open} onOpenChange={onClose}>
      <DialogContent className="max-w-4xl max-h-[90vh] overflow-y-auto">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2 flex-wrap">
            {product.name}
            <Badge variant={badge.variant}>{badge.label}</Badge>
          </DialogTitle>
          <DialogDescription>
            {product.vendor?.name} {product.category && `| ${product.category.name}`}
            {product.sku && ` | SKU: ${product.sku}`}
          </DialogDescription>
        </DialogHeader>

        <div className="grid md:grid-cols-2 gap-6 py-4">
          <div>
            {images.length > 0 ? (
              <ImageSlider images={images} alt={product.name} showThumbnails />
            ) : (
              <div className="aspect-[4/3] rounded-lg bg-muted flex items-center justify-center">
                <Package className="h-16 w-16 text-muted-foreground" />
              </div>
            )}
          </div>

          <div className="space-y-4">
            <div>
              <h3 className="text-sm font-medium text-muted-foreground">Base Price</h3>
              <p className="text-2xl font-bold">${basePrice.toFixed(2)}</p>
            </div>

            {product.description && (
              <div>
                <h3 className="text-sm font-medium text-muted-foreground">Description</h3>
                <p className="text-sm">{product.description}</p>
              </div>
            )}

            {product.hasVariants && product.variants && product.variants.length > 0 && (
              <div>
                <h3 className="text-sm font-medium text-muted-foreground mb-2">
                  Variants ({product.variants.length})
                </h3>
                <div className="space-y-2 max-h-48 overflow-y-auto">
                  {product.variants.map((variant) => {
                    const adjustment = parseFloat(variant.priceAdjustment || "0");
                    const totalPrice = basePrice + adjustment;
                    return (
                      <div
                        key={variant.id}
                        className="flex items-center justify-between p-2 border rounded-md"
                        data-testid={`variant-${variant.id}`}
                      >
                        <div>
                          <p className="text-sm font-medium">{variant.sku}</p>
                          {adjustment !== 0 && (
                            <p className="text-xs text-muted-foreground">
                              {adjustment > 0 ? "+" : ""}${adjustment.toFixed(2)} adjustment
                            </p>
                          )}
                        </div>
                        <span className="font-medium">${totalPrice.toFixed(2)}</span>
                      </div>
                    );
                  })}
                </div>
              </div>
            )}

            {isAdmin && product.alternateProduct && (
              <Collapsible open={alternateOpen} onOpenChange={setAlternateOpen}>
                <CollapsibleTrigger className="flex items-center gap-2 text-sm font-medium text-muted-foreground hover-elevate p-2 rounded-md w-full" data-testid="button-toggle-alternate">
                  {alternateOpen ? <ChevronDown className="h-4 w-4" /> : <ChevronRight className="h-4 w-4" />}
                  Alternate Product (Admin Only)
                </CollapsibleTrigger>
                <CollapsibleContent>
                  <Card className="mt-2">
                    <CardContent className="p-3">
                      <p className="text-sm font-medium">{product.alternateProduct.name}</p>
                      <p className="text-xs text-muted-foreground">
                        ${parseFloat(product.alternateProduct.basePrice).toFixed(2)}
                      </p>
                      <p className="text-xs text-muted-foreground mt-2">
                        This alternate is used when the primary product is out of stock during order review.
                      </p>
                    </CardContent>
                  </Card>
                </CollapsibleContent>
              </Collapsible>
            )}

            {isAdmin && !product.alternateProduct && (
              <div className="text-xs text-muted-foreground p-2 border rounded-md bg-muted/30">
                No alternate product configured (Admin Only)
              </div>
            )}

            <div className="flex gap-2 pt-2">
              {showAddToCart && onAddToCart && (
                <Button
                  className="flex-1 gap-2"
                  onClick={() => onAddToCart(product)}
                  data-testid="button-add-to-cart-modal"
                >
                  <ShoppingCart className="h-4 w-4" />
                  Add to Cart
                </Button>
              )}
              
              {isAdmin && (
                <Button
                  variant="outline"
                  className="gap-2"
                  onClick={handleManageProduct}
                  data-testid="button-manage-product"
                >
                  <Settings className="h-4 w-4" />
                  Manage Product
                </Button>
              )}
            </div>
          </div>
        </div>
      </DialogContent>
    </Dialog>
  );
}
