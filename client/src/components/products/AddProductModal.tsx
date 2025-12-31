import { useState, useEffect } from "react";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import { useMutation, useQuery } from "@tanstack/react-query";
import { X, Plus, Image as ImageIcon, ChevronDown, ChevronRight, AlertTriangle, Trash2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Checkbox } from "@/components/ui/checkbox";
import { Label } from "@/components/ui/label";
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
  Form,
  FormControl,
  FormField,
  FormItem,
  FormLabel,
  FormMessage,
} from "@/components/ui/form";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Separator } from "@/components/ui/separator";
import { Collapsible, CollapsibleContent, CollapsibleTrigger } from "@/components/ui/collapsible";
import { useToast } from "@/hooks/use-toast";
import { apiRequest, queryClient } from "@/lib/queryClient";
import type { Category, Vendor, ProductWithRelations, VariantType, VariantValue } from "@shared/models/products";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";

const productFormSchema = z.object({
  name: z.string().min(1, "Name is required"),
  sku: z.string().min(1, "SKU is required"),
  description: z.string().optional(),
  categoryId: z.number().optional(),
  vendorId: z.number().min(1, "Vendor is required"),
  basePrice: z.string().min(1, "Base price is required"),
  accessType: z.enum(["general", "property_specific", "unit_specific"]),
});

type ProductFormData = z.infer<typeof productFormSchema>;

interface AddProductModalProps {
  open: boolean;
  onClose: () => void;
  editingProduct?: ProductWithRelations | null;
}

export function AddProductModal({ open, onClose, editingProduct }: AddProductModalProps) {
  const { toast } = useToast();
  const [images, setImages] = useState<string[]>([]);
  const [newImageUrl, setNewImageUrl] = useState("");
  const [hasVariants, setHasVariants] = useState(false);
  const [addAlternate, setAddAlternate] = useState(false);
  const [alternateOption, setAlternateOption] = useState<"existing" | "new">("existing");
  const [selectedAlternateId, setSelectedAlternateId] = useState<number | null>(null);
  const [alternateOpen, setAlternateOpen] = useState(true);

  const [altName, setAltName] = useState("");
  const [altSku, setAltSku] = useState("");
  const [altDescription, setAltDescription] = useState("");
  const [altVendorId, setAltVendorId] = useState<number | null>(null);
  const [altBasePrice, setAltBasePrice] = useState("");
  const [altImages, setAltImages] = useState<string[]>([]);
  const [altNewImageUrl, setAltNewImageUrl] = useState("");
  const [altHasVariants, setAltHasVariants] = useState(false);
  
  // Variant configuration state
  const [selectedVariantTypes, setSelectedVariantTypes] = useState<number[]>([]);
  const [variantValuesMap, setVariantValuesMap] = useState<Record<number, VariantValue[]>>({});
  const [selectedVariantValues, setSelectedVariantValues] = useState<Record<number, number[]>>({});
  
  // Variant matrix - each row represents a unique combination
  interface VariantRow {
    id: string;
    combination: Record<number, number>; // typeId -> valueId
    sku: string;
    priceAdjustment: string;
    imageUrl: string;
  }
  const [variantRows, setVariantRows] = useState<VariantRow[]>([]);
  
  // New variant value inputs (one per selected type)
  const [newVariantValueInputs, setNewVariantValueInputs] = useState<Record<number, string>>({});

  const { data: categories = [] } = useQuery<Category[]>({
    queryKey: ["/api/categories"],
  });

  const { data: vendors = [] } = useQuery<Vendor[]>({
    queryKey: ["/api/vendors"],
  });

  const { data: products = [] } = useQuery<ProductWithRelations[]>({
    queryKey: ["/api/products"],
  });

  const { data: variantTypes = [] } = useQuery<VariantType[]>({
    queryKey: ["/api/variant-types"],
  });

  // Fetch variant values when variant types are selected
  useEffect(() => {
    const fetchVariantValues = async () => {
      const newValuesMap: Record<number, VariantValue[]> = { ...variantValuesMap };
      
      for (const typeId of selectedVariantTypes) {
        if (!newValuesMap[typeId]) {
          try {
            const response = await fetch(`/api/variant-types/${typeId}/values`, {
              credentials: 'include',
            });
            if (response.ok) {
              const values = await response.json() as VariantValue[];
              newValuesMap[typeId] = values;
            }
          } catch (error) {
            console.error(`Error fetching values for type ${typeId}:`, error);
          }
        }
      }
      
      setVariantValuesMap(newValuesMap);
    };

    if (selectedVariantTypes.length > 0) {
      fetchVariantValues();
    }
  }, [selectedVariantTypes]);

  const form = useForm<ProductFormData>({
    resolver: zodResolver(productFormSchema),
    defaultValues: {
      name: "",
      sku: "",
      description: "",
      categoryId: undefined,
      vendorId: 0,
      basePrice: "",
      accessType: "general",
    },
  });

  useEffect(() => {
    if (editingProduct) {
      form.reset({
        name: editingProduct.name,
        sku: editingProduct.sku || "",
        description: editingProduct.description || "",
        categoryId: editingProduct.categoryId ?? undefined,
        vendorId: editingProduct.vendorId,
        basePrice: editingProduct.basePrice,
        accessType: editingProduct.accessType as "general" | "property_specific" | "unit_specific",
      });
      setImages((editingProduct.images as string[] | null) || []);
      setHasVariants(editingProduct.hasVariants ?? false);
      setAddAlternate(!!editingProduct.alternateProductId);
      setSelectedAlternateId(editingProduct.alternateProductId ?? null);
      setAlternateOption(editingProduct.alternateProductId ? "existing" : "existing");
    } else {
      form.reset({
        name: "",
        sku: "",
        description: "",
        categoryId: undefined,
        vendorId: 0,
        basePrice: "",
        accessType: "general",
      });
      setImages([]);
      setHasVariants(false);
      setAddAlternate(false);
      setSelectedAlternateId(null);
      setAlternateOption("existing");
      resetAlternateForm();
    }
  }, [editingProduct, open, form]);

  const resetAlternateForm = () => {
    setAltName("");
    setAltSku("");
    setAltDescription("");
    setAltVendorId(null);
    setAltBasePrice("");
    setAltImages([]);
    setAltNewImageUrl("");
    setAltHasVariants(false);
  };

  const resetVariantState = () => {
    setSelectedVariantTypes([]);
    setSelectedVariantValues({});
    setVariantRows([]);
    setNewVariantValueInputs({});
  };

  // Toggle variant type selection
  const toggleVariantType = (typeId: number, checked: boolean) => {
    if (checked) {
      setSelectedVariantTypes([...selectedVariantTypes, typeId]);
    } else {
      setSelectedVariantTypes(selectedVariantTypes.filter(id => id !== typeId));
      // Remove selected values for this type
      const newSelectedValues = { ...selectedVariantValues };
      delete newSelectedValues[typeId];
      setSelectedVariantValues(newSelectedValues);
    }
  };

  // Toggle variant value selection
  const toggleVariantValue = (typeId: number, valueId: number, checked: boolean) => {
    const currentValues = selectedVariantValues[typeId] || [];
    if (checked) {
      setSelectedVariantValues({
        ...selectedVariantValues,
        [typeId]: [...currentValues, valueId],
      });
    } else {
      setSelectedVariantValues({
        ...selectedVariantValues,
        [typeId]: currentValues.filter(id => id !== valueId),
      });
    }
  };

  // Create a new variant value and add it to the list
  const createNewVariantValue = async (typeId: number) => {
    const valueName = (newVariantValueInputs[typeId] || "").trim();
    if (!valueName) {
      toast({ title: "Please enter a value name", variant: "destructive" });
      return;
    }

    // Check if value already exists
    const existingValues = variantValuesMap[typeId] || [];
    if (existingValues.some(v => v.name.toLowerCase() === valueName.toLowerCase())) {
      toast({ title: "This value already exists", variant: "destructive" });
      return;
    }

    try {
      const response = await apiRequest("POST", "/api/variant-values", {
        variantTypeId: typeId,
        name: valueName,
      });
      const newValue = await response.json() as VariantValue;
      
      // Add to local values map
      setVariantValuesMap({
        ...variantValuesMap,
        [typeId]: [...existingValues, newValue],
      });
      
      // Auto-select the new value
      setSelectedVariantValues({
        ...selectedVariantValues,
        [typeId]: [...(selectedVariantValues[typeId] || []), newValue.id],
      });
      
      // Clear input
      setNewVariantValueInputs({
        ...newVariantValueInputs,
        [typeId]: "",
      });
      
      // Invalidate variant values query so Variants tab gets updated
      queryClient.invalidateQueries({ queryKey: ["/api/variant-types", typeId, "values"] });
      
      toast({ title: `Added "${valueName}" to variant values` });
    } catch {
      toast({ title: "Failed to create variant value", variant: "destructive" });
    }
  };

  // Generate variant combinations from selected values
  const generateVariantCombinations = () => {
    const activeTypes = selectedVariantTypes.filter(typeId => 
      (selectedVariantValues[typeId] || []).length > 0
    );

    if (activeTypes.length === 0) {
      toast({ title: "Please select at least one value for the selected variant types", variant: "destructive" });
      return;
    }

    // Generate cartesian product of all selected values
    const baseSku = form.getValues("sku") || "";
    const combinations: VariantRow[] = [];

    const generateCombinations = (
      typeIndex: number,
      currentCombination: Record<number, number>
    ) => {
      if (typeIndex >= activeTypes.length) {
        // Build SKU suffix from combination
        const skuParts: string[] = [];
        for (const typeId of activeTypes) {
          const valueId = currentCombination[typeId];
          const values = variantValuesMap[typeId] || [];
          const value = values.find(v => v.id === valueId);
          if (value) {
            skuParts.push(value.name.substring(0, 3).toUpperCase());
          }
        }
        const variantSku = baseSku ? `${baseSku}-${skuParts.join("-")}` : skuParts.join("-");
        
        combinations.push({
          id: crypto.randomUUID(),
          combination: { ...currentCombination },
          sku: variantSku,
          priceAdjustment: "0.00",
          imageUrl: "",
        });
        return;
      }

      const typeId = activeTypes[typeIndex];
      const valueIds = selectedVariantValues[typeId] || [];
      
      for (const valueId of valueIds) {
        generateCombinations(typeIndex + 1, { ...currentCombination, [typeId]: valueId });
      }
    };

    generateCombinations(0, {});
    setVariantRows(combinations);
    toast({ title: `Generated ${combinations.length} variant${combinations.length !== 1 ? 's' : ''}` });
  };

  // Update a variant row field
  const updateVariantRow = (rowId: string, field: keyof VariantRow, value: string) => {
    setVariantRows(variantRows.map(row => 
      row.id === rowId ? { ...row, [field]: value } : row
    ));
  };

  // Remove a variant row
  const removeVariantRow = (rowId: string) => {
    setVariantRows(variantRows.filter(row => row.id !== rowId));
  };

  // Get display name for a variant combination
  const getVariantDisplayName = (combination: Record<number, number>) => {
    const parts: string[] = [];
    for (const [typeIdStr, valueId] of Object.entries(combination)) {
      const typeId = parseInt(typeIdStr);
      const variantType = variantTypes.find(t => t.id === typeId);
      const values = variantValuesMap[typeId] || [];
      const value = values.find(v => v.id === valueId);
      if (variantType && value) {
        parts.push(`${variantType.name}: ${value.name}`);
      }
    }
    return parts.join(", ");
  };

  const createMutation = useMutation({
    mutationFn: (data: Record<string, unknown>) =>
      apiRequest("POST", "/api/products", data),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/products"] });
      toast({ title: "Product created successfully" });
      handleClose();
    },
    onError: () => {
      toast({ title: "Failed to create product", variant: "destructive" });
    },
  });

  const updateMutation = useMutation({
    mutationFn: (data: Record<string, unknown> & { id: number }) =>
      apiRequest("PATCH", `/api/products/${data.id}`, data),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/products"] });
      toast({ title: "Product updated successfully" });
      handleClose();
    },
    onError: () => {
      toast({ title: "Failed to update product", variant: "destructive" });
    },
  });

  const handleClose = () => {
    form.reset();
    setImages([]);
    setNewImageUrl("");
    setHasVariants(false);
    setAddAlternate(false);
    setSelectedAlternateId(null);
    setAlternateOption("existing");
    resetAlternateForm();
    resetVariantState();
    onClose();
  };

  const addImage = () => {
    const url = newImageUrl.trim();
    if (!url) {
      toast({ title: "Please enter an image URL first", variant: "destructive" });
      return;
    }
    setImages([...images, url]);
    setNewImageUrl("");
    toast({ title: "Image added" });
  };

  const removeImage = (index: number) => {
    setImages(images.filter((_, i) => i !== index));
  };

  const addAltImage = () => {
    const url = altNewImageUrl.trim();
    if (!url) {
      toast({ title: "Please enter an image URL first", variant: "destructive" });
      return;
    }
    setAltImages([...altImages, url]);
    setAltNewImageUrl("");
    toast({ title: "Image added" });
  };

  const removeAltImage = (index: number) => {
    setAltImages(altImages.filter((_, i) => i !== index));
  };

  const validateAlternateForm = (): boolean => {
    if (!altName.trim()) {
      toast({ title: "Alternate product name is required", variant: "destructive" });
      return false;
    }
    if (!altSku.trim()) {
      toast({ title: "Alternate product SKU is required", variant: "destructive" });
      return false;
    }
    if (!altVendorId) {
      toast({ title: "Alternate product vendor is required", variant: "destructive" });
      return false;
    }
    if (!altBasePrice.trim()) {
      toast({ title: "Alternate product price is required", variant: "destructive" });
      return false;
    }
    return true;
  };

  const onSubmit = async (data: ProductFormData) => {
    let alternateProductId: number | null = null;

    if (addAlternate) {
      if (alternateOption === "existing") {
        if (!selectedAlternateId) {
          toast({ title: "Please select an alternate product", variant: "destructive" });
          return;
        }
        alternateProductId = selectedAlternateId;
      } else if (alternateOption === "new") {
        if (!validateAlternateForm()) return;

        try {
          const altProductData = {
            name: altName.trim(),
            sku: altSku.trim(),
            description: altDescription.trim() || null,
            vendorId: altVendorId,
            basePrice: altBasePrice,
            accessType: "general",
            images: altImages.length > 0 ? altImages : null,
            hasVariants: altHasVariants,
            categoryId: null,
            alternateProductId: null,
            isAlternate: true, // Mark as alternate-only product (won't appear in regular product lists)
          };

          const response = await apiRequest("POST", "/api/products", altProductData);
          const createdAlt = await response.json() as { id: number };
          alternateProductId = createdAlt.id;
          toast({ title: "Alternate product created" });
        } catch {
          toast({ title: "Failed to create alternate product", variant: "destructive" });
          return;
        }
      }
    }

    const submitData = {
      ...data,
      basePrice: data.basePrice,
      categoryId: data.categoryId || null,
      images: images.length > 0 ? images : null,
      hasVariants,
      alternateProductId,
    };

    if (editingProduct) {
      updateMutation.mutate({ ...submitData, id: editingProduct.id });
    } else {
      // Create product first, then create variants if any
      try {
        const response = await apiRequest("POST", "/api/products", submitData);
        const createdProduct = await response.json() as { id: number };
        
        // Create variants if we have any
        if (hasVariants && variantRows.length > 0) {
          const variantData = variantRows.map(row => ({
            productId: createdProduct.id,
            variantCombination: row.combination,
            sku: row.sku,
            priceAdjustment: row.priceAdjustment || "0.00",
            imageUrl: row.imageUrl || null,
          }));
          
          await apiRequest("POST", "/api/product-variants/bulk", { variants: variantData });
        }
        
        queryClient.invalidateQueries({ queryKey: ["/api/products"] });
        toast({ title: "Product created successfully" });
        handleClose();
      } catch {
        toast({ title: "Failed to create product", variant: "destructive" });
      }
    }
  };

  const isLoading = createMutation.isPending || updateMutation.isPending;
  const isEditing = !!editingProduct;

  const availableAlternates = products.filter((p) => p.id !== editingProduct?.id);

  return (
    <Dialog open={open} onOpenChange={(o) => !o && handleClose()}>
      <DialogContent className="max-w-5xl max-h-[90vh] flex flex-col">
        <DialogHeader>
          <DialogTitle>
            {isEditing ? "Edit Product" : "Add New Product"}
          </DialogTitle>
          <DialogDescription>
            {isEditing
              ? "Update the product details below"
              : "Fill in the product information. Fields marked with * are required."}
          </DialogDescription>
        </DialogHeader>

        <div className="flex-1 overflow-y-auto pr-4 min-h-0">
          <div className="grid grid-cols-1 lg:grid-cols-5 gap-6">
            <div className="lg:col-span-3 space-y-6">
              <Form {...form}>
                <form id="product-form" onSubmit={form.handleSubmit(onSubmit)} className="space-y-4">
                  <div className="space-y-4">
                    <h3 className="font-semibold text-sm text-muted-foreground uppercase tracking-wide">Basic Information</h3>
                    
                    <FormField
                      control={form.control}
                      name="name"
                      render={({ field }) => (
                        <FormItem>
                          <FormLabel>Product Name *</FormLabel>
                          <FormControl>
                            <Input {...field} placeholder="Enter product name" data-testid="input-product-name" />
                          </FormControl>
                          <FormMessage />
                        </FormItem>
                      )}
                    />

                    <FormField
                      control={form.control}
                      name="sku"
                      render={({ field }) => (
                        <FormItem>
                          <FormLabel>SKU *</FormLabel>
                          <FormControl>
                            <Input {...field} placeholder="Enter base SKU (e.g., HD-DOOR-001)" data-testid="input-product-sku" />
                          </FormControl>
                          <FormMessage />
                        </FormItem>
                      )}
                    />

                    <FormField
                      control={form.control}
                      name="description"
                      render={({ field }) => (
                        <FormItem>
                          <FormLabel>Description</FormLabel>
                          <FormControl>
                            <Textarea {...field} placeholder="Enter product description" rows={3} data-testid="input-product-description" />
                          </FormControl>
                          <FormMessage />
                        </FormItem>
                      )}
                    />

                    <div className="grid grid-cols-2 gap-4">
                      <FormField
                        control={form.control}
                        name="categoryId"
                        render={({ field }) => (
                          <FormItem>
                            <FormLabel>Category</FormLabel>
                            <Select
                              onValueChange={(v) => field.onChange(v ? parseInt(v) : undefined)}
                              value={field.value?.toString() || ""}
                            >
                              <FormControl>
                                <SelectTrigger data-testid="select-category">
                                  <SelectValue placeholder="Select category" />
                                </SelectTrigger>
                              </FormControl>
                              <SelectContent>
                                {categories.map((cat) => (
                                  <SelectItem key={cat.id} value={cat.id.toString()}>
                                    {cat.name}
                                  </SelectItem>
                                ))}
                              </SelectContent>
                            </Select>
                            <FormMessage />
                          </FormItem>
                        )}
                      />

                      <FormField
                        control={form.control}
                        name="vendorId"
                        render={({ field }) => (
                          <FormItem>
                            <FormLabel>Vendor *</FormLabel>
                            <Select
                              onValueChange={(v) => field.onChange(parseInt(v))}
                              value={field.value?.toString() || ""}
                            >
                              <FormControl>
                                <SelectTrigger data-testid="select-vendor">
                                  <SelectValue placeholder="Select vendor" />
                                </SelectTrigger>
                              </FormControl>
                              <SelectContent>
                                {vendors.map((vendor) => (
                                  <SelectItem key={vendor.id} value={vendor.id.toString()}>
                                    {vendor.name}
                                  </SelectItem>
                                ))}
                              </SelectContent>
                            </Select>
                            <FormMessage />
                          </FormItem>
                        )}
                      />
                    </div>

                    <div className="grid grid-cols-2 gap-4">
                      <FormField
                        control={form.control}
                        name="basePrice"
                        render={({ field }) => (
                          <FormItem>
                            <FormLabel>Base Price *</FormLabel>
                            <FormControl>
                              <Input
                                {...field}
                                type="number"
                                step="0.01"
                                min="0"
                                placeholder="0.00"
                                data-testid="input-product-price"
                              />
                            </FormControl>
                            <FormMessage />
                          </FormItem>
                        )}
                      />

                      <FormField
                        control={form.control}
                        name="accessType"
                        render={({ field }) => (
                          <FormItem>
                            <FormLabel>Access Type *</FormLabel>
                            <Select onValueChange={field.onChange} value={field.value}>
                              <FormControl>
                                <SelectTrigger data-testid="select-access-type">
                                  <SelectValue placeholder="Select access type" />
                                </SelectTrigger>
                              </FormControl>
                              <SelectContent>
                                <SelectItem value="general">General (All Properties)</SelectItem>
                                <SelectItem value="property_specific">Property Specific</SelectItem>
                                <SelectItem value="unit_specific">Unit Specific</SelectItem>
                              </SelectContent>
                            </Select>
                            <FormMessage />
                          </FormItem>
                        )}
                      />
                    </div>
                  </div>

                  <Separator />

                  <div className="space-y-4">
                    <h3 className="font-semibold text-sm text-muted-foreground uppercase tracking-wide">Product Images</h3>
                    
                    <div className="border-2 border-dashed rounded-lg p-4 text-center text-muted-foreground">
                      <ImageIcon className="h-8 w-8 mx-auto mb-2" />
                      <p className="text-sm">Drag & drop images here or enter URL below</p>
                    </div>

                    <div className="flex gap-2">
                      <Input
                        value={newImageUrl}
                        onChange={(e) => setNewImageUrl(e.target.value)}
                        placeholder="Enter image URL"
                        data-testid="input-image-url"
                        onKeyDown={(e) => e.key === "Enter" && (e.preventDefault(), addImage())}
                      />
                      <Button
                        type="button"
                        variant="outline"
                        onClick={addImage}
                        data-testid="button-add-image"
                      >
                        <Plus className="h-4 w-4 mr-1" />
                        Add
                      </Button>
                    </div>

                    {images.length > 0 && (
                      <div className="grid grid-cols-4 gap-2">
                        {images.map((img, index) => (
                          <div key={index} className="relative aspect-square rounded-md overflow-hidden border bg-muted">
                            <img
                              src={img}
                              alt={`Product image ${index + 1}`}
                              className="w-full h-full object-cover"
                              onError={(e) => {
                                (e.target as HTMLImageElement).style.display = "none";
                              }}
                            />
                            <Button
                              type="button"
                              variant="destructive"
                              size="icon"
                              className="absolute top-1 right-1 h-5 w-5"
                              onClick={() => removeImage(index)}
                              data-testid={`button-remove-image-${index}`}
                            >
                              <X className="h-3 w-3" />
                            </Button>
                          </div>
                        ))}
                      </div>
                    )}
                  </div>

                  <Separator />

                  <div className="space-y-4">
                    <div className="flex items-center gap-2">
                      <Checkbox
                        id="has-variants"
                        checked={hasVariants}
                        onCheckedChange={(checked) => {
                          setHasVariants(!!checked);
                          if (!checked) {
                            resetVariantState();
                          }
                        }}
                        data-testid="checkbox-has-variants"
                      />
                      <Label htmlFor="has-variants" className="font-medium">
                        This product has variants
                      </Label>
                    </div>

                    {hasVariants && (
                      <Card>
                        <CardContent className="pt-4 space-y-4">
                          {variantTypes.length === 0 ? (
                            <p className="text-sm text-muted-foreground">
                              No variant types defined yet. Create variant types in the Variants tab first.
                            </p>
                          ) : (
                            <>
                              {/* Variant Type Selection */}
                              <div className="space-y-3">
                                <h4 className="text-sm font-medium">Select Variant Types</h4>
                                <div className="flex flex-wrap gap-3">
                                  {variantTypes.map((type) => (
                                    <div key={type.id} className="flex items-center gap-2">
                                      <Checkbox
                                        id={`variant-type-${type.id}`}
                                        checked={selectedVariantTypes.includes(type.id)}
                                        onCheckedChange={(checked) => toggleVariantType(type.id, !!checked)}
                                        data-testid={`checkbox-variant-type-${type.id}`}
                                      />
                                      <Label htmlFor={`variant-type-${type.id}`} className="text-sm cursor-pointer">
                                        {type.name}
                                      </Label>
                                    </div>
                                  ))}
                                </div>
                              </div>

                              {/* Selected Variant Type Values */}
                              {selectedVariantTypes.map((typeId) => {
                                const variantType = variantTypes.find(t => t.id === typeId);
                                const values = variantValuesMap[typeId] || [];
                                const selectedValues = selectedVariantValues[typeId] || [];
                                
                                return (
                                  <div key={typeId} className="space-y-2 border-t pt-3">
                                    <h4 className="text-sm font-medium">{variantType?.name} Values</h4>
                                    {values.length === 0 ? (
                                      <p className="text-xs text-muted-foreground">No values yet. Add one below.</p>
                                    ) : (
                                      <div className="flex flex-wrap gap-2">
                                        {values.map((value) => (
                                          <div key={value.id} className="flex items-center gap-1.5">
                                            <Checkbox
                                              id={`variant-value-${value.id}`}
                                              checked={selectedValues.includes(value.id)}
                                              onCheckedChange={(checked) => toggleVariantValue(typeId, value.id, !!checked)}
                                              data-testid={`checkbox-variant-value-${value.id}`}
                                            />
                                            <Label htmlFor={`variant-value-${value.id}`} className="text-xs cursor-pointer flex items-center gap-1">
                                              {value.colorCode && (
                                                <span 
                                                  className="w-3 h-3 rounded-full border"
                                                  style={{ backgroundColor: value.colorCode }}
                                                />
                                              )}
                                              {value.name}
                                            </Label>
                                          </div>
                                        ))}
                                      </div>
                                    )}
                                    {/* Add new variant value */}
                                    <div className="flex gap-2 mt-2">
                                      <Input
                                        value={newVariantValueInputs[typeId] || ""}
                                        onChange={(e) => setNewVariantValueInputs({
                                          ...newVariantValueInputs,
                                          [typeId]: e.target.value,
                                        })}
                                        placeholder={`Add new ${variantType?.name?.toLowerCase() || "value"}...`}
                                        className="h-7 text-xs flex-1"
                                        data-testid={`input-new-variant-value-${typeId}`}
                                        onKeyDown={(e) => {
                                          if (e.key === "Enter") {
                                            e.preventDefault();
                                            createNewVariantValue(typeId);
                                          }
                                        }}
                                      />
                                      <Button
                                        type="button"
                                        variant="outline"
                                        size="sm"
                                        className="h-7"
                                        onClick={() => createNewVariantValue(typeId)}
                                        data-testid={`button-add-variant-value-${typeId}`}
                                      >
                                        <Plus className="h-3 w-3" />
                                      </Button>
                                    </div>
                                  </div>
                                );
                              })}

                              {/* Generate Variants Button */}
                              {selectedVariantTypes.length > 0 && (
                                <div className="border-t pt-3">
                                  <Button
                                    type="button"
                                    variant="outline"
                                    size="sm"
                                    onClick={generateVariantCombinations}
                                    data-testid="button-generate-variants"
                                  >
                                    <Plus className="h-3.5 w-3.5 mr-1.5" />
                                    Generate Variant Combinations
                                  </Button>
                                </div>
                              )}

                              {/* Variant Matrix Table */}
                              {variantRows.length > 0 && (
                                <div className="border-t pt-3 space-y-2">
                                  <h4 className="text-sm font-medium">Variant Matrix ({variantRows.length})</h4>
                                  <div className="border rounded-md overflow-x-auto">
                                    <Table>
                                      <TableHeader>
                                        <TableRow>
                                          <TableHead className="min-w-[150px]">Combination</TableHead>
                                          <TableHead className="min-w-[120px]">SKU</TableHead>
                                          <TableHead className="min-w-[100px]">Price Adj.</TableHead>
                                          <TableHead className="min-w-[150px]">Image URL</TableHead>
                                          <TableHead className="w-[50px]"></TableHead>
                                        </TableRow>
                                      </TableHeader>
                                      <TableBody>
                                        {variantRows.map((row) => (
                                          <TableRow key={row.id}>
                                            <TableCell className="text-xs">
                                              {getVariantDisplayName(row.combination)}
                                            </TableCell>
                                            <TableCell>
                                              <Input
                                                value={row.sku}
                                                onChange={(e) => updateVariantRow(row.id, "sku", e.target.value)}
                                                className="h-8 text-xs"
                                                data-testid={`input-variant-sku-${row.id}`}
                                              />
                                            </TableCell>
                                            <TableCell>
                                              <Input
                                                value={row.priceAdjustment}
                                                onChange={(e) => updateVariantRow(row.id, "priceAdjustment", e.target.value)}
                                                className="h-8 text-xs"
                                                placeholder="0.00"
                                                data-testid={`input-variant-price-${row.id}`}
                                              />
                                            </TableCell>
                                            <TableCell>
                                              <Input
                                                value={row.imageUrl}
                                                onChange={(e) => updateVariantRow(row.id, "imageUrl", e.target.value)}
                                                className="h-8 text-xs"
                                                placeholder="https://..."
                                                data-testid={`input-variant-image-${row.id}`}
                                              />
                                            </TableCell>
                                            <TableCell>
                                              <Button
                                                type="button"
                                                variant="ghost"
                                                size="icon"
                                                onClick={() => removeVariantRow(row.id)}
                                                data-testid={`button-remove-variant-${row.id}`}
                                              >
                                                <Trash2 className="h-3.5 w-3.5 text-destructive" />
                                              </Button>
                                            </TableCell>
                                          </TableRow>
                                        ))}
                                      </TableBody>
                                    </Table>
                                  </div>
                                </div>
                              )}
                            </>
                          )}
                        </CardContent>
                      </Card>
                    )}
                  </div>

                  {isEditing && editingProduct?.createdAt && (
                    <>
                      <Separator />
                      <div className="text-xs text-muted-foreground">
                        <p>Created: {new Date(editingProduct.createdAt).toLocaleDateString()}</p>
                        {editingProduct.updatedAt && (
                          <p>Last modified: {new Date(editingProduct.updatedAt).toLocaleDateString()}</p>
                        )}
                      </div>
                    </>
                  )}
                </form>
              </Form>
            </div>

            <div className="lg:col-span-2">
              <Card className="h-full">
                <CardHeader className="pb-3">
                  <CardTitle className="text-base">Alternate Product</CardTitle>
                  <p className="text-xs text-muted-foreground">
                    For out-of-stock situations
                  </p>
                </CardHeader>
                <CardContent className="space-y-4">
                  <div className="flex items-center gap-2">
                    <Checkbox
                      id="add-alternate"
                      checked={addAlternate}
                      onCheckedChange={(checked) => setAddAlternate(!!checked)}
                      data-testid="checkbox-add-alternate"
                    />
                    <Label htmlFor="add-alternate" className="font-medium">
                      Add alternate product
                    </Label>
                  </div>

                  {addAlternate && (
                    <div className="space-y-4">
                      <RadioGroup
                        value={alternateOption}
                        onValueChange={(v) => setAlternateOption(v as "existing" | "new")}
                        className="space-y-2"
                      >
                        <div className="flex items-center space-x-2">
                          <RadioGroupItem value="existing" id="alt-existing" data-testid="radio-alternate-existing" />
                          <Label htmlFor="alt-existing">Select existing product</Label>
                        </div>
                        <div className="flex items-center space-x-2">
                          <RadioGroupItem value="new" id="alt-new" data-testid="radio-alternate-new" />
                          <Label htmlFor="alt-new">Create new alternate product</Label>
                        </div>
                      </RadioGroup>

                      {alternateOption === "existing" && (
                        <Select
                          value={selectedAlternateId?.toString() || ""}
                          onValueChange={(v) => setSelectedAlternateId(parseInt(v))}
                        >
                          <SelectTrigger data-testid="select-alternate-product">
                            <SelectValue placeholder="Search products..." />
                          </SelectTrigger>
                          <SelectContent>
                            {availableAlternates.length === 0 ? (
                              <div className="p-2 text-sm text-muted-foreground text-center">
                                No other products available
                              </div>
                            ) : (
                              availableAlternates.map((product) => (
                                <SelectItem key={product.id} value={product.id.toString()}>
                                  {product.name} - ${product.basePrice}
                                </SelectItem>
                              ))
                            )}
                          </SelectContent>
                        </Select>
                      )}

                      {alternateOption === "new" && (
                        <div className="space-y-3 p-3 border rounded-md bg-muted/20">
                          <div>
                            <Label className="text-xs">Product Name *</Label>
                            <Input
                              value={altName}
                              onChange={(e) => setAltName(e.target.value)}
                              placeholder="Enter alternate product name"
                              data-testid="input-alt-name"
                            />
                          </div>

                          <div>
                            <Label className="text-xs">SKU *</Label>
                            <Input
                              value={altSku}
                              onChange={(e) => setAltSku(e.target.value)}
                              placeholder="Enter SKU"
                              data-testid="input-alt-sku"
                            />
                          </div>

                          <div>
                            <Label className="text-xs">Description</Label>
                            <Textarea
                              value={altDescription}
                              onChange={(e) => setAltDescription(e.target.value)}
                              placeholder="Enter description"
                              rows={2}
                              data-testid="input-alt-description"
                            />
                          </div>

                          <div className="grid grid-cols-2 gap-2">
                            <div>
                              <Label className="text-xs">Vendor *</Label>
                              <Select
                                value={altVendorId?.toString() || ""}
                                onValueChange={(v) => setAltVendorId(parseInt(v))}
                              >
                                <SelectTrigger data-testid="select-alt-vendor">
                                  <SelectValue placeholder="Select vendor" />
                                </SelectTrigger>
                                <SelectContent>
                                  {vendors.map((vendor) => (
                                    <SelectItem key={vendor.id} value={vendor.id.toString()}>
                                      {vendor.name}
                                    </SelectItem>
                                  ))}
                                </SelectContent>
                              </Select>
                            </div>

                            <div>
                              <Label className="text-xs">Base Price *</Label>
                              <Input
                                type="number"
                                step="0.01"
                                min="0"
                                value={altBasePrice}
                                onChange={(e) => setAltBasePrice(e.target.value)}
                                placeholder="0.00"
                                data-testid="input-alt-price"
                              />
                            </div>
                          </div>

                          <div>
                            <Label className="text-xs">Images</Label>
                            <div className="flex gap-2 mt-1">
                              <Input
                                value={altNewImageUrl}
                                onChange={(e) => setAltNewImageUrl(e.target.value)}
                                placeholder="Enter image URL"
                                className="text-xs"
                                data-testid="input-alt-image-url"
                                onKeyDown={(e) => e.key === "Enter" && (e.preventDefault(), addAltImage())}
                              />
                              <Button
                                type="button"
                                variant="outline"
                                size="sm"
                                onClick={addAltImage}
                                data-testid="button-add-alt-image"
                              >
                                <Plus className="h-3 w-3" />
                              </Button>
                            </div>
                            {altImages.length > 0 && (
                              <div className="flex gap-1 mt-2 flex-wrap">
                                {altImages.map((img, index) => (
                                  <div key={index} className="relative w-10 h-10 rounded overflow-hidden border">
                                    <img src={img} alt="" className="w-full h-full object-cover" />
                                    <Button
                                      type="button"
                                      variant="destructive"
                                      size="icon"
                                      className="absolute top-0 right-0 h-4 w-4"
                                      onClick={() => removeAltImage(index)}
                                    >
                                      <X className="h-2 w-2" />
                                    </Button>
                                  </div>
                                ))}
                              </div>
                            )}
                          </div>

                          <div className="flex items-center gap-2">
                            <Checkbox
                              id="alt-has-variants"
                              checked={altHasVariants}
                              onCheckedChange={(checked) => setAltHasVariants(!!checked)}
                              data-testid="checkbox-alt-has-variants"
                            />
                            <Label htmlFor="alt-has-variants" className="text-xs">
                              This alternate has variants
                            </Label>
                          </div>
                        </div>
                      )}
                    </div>
                  )}

                  <Collapsible open={alternateOpen} onOpenChange={setAlternateOpen}>
                    <CollapsibleTrigger className="flex items-center gap-2 text-sm text-muted-foreground hover-elevate p-2 rounded-md w-full">
                      {alternateOpen ? <ChevronDown className="h-4 w-4" /> : <ChevronRight className="h-4 w-4" />}
                      <AlertTriangle className="h-4 w-4" />
                      Important Information
                    </CollapsibleTrigger>
                    <CollapsibleContent className="pt-2">
                      <div className="text-xs text-muted-foreground space-y-2 p-3 border rounded-md bg-muted/30">
                        <p>- Alternate products are NEVER visible to staff</p>
                        <p>- Admins can ALWAYS see the alternate in the product detail modal</p>
                        <p>- Used when primary product is out of stock during order review</p>
                      </div>
                    </CollapsibleContent>
                  </Collapsible>
                </CardContent>
              </Card>
            </div>
          </div>
        </div>

        <DialogFooter className="mt-4">
          <Button type="button" variant="outline" onClick={handleClose} data-testid="button-cancel-product">
            Cancel
          </Button>
          <Button
            type="submit"
            form="product-form"
            disabled={isLoading}
            data-testid="button-save-product"
          >
            {isLoading ? "Saving..." : isEditing ? "Update Product" : "Save Product"}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
