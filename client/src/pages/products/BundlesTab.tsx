import { useState } from "react";
import { useQuery, useMutation } from "@tanstack/react-query";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import { Plus, Pencil, Trash2, Package } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Badge } from "@/components/ui/badge";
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
import { Checkbox } from "@/components/ui/checkbox";
import { Skeleton } from "@/components/ui/skeleton";
import { ScrollArea } from "@/components/ui/scroll-area";
import { ConfirmDialog } from "@/components/common";
import { SearchInput } from "@/components/products";
import { useToast } from "@/hooks/use-toast";
import { apiRequest, queryClient } from "@/lib/queryClient";
import type { Bundle, Product } from "@shared/models/products";

const bundleFormSchema = z.object({
  name: z.string().min(1, "Name is required"),
  description: z.string().optional(),
  scopeType: z.enum(["all", "property_specific", "unit_specific", "exclude_properties", "exclude_units"]),
  scopeIds: z.array(z.number()).optional(),
  productIds: z.array(z.number()).min(1, "At least one product is required"),
});

type BundleFormData = z.infer<typeof bundleFormSchema>;

export function BundlesTab() {
  const { toast } = useToast();
  const [search, setSearch] = useState("");
  const [editingBundle, setEditingBundle] = useState<Bundle | null>(null);
  const [isDialogOpen, setIsDialogOpen] = useState(false);
  const [deleteBundle, setDeleteBundle] = useState<Bundle | null>(null);
  const [selectedProductIds, setSelectedProductIds] = useState<Set<number>>(new Set());

  const { data: bundles = [], isLoading } = useQuery<Bundle[]>({
    queryKey: ["/api/bundles", search],
  });

  const { data: products = [] } = useQuery<Product[]>({
    queryKey: ["/api/products"],
  });

  const form = useForm<BundleFormData>({
    resolver: zodResolver(bundleFormSchema),
    defaultValues: {
      name: "",
      description: "",
      scopeType: "all",
      scopeIds: [],
      productIds: [],
    },
  });

  const createMutation = useMutation({
    mutationFn: (data: BundleFormData) =>
      apiRequest("POST", "/api/bundles", data),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/bundles"] });
      toast({ title: "Bundle created successfully" });
      closeDialog();
    },
    onError: () => {
      toast({ title: "Failed to create bundle", variant: "destructive" });
    },
  });

  const updateMutation = useMutation({
    mutationFn: (data: BundleFormData & { id: number }) =>
      apiRequest("PATCH", `/api/bundles/${data.id}`, data),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/bundles"] });
      toast({ title: "Bundle updated successfully" });
      closeDialog();
    },
    onError: () => {
      toast({ title: "Failed to update bundle", variant: "destructive" });
    },
  });

  const deleteMutation = useMutation({
    mutationFn: (id: number) =>
      apiRequest("DELETE", `/api/bundles/${id}`),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/bundles"] });
      toast({ title: "Bundle deleted successfully" });
      setDeleteBundle(null);
    },
    onError: () => {
      toast({ title: "Failed to delete bundle", variant: "destructive" });
    },
  });

  const openCreateDialog = () => {
    setEditingBundle(null);
    setSelectedProductIds(new Set());
    form.reset({
      name: "",
      description: "",
      scopeType: "all",
      scopeIds: [],
      productIds: [],
    });
    setIsDialogOpen(true);
  };

  const openEditDialog = (bundle: Bundle) => {
    setEditingBundle(bundle);
    const productIdSet = new Set(bundle.productIds || []);
    setSelectedProductIds(productIdSet);
    form.reset({
      name: bundle.name,
      description: bundle.description || "",
      scopeType: bundle.scopeType as BundleFormData["scopeType"],
      scopeIds: bundle.scopeIds || [],
      productIds: bundle.productIds || [],
    });
    setIsDialogOpen(true);
  };

  const closeDialog = () => {
    setIsDialogOpen(false);
    setEditingBundle(null);
    setSelectedProductIds(new Set());
    form.reset();
  };

  const toggleProduct = (productId: number) => {
    const newSelected = new Set(selectedProductIds);
    if (newSelected.has(productId)) {
      newSelected.delete(productId);
    } else {
      newSelected.add(productId);
    }
    setSelectedProductIds(newSelected);
    form.setValue("productIds", Array.from(newSelected));
  };

  const onSubmit = (data: BundleFormData) => {
    const submitData = {
      ...data,
      productIds: Array.from(selectedProductIds),
    };
    if (editingBundle) {
      updateMutation.mutate({ ...submitData, id: editingBundle.id });
    } else {
      createMutation.mutate(submitData);
    }
  };

  const filteredBundles = search
    ? bundles.filter((b) => b.name.toLowerCase().includes(search.toLowerCase()))
    : bundles;

  const scopeTypeLabels: Record<string, string> = {
    all: "All Properties",
    property_specific: "Specific Properties",
    unit_specific: "Specific Units",
    exclude_properties: "Exclude Properties",
    exclude_units: "Exclude Units",
  };

  return (
    <div className="space-y-4">
      <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
        <SearchInput
          value={search}
          onChange={setSearch}
          placeholder="Search bundles..."
          className="max-w-md w-full"
        />

        <Button onClick={openCreateDialog} className="gap-2" data-testid="button-add-bundle">
          <Plus className="h-4 w-4" />
          Add Bundle
        </Button>
      </div>

      {isLoading ? (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
          {[...Array(6)].map((_, i) => (
            <Skeleton key={i} className="h-48" />
          ))}
        </div>
      ) : filteredBundles.length === 0 ? (
        <div className="flex flex-col items-center justify-center py-16 text-center">
          <Package className="h-12 w-12 text-muted-foreground mb-4" />
          <p className="text-lg font-medium text-muted-foreground">No bundles found</p>
          <p className="text-sm text-muted-foreground">
            {search ? "Try a different search" : "Create bundles to group products together"}
          </p>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
          {filteredBundles.map((bundle) => (
            <Card key={bundle.id} className="hover-elevate" data-testid={`card-bundle-${bundle.id}`}>
              <CardHeader className="pb-2">
                <div className="flex items-start justify-between gap-2">
                  <CardTitle className="text-base">{bundle.name}</CardTitle>
                  <div className="flex items-center gap-1 flex-shrink-0">
                    <Button
                      variant="ghost"
                      size="icon"
                      onClick={() => openEditDialog(bundle)}
                      data-testid={`button-edit-bundle-${bundle.id}`}
                    >
                      <Pencil className="h-4 w-4" />
                    </Button>
                    <Button
                      variant="ghost"
                      size="icon"
                      onClick={() => setDeleteBundle(bundle)}
                      data-testid={`button-delete-bundle-${bundle.id}`}
                    >
                      <Trash2 className="h-4 w-4" />
                    </Button>
                  </div>
                </div>
              </CardHeader>
              <CardContent className="space-y-2">
                {bundle.description && (
                  <p className="text-sm text-muted-foreground line-clamp-2">
                    {bundle.description}
                  </p>
                )}
                <div className="flex flex-wrap gap-2">
                  <Badge variant="outline">{scopeTypeLabels[bundle.scopeType]}</Badge>
                  <Badge variant="secondary">
                    {bundle.productIds?.length || 0} products
                  </Badge>
                </div>
              </CardContent>
            </Card>
          ))}
        </div>
      )}

      <Dialog open={isDialogOpen} onOpenChange={setIsDialogOpen}>
        <DialogContent className="max-w-2xl max-h-[90vh] overflow-y-auto">
          <DialogHeader>
            <DialogTitle>
              {editingBundle ? "Edit Bundle" : "Add Bundle"}
            </DialogTitle>
            <DialogDescription>
              {editingBundle
                ? "Update the bundle details and products"
                : "Create a new bundle by grouping products together"}
            </DialogDescription>
          </DialogHeader>

          <Form {...form}>
            <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-4">
              <FormField
                control={form.control}
                name="name"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>Name *</FormLabel>
                    <FormControl>
                      <Input {...field} placeholder="Bundle name" data-testid="input-bundle-name" />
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
                      <Textarea {...field} placeholder="Bundle description" data-testid="input-bundle-description" />
                    </FormControl>
                    <FormMessage />
                  </FormItem>
                )}
              />

              <FormField
                control={form.control}
                name="scopeType"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>Availability</FormLabel>
                    <Select onValueChange={field.onChange} value={field.value}>
                      <FormControl>
                        <SelectTrigger data-testid="select-scope-type">
                          <SelectValue placeholder="Select availability" />
                        </SelectTrigger>
                      </FormControl>
                      <SelectContent>
                        <SelectItem value="all">All Properties</SelectItem>
                        <SelectItem value="property_specific">Specific Properties Only</SelectItem>
                        <SelectItem value="unit_specific">Specific Units Only</SelectItem>
                        <SelectItem value="exclude_properties">Exclude Certain Properties</SelectItem>
                        <SelectItem value="exclude_units">Exclude Certain Units</SelectItem>
                      </SelectContent>
                    </Select>
                    <FormMessage />
                  </FormItem>
                )}
              />

              <FormField
                control={form.control}
                name="productIds"
                render={() => (
                  <FormItem>
                    <FormLabel>Products *</FormLabel>
                    <FormMessage />
                    <ScrollArea className="h-48 border rounded-lg p-2">
                      {products.length === 0 ? (
                        <p className="text-sm text-muted-foreground text-center py-4">
                          No products available
                        </p>
                      ) : (
                        <div className="space-y-2">
                          {products.map((product) => (
                            <div
                              key={product.id}
                              className="flex items-center gap-2 p-2 rounded hover-elevate cursor-pointer"
                              onClick={() => toggleProduct(product.id)}
                              data-testid={`checkbox-product-${product.id}`}
                            >
                              <Checkbox
                                checked={selectedProductIds.has(product.id)}
                                onCheckedChange={() => toggleProduct(product.id)}
                              />
                              <span className="text-sm">{product.name}</span>
                              <span className="text-xs text-muted-foreground ml-auto">
                                ${product.basePrice}
                              </span>
                            </div>
                          ))}
                        </div>
                      )}
                    </ScrollArea>
                    <p className="text-xs text-muted-foreground">
                      {selectedProductIds.size} product{selectedProductIds.size !== 1 ? "s" : ""} selected
                    </p>
                  </FormItem>
                )}
              />

              <DialogFooter>
                <Button type="button" variant="outline" onClick={closeDialog} data-testid="button-cancel-bundle">
                  Cancel
                </Button>
                <Button
                  type="submit"
                  disabled={createMutation.isPending || updateMutation.isPending}
                  data-testid="button-save-bundle"
                >
                  {editingBundle ? "Update" : "Create"}
                </Button>
              </DialogFooter>
            </form>
          </Form>
        </DialogContent>
      </Dialog>

      <ConfirmDialog
        open={!!deleteBundle}
        onOpenChange={(open) => !open && setDeleteBundle(null)}
        title="Delete Bundle"
        description={`Are you sure you want to delete "${deleteBundle?.name}"? This action cannot be undone.`}
        confirmText="Delete"
        onConfirm={() => deleteBundle && deleteMutation.mutate(deleteBundle.id)}
        isLoading={deleteMutation.isPending}
        variant="destructive"
      />
    </div>
  );
}
