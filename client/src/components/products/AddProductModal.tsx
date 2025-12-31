import { useState, useEffect } from "react";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import { useMutation, useQuery } from "@tanstack/react-query";
import { X, Plus, Image as ImageIcon, ChevronDown, ChevronRight, AlertTriangle } from "lucide-react";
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
import type { Category, Vendor, ProductWithRelations } from "@shared/models/products";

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

  const { data: categories = [] } = useQuery<Category[]>({
    queryKey: ["/api/categories"],
  });

  const { data: vendors = [] } = useQuery<Vendor[]>({
    queryKey: ["/api/vendors"],
  });

  const { data: products = [] } = useQuery<ProductWithRelations[]>({
    queryKey: ["/api/products"],
  });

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
      createMutation.mutate(submitData);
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
                        onCheckedChange={(checked) => setHasVariants(!!checked)}
                        data-testid="checkbox-has-variants"
                      />
                      <Label htmlFor="has-variants" className="font-medium">
                        This product has variants
                      </Label>
                    </div>

                    {hasVariants && (
                      <Card>
                        <CardContent className="pt-4">
                          <p className="text-sm text-muted-foreground">
                            Variant configuration will be available in the Variants tab after saving the product.
                            You can define variant types (Color, Size, etc.) and their values there.
                          </p>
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
