import { useState, useEffect } from "react";
import { Package, ShoppingCart, Building, ArrowRight, ArrowLeft, Check } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { RadioGroup, RadioGroupItem } from "@/components/ui/radio-group";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogFooter,
  DialogDescription,
} from "@/components/ui/dialog";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Card, CardContent } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { useToast } from "@/hooks/use-toast";
import { useCart, type PurchaseType } from "@/contexts/CartContext";
import type { ProductWithRelations, ProductVariant } from "@shared/models/products";

interface AddToCartModalProps {
  open: boolean;
  onClose: () => void;
  product: ProductWithRelations;
}

const STEPS = ["variant", "purchase", "property"] as const;
type Step = (typeof STEPS)[number];

const PURCHASE_TYPE_OPTIONS: { value: PurchaseType; label: string; description: string }[] = [
  {
    value: "one-time",
    label: "One-Time Purchase",
    description: "Single purchase not added to restock tracking",
  },
  {
    value: "restock",
    label: "Restock",
    description: "Add to inventory for ongoing restocking",
  },
  {
    value: "inventory",
    label: "Add to Inventory",
    description: "Track in inventory without purchase order",
  },
];

const MOCK_PROPERTIES = [
  { id: 1, name: "Sunset Apartments" },
  { id: 2, name: "Ocean View Complex" },
  { id: 3, name: "Mountain Heights" },
];

const MOCK_UNITS: Record<number, { id: number; name: string }[]> = {
  1: [
    { id: 101, name: "Unit 101" },
    { id: 102, name: "Unit 102" },
    { id: 103, name: "Unit 103" },
  ],
  2: [
    { id: 201, name: "Unit 201" },
    { id: 202, name: "Unit 202" },
  ],
  3: [
    { id: 301, name: "Unit 301" },
    { id: 302, name: "Unit 302" },
    { id: 303, name: "Unit 303" },
  ],
};

export function AddToCartModal({ open, onClose, product }: AddToCartModalProps) {
  const { toast } = useToast();
  const { addToCart } = useCart();

  const hasVariants = product.hasVariants && product.variants && product.variants.length > 0;
  const initialStep: Step = hasVariants ? "variant" : "purchase";

  const [step, setStep] = useState<Step>(initialStep);
  const [selectedVariant, setSelectedVariant] = useState<ProductVariant | null>(null);
  const [quantity, setQuantity] = useState(1);
  const [purchaseType, setPurchaseType] = useState<PurchaseType>("one-time");
  const [propertyId, setPropertyId] = useState<number | null>(null);
  const [unitId, setUnitId] = useState<number | null>(null);
  const [notes, setNotes] = useState("");

  useEffect(() => {
    if (open) {
      const productHasVariants = product.hasVariants && product.variants && product.variants.length > 0;
      setStep(productHasVariants ? "variant" : "purchase");
      setSelectedVariant(null);
      setQuantity(1);
      setPurchaseType("one-time");
      setPropertyId(null);
      setUnitId(null);
      setNotes("");
    }
  }, [open, product.id]);

  const handleClose = () => {
    onClose();
  };

  const handleBack = () => {
    if (step === "property") {
      setStep("purchase");
    } else if (step === "purchase" && hasVariants) {
      setStep("variant");
    }
  };

  const handleNext = () => {
    if (step === "variant") {
      if (hasVariants && !selectedVariant) {
        toast({ title: "Please select a variant", variant: "destructive" });
        return;
      }
      setStep("purchase");
    } else if (step === "purchase") {
      setStep("property");
    }
  };

  const handleAddToCart = () => {
    addToCart({
      product,
      variant: selectedVariant || undefined,
      quantity,
      purchaseType,
      propertyId: propertyId || undefined,
      unitId: unitId || undefined,
      notes: notes || undefined,
    });

    toast({
      title: "Added to cart",
      description: `${quantity}x ${product.name}${selectedVariant ? ` (${selectedVariant.sku})` : ""}`,
    });

    handleClose();
  };

  const images = (product.images as string[] | null) || [];
  const primaryImage = images.length > 0 ? images[0] : null;
  const basePrice = parseFloat(product.basePrice);
  const variantAdjustment = selectedVariant ? parseFloat(selectedVariant.priceAdjustment || "0") : 0;
  const totalPrice = (basePrice + variantAdjustment) * quantity;

  const currentStepIndex = STEPS.indexOf(step);
  const totalSteps = hasVariants ? 3 : 2;

  const units = propertyId ? MOCK_UNITS[propertyId] || [] : [];

  return (
    <Dialog open={open} onOpenChange={(o) => !o && handleClose()}>
      <DialogContent className="max-w-lg">
        <DialogHeader>
          <DialogTitle>Add to Cart</DialogTitle>
          <DialogDescription>
            Step {currentStepIndex + 1} of {totalSteps}
          </DialogDescription>
        </DialogHeader>

        <div className="flex items-center gap-4 p-3 bg-muted rounded-md">
          <div className="w-16 h-16 rounded-md overflow-hidden bg-background shrink-0">
            {primaryImage ? (
              <img src={primaryImage} alt={product.name} className="w-full h-full object-cover" />
            ) : (
              <div className="w-full h-full flex items-center justify-center">
                <Package className="h-8 w-8 text-muted-foreground" />
              </div>
            )}
          </div>
          <div className="flex-1 min-w-0">
            <h3 className="font-medium text-sm truncate">{product.name}</h3>
            <p className="text-sm text-muted-foreground">${basePrice.toFixed(2)}</p>
            {selectedVariant && (
              <Badge variant="secondary" className="text-xs mt-1">
                {selectedVariant.sku}
              </Badge>
            )}
          </div>
        </div>

        {step === "variant" && hasVariants && product.variants && (
          <div className="space-y-4">
            <Label>Select Variant</Label>
            <div className="grid gap-2">
              {product.variants.map((variant) => (
                <Card
                  key={variant.id}
                  className={`cursor-pointer hover-elevate ${
                    selectedVariant?.id === variant.id ? "ring-2 ring-primary" : ""
                  }`}
                  onClick={() => setSelectedVariant(variant)}
                  data-testid={`card-variant-${variant.id}`}
                >
                  <CardContent className="flex items-center gap-4 p-3">
                    {variant.imageUrl ? (
                      <img
                        src={variant.imageUrl}
                        alt={variant.sku}
                        className="w-12 h-12 rounded-md object-cover"
                      />
                    ) : (
                      <div className="w-12 h-12 rounded-md bg-muted flex items-center justify-center">
                        <Package className="h-6 w-6 text-muted-foreground" />
                      </div>
                    )}
                    <div className="flex-1">
                      <p className="font-medium text-sm">{variant.sku}</p>
                      {parseFloat(variant.priceAdjustment || "0") !== 0 && (
                        <p className="text-xs text-muted-foreground">
                          {parseFloat(variant.priceAdjustment || "0") > 0 ? "+" : ""}
                          ${parseFloat(variant.priceAdjustment || "0").toFixed(2)}
                        </p>
                      )}
                    </div>
                    {selectedVariant?.id === variant.id && (
                      <Check className="h-5 w-5 text-primary" />
                    )}
                  </CardContent>
                </Card>
              ))}
            </div>
          </div>
        )}

        {step === "purchase" && (
          <div className="space-y-4">
            <div>
              <Label>Quantity</Label>
              <Input
                type="number"
                min={1}
                value={quantity}
                onChange={(e) => setQuantity(Math.max(1, parseInt(e.target.value) || 1))}
                className="mt-1"
                data-testid="input-quantity"
              />
            </div>

            <div>
              <Label>Purchase Type</Label>
              <RadioGroup
                value={purchaseType}
                onValueChange={(v) => setPurchaseType(v as PurchaseType)}
                className="mt-2 space-y-2"
              >
                {PURCHASE_TYPE_OPTIONS.map((option) => (
                  <div key={option.value} className="flex items-start space-x-3">
                    <RadioGroupItem
                      value={option.value}
                      id={option.value}
                      className="mt-1"
                      data-testid={`radio-${option.value}`}
                    />
                    <div className="flex-1">
                      <Label htmlFor={option.value} className="font-medium cursor-pointer">
                        {option.label}
                      </Label>
                      <p className="text-xs text-muted-foreground">{option.description}</p>
                    </div>
                  </div>
                ))}
              </RadioGroup>
            </div>
          </div>
        )}

        {step === "property" && (
          <div className="space-y-4">
            <div>
              <Label>Property</Label>
              <Select
                value={propertyId?.toString() || ""}
                onValueChange={(v) => {
                  setPropertyId(v ? parseInt(v) : null);
                  setUnitId(null);
                }}
              >
                <SelectTrigger className="mt-1" data-testid="select-property">
                  <SelectValue placeholder="Select property" />
                </SelectTrigger>
                <SelectContent>
                  {MOCK_PROPERTIES.map((prop) => (
                    <SelectItem key={prop.id} value={prop.id.toString()}>
                      <div className="flex items-center gap-2">
                        <Building className="h-4 w-4" />
                        {prop.name}
                      </div>
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>

            {propertyId && units.length > 0 && (
              <div>
                <Label>Unit (Optional)</Label>
                <Select
                  value={unitId?.toString() || ""}
                  onValueChange={(v) => setUnitId(v ? parseInt(v) : null)}
                >
                  <SelectTrigger className="mt-1" data-testid="select-unit">
                    <SelectValue placeholder="Select unit" />
                  </SelectTrigger>
                  <SelectContent>
                    {units.map((unit) => (
                      <SelectItem key={unit.id} value={unit.id.toString()}>
                        {unit.name}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
            )}

            <div>
              <Label>Notes (Optional)</Label>
              <Textarea
                value={notes}
                onChange={(e) => setNotes(e.target.value)}
                placeholder="Add any notes for this order..."
                rows={2}
                className="mt-1"
                data-testid="input-notes"
              />
            </div>

            <Card>
              <CardContent className="p-4">
                <div className="flex items-center justify-between">
                  <span className="text-sm text-muted-foreground">Total</span>
                  <span className="text-xl font-bold">${totalPrice.toFixed(2)}</span>
                </div>
              </CardContent>
            </Card>
          </div>
        )}

        <DialogFooter className="mt-4 gap-2">
          {step !== initialStep && (
            <Button variant="outline" onClick={handleBack} data-testid="button-back">
              <ArrowLeft className="h-4 w-4 mr-1" />
              Back
            </Button>
          )}
          <Button variant="outline" onClick={handleClose} data-testid="button-cancel">
            Cancel
          </Button>
          {step === "property" ? (
            <Button onClick={handleAddToCart} data-testid="button-add-to-cart">
              <ShoppingCart className="h-4 w-4 mr-1" />
              Add to Cart
            </Button>
          ) : (
            <Button onClick={handleNext} data-testid="button-next">
              Next
              <ArrowRight className="h-4 w-4 ml-1" />
            </Button>
          )}
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
