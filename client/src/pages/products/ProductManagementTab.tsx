import { useState, useEffect } from "react";
import { useLocation, useSearch } from "wouter";
import { useQuery, useMutation } from "@tanstack/react-query";
import { useAuth } from "@/hooks/use-auth";
import { useAdminView } from "@/contexts/AdminViewContext";
import { useToast } from "@/hooks/use-toast";
import {
  SearchInput,
  ViewToggle,
  AddProductModal,
  ImportCSVModal,
  type ViewMode,
} from "@/components/products";
import { FilterPanel } from "@/components/products/FilterPanel";
import { Card, CardContent } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Checkbox } from "@/components/ui/checkbox";
import { Skeleton } from "@/components/ui/skeleton";
import { ConfirmDialog } from "@/components/common/ConfirmDialog";
import {
  Plus,
  Upload,
  Download,
  Package,
  Pencil,
  Trash2,
} from "lucide-react";
import { apiRequest, queryClient } from "@/lib/queryClient";
import type { ProductWithRelations, Category, Vendor } from "@shared/models/products";

const accessTypeBadgeMap: Record<string, { label: string; variant: "secondary" | "outline" }> = {
  general: { label: "General", variant: "secondary" },
  property_specific: { label: "Property Only", variant: "outline" },
  unit_specific: { label: "Unit Only", variant: "outline" },
};

export function ProductManagementTab() {
  const { user } = useAuth();
  const { isAdminView } = useAdminView();
  const { toast } = useToast();
  const [, setLocation] = useLocation();
  const searchParams = useSearch();
  const isAdmin = user?.role === "admin" && isAdminView;

  const [search, setSearch] = useState("");
  const [viewMode, setViewMode] = useState<ViewMode>("grid");
  const [selectedCategories, setSelectedCategories] = useState<(string | number)[]>([]);
  const [selectedVendors, setSelectedVendors] = useState<(string | number)[]>([]);
  const [selectedAccessTypes, setSelectedAccessTypes] = useState<(string | number)[]>([]);
  const [selectedProducts, setSelectedProducts] = useState<number[]>([]);
  const [showAddProduct, setShowAddProduct] = useState(false);
  const [showImportCSV, setShowImportCSV] = useState(false);
  const [editingProduct, setEditingProduct] = useState<ProductWithRelations | null>(null);
  const [deleteProduct, setDeleteProduct] = useState<ProductWithRelations | null>(null);
  const [showBulkDelete, setShowBulkDelete] = useState(false);

  const { data: products = [], isLoading: productsLoading } = useQuery<ProductWithRelations[]>({
    queryKey: ["/api/products", search],
  });

  useEffect(() => {
    const params = new URLSearchParams(searchParams);
    const editId = params.get("edit");
    if (editId && products.length > 0) {
      const productToEdit = products.find((p) => p.id === parseInt(editId));
      if (productToEdit) {
        setEditingProduct(productToEdit);
        setLocation("/products/management", { replace: true });
      }
    }
  }, [searchParams, products, setLocation]);

  const { data: categories = [] } = useQuery<Category[]>({
    queryKey: ["/api/categories"],
  });

  const { data: vendors = [] } = useQuery<Vendor[]>({
    queryKey: ["/api/vendors"],
  });

  const deleteMutation = useMutation({
    mutationFn: (productId: number) => apiRequest("DELETE", `/api/products/${productId}`),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/products"] });
      toast({ title: "Product deleted successfully" });
      setDeleteProduct(null);
    },
    onError: () => {
      toast({ title: "Failed to delete product", variant: "destructive" });
    },
  });

  const bulkDeleteMutation = useMutation({
    mutationFn: async () => {
      await Promise.all(selectedProducts.map((id) => apiRequest("DELETE", `/api/products/${id}`)));
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/products"] });
      toast({ title: `${selectedProducts.length} products deleted successfully` });
      setSelectedProducts([]);
      setShowBulkDelete(false);
    },
    onError: () => {
      toast({ title: "Failed to delete some products", variant: "destructive" });
    },
  });

  const filteredProducts = products.filter((p) => {
    if (selectedCategories.length > 0 && p.categoryId && !selectedCategories.includes(p.categoryId)) {
      return false;
    }
    if (selectedVendors.length > 0 && !selectedVendors.includes(p.vendorId)) {
      return false;
    }
    if (selectedAccessTypes.length > 0 && !selectedAccessTypes.includes(p.accessType)) {
      return false;
    }
    if (search) {
      const searchLower = search.toLowerCase();
      return (
        p.name.toLowerCase().includes(searchLower) ||
        p.sku.toLowerCase().includes(searchLower) ||
        p.description?.toLowerCase().includes(searchLower)
      );
    }
    return true;
  });

  const activeFilterCount =
    selectedCategories.length + selectedVendors.length + selectedAccessTypes.length;

  const clearAllFilters = () => {
    setSelectedCategories([]);
    setSelectedVendors([]);
    setSelectedAccessTypes([]);
  };

  const handleSelectProduct = (productId: number, checked: boolean) => {
    if (checked) {
      setSelectedProducts((prev) => [...prev, productId]);
    } else {
      setSelectedProducts((prev) => prev.filter((id) => id !== productId));
    }
  };

  const handleSelectAll = (checked: boolean) => {
    if (checked) {
      setSelectedProducts(filteredProducts.map((p) => p.id));
    } else {
      setSelectedProducts([]);
    }
  };

  const handleExportCSV = () => {
    const productsToExport = selectedProducts.length > 0
      ? filteredProducts.filter((p) => selectedProducts.includes(p.id))
      : filteredProducts;

    const headers = ["Name", "SKU", "Description", "Category", "Vendor", "Price", "Access Type", "Has Variants"];
    const rows = productsToExport.map((p) => [
      p.name,
      p.sku,
      p.description || "",
      p.category?.name || "",
      p.vendor?.name || "",
      p.basePrice,
      p.accessType,
      p.hasVariants ? "Yes" : "No",
    ]);

    const csvContent = [
      headers.join(","),
      ...rows.map((row) => row.map((cell) => `"${String(cell).replace(/"/g, '""')}"`).join(",")),
    ].join("\n");

    const blob = new Blob([csvContent], { type: "text/csv" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `products-export-${new Date().toISOString().split("T")[0]}.csv`;
    a.click();
    URL.revokeObjectURL(url);

    toast({ title: `Exported ${productsToExport.length} products` });
  };

  const filterSections = [
    {
      id: "categories",
      label: "Categories",
      options: categories.map((c) => ({ value: c.id, label: c.name, count: c.productCount ?? 0 })),
      selectedValues: selectedCategories,
      onChange: setSelectedCategories,
    },
    {
      id: "vendors",
      label: "Vendors",
      options: vendors.map((v) => ({ value: v.id, label: v.name, count: v.productCount ?? 0 })),
      selectedValues: selectedVendors,
      onChange: setSelectedVendors,
    },
    {
      id: "accessType",
      label: "Access Type",
      options: [
        { value: "general", label: "General" },
        { value: "property_specific", label: "Property Specific" },
        { value: "unit_specific", label: "Unit Specific" },
      ],
      selectedValues: selectedAccessTypes,
      onChange: setSelectedAccessTypes,
    },
  ];

  const allSelected = filteredProducts.length > 0 && selectedProducts.length === filteredProducts.length;

  if (!isAdmin) {
    return null;
  }

  return (
    <div className="space-y-4">
      <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
        <div className="flex items-center gap-2 flex-1 w-full sm:w-auto">
          <SearchInput
            value={search}
            onChange={setSearch}
            placeholder="Search by name, SKU, description..."
            className="flex-1 max-w-md"
          />
          <FilterPanel
            sections={filterSections}
            onClearAll={clearAllFilters}
            activeFilterCount={activeFilterCount}
          />
        </div>

        <div className="flex items-center gap-2 flex-wrap">
          <ViewToggle mode={viewMode} onChange={setViewMode} />
          <Button variant="outline" className="gap-2" onClick={() => setShowImportCSV(true)} data-testid="button-import-csv">
            <Upload className="h-4 w-4" />
            Import CSV
          </Button>
          <Button variant="outline" className="gap-2" onClick={handleExportCSV} data-testid="button-export-csv">
            <Download className="h-4 w-4" />
            Export CSV
          </Button>
          <Button className="gap-2" onClick={() => setShowAddProduct(true)} data-testid="button-add-product">
            <Plus className="h-4 w-4" />
            Add Product
          </Button>
        </div>
      </div>

      {selectedProducts.length > 0 && (
        <div className="flex items-center gap-4 p-3 bg-muted rounded-md">
          <span className="text-sm font-medium">{selectedProducts.length} selected</span>
          <Button
            variant="destructive"
            size="sm"
            onClick={() => setShowBulkDelete(true)}
            data-testid="button-bulk-delete"
          >
            <Trash2 className="h-4 w-4 mr-2" />
            Delete Selected
          </Button>
          <Button
            variant="ghost"
            size="sm"
            onClick={() => setSelectedProducts([])}
            data-testid="button-clear-selection"
          >
            Clear Selection
          </Button>
        </div>
      )}

      {productsLoading ? (
        <div className={viewMode === "grid" ? "grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-4" : "space-y-2"}>
          {[...Array(8)].map((_, i) => (
            <Skeleton key={i} className={viewMode === "grid" ? "h-72" : "h-16"} />
          ))}
        </div>
      ) : filteredProducts.length === 0 ? (
        <div className="flex flex-col items-center justify-center py-16 text-center">
          <p className="text-lg font-medium text-muted-foreground">No products found</p>
          <p className="text-sm text-muted-foreground">
            {search || activeFilterCount > 0
              ? "Try adjusting your search or filters"
              : "Add your first product to get started"}
          </p>
        </div>
      ) : viewMode === "grid" ? (
        <div className="space-y-4">
          <div className="flex items-center gap-2">
            <Checkbox
              checked={allSelected}
              onCheckedChange={handleSelectAll}
              data-testid="checkbox-select-all"
            />
            <span className="text-sm text-muted-foreground">Select all</span>
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-4">
            {filteredProducts.map((product) => (
              <ManagementProductCard
                key={product.id}
                product={product}
                selected={selectedProducts.includes(product.id)}
                onSelect={(checked) => handleSelectProduct(product.id, checked)}
                onEdit={() => setEditingProduct(product)}
                onDelete={() => setDeleteProduct(product)}
              />
            ))}
          </div>
        </div>
      ) : (
        <div className="space-y-2">
          <div className="flex items-center gap-4 px-4 py-2 bg-muted rounded-md text-sm font-medium">
            <Checkbox
              checked={allSelected}
              onCheckedChange={handleSelectAll}
              data-testid="checkbox-select-all"
            />
            <span className="w-12">Image</span>
            <span className="flex-1">Name</span>
            <span className="w-28">SKU</span>
            <span className="w-28">Category</span>
            <span className="w-28">Vendor</span>
            <span className="w-20">Price</span>
            <span className="w-20">Variants</span>
            <span className="w-24">Actions</span>
          </div>
          {filteredProducts.map((product) => (
            <ManagementProductListItem
              key={product.id}
              product={product}
              selected={selectedProducts.includes(product.id)}
              onSelect={(checked) => handleSelectProduct(product.id, checked)}
              onEdit={() => setEditingProduct(product)}
              onDelete={() => setDeleteProduct(product)}
            />
          ))}
        </div>
      )}

      <AddProductModal
        open={showAddProduct}
        onClose={() => setShowAddProduct(false)}
      />

      <AddProductModal
        open={!!editingProduct}
        onClose={() => setEditingProduct(null)}
        editingProduct={editingProduct}
      />

      <ImportCSVModal
        open={showImportCSV}
        onClose={() => setShowImportCSV(false)}
      />

      <ConfirmDialog
        open={!!deleteProduct}
        onOpenChange={(open) => !open && setDeleteProduct(null)}
        title="Delete Product"
        description={`Are you sure you want to delete "${deleteProduct?.name}"? This action can be undone from Settings > Deleted Items.`}
        confirmText="Delete"
        variant="destructive"
        onConfirm={() => deleteProduct && deleteMutation.mutate(deleteProduct.id)}
        isLoading={deleteMutation.isPending}
      />

      <ConfirmDialog
        open={showBulkDelete}
        onOpenChange={setShowBulkDelete}
        title="Delete Selected Products"
        description={`Are you sure you want to delete ${selectedProducts.length} products? This action can be undone from Settings > Deleted Items.`}
        confirmText="Delete All"
        variant="destructive"
        onConfirm={() => bulkDeleteMutation.mutate()}
        isLoading={bulkDeleteMutation.isPending}
      />
    </div>
  );
}

function ManagementProductCard({
  product,
  selected,
  onSelect,
  onEdit,
  onDelete,
}: {
  product: ProductWithRelations;
  selected: boolean;
  onSelect: (checked: boolean) => void;
  onEdit: () => void;
  onDelete: () => void;
}) {
  const images = (product.images as string[] | null) || [];
  const hasImages = images.length > 0;
  const primaryImage = hasImages ? images[0] : null;
  const basePrice = parseFloat(product.basePrice);
  const badge = accessTypeBadgeMap[product.accessType] || { label: product.accessType, variant: "secondary" as const };

  return (
    <Card className="overflow-visible" data-testid={`card-manage-product-${product.id}`}>
      <div className="relative">
        <div className="absolute top-2 left-2 z-10">
          <Checkbox
            checked={selected}
            onCheckedChange={onSelect}
            className="bg-background"
            data-testid={`checkbox-product-${product.id}`}
          />
        </div>
        <div className="aspect-[4/3] overflow-hidden rounded-t-lg bg-muted">
          {primaryImage ? (
            <img
              src={primaryImage}
              alt={product.name}
              className="w-full h-full object-cover"
            />
          ) : (
            <div className="w-full h-full flex items-center justify-center">
              <Package className="h-12 w-12 text-muted-foreground" />
            </div>
          )}
        </div>
      </div>
      <CardContent className="p-4">
        <div className="space-y-2">
          <div className="flex items-start justify-between gap-2">
            <h3 className="font-medium text-sm line-clamp-2">{product.name}</h3>
            <Badge variant={badge.variant} className="shrink-0">
              {badge.label}
            </Badge>
          </div>

          <div className="flex items-center gap-2 text-xs text-muted-foreground">
            {product.category && <span>{product.category.name}</span>}
            {product.category && product.vendor && <span>|</span>}
            {product.vendor && <span>{product.vendor.name}</span>}
          </div>

          <p className="text-lg font-bold">${basePrice.toFixed(2)}</p>

          <p className="text-xs text-muted-foreground">SKU: {product.sku}</p>

          {product.hasVariants && product.variants && product.variants.length > 0 && (
            <p className="text-xs text-muted-foreground">
              {product.variants.length} variant{product.variants.length > 1 ? "s" : ""}
            </p>
          )}

          <div className="flex items-center gap-2 pt-2">
            <Button
              variant="outline"
              size="sm"
              className="flex-1 gap-1"
              onClick={onEdit}
              data-testid={`button-edit-product-${product.id}`}
            >
              <Pencil className="h-3 w-3" />
              Edit
            </Button>
            <Button
              variant="outline"
              size="sm"
              className="flex-1 gap-1 text-destructive hover:text-destructive"
              onClick={onDelete}
              data-testid={`button-delete-product-${product.id}`}
            >
              <Trash2 className="h-3 w-3" />
              Delete
            </Button>
          </div>
        </div>
      </CardContent>
    </Card>
  );
}

function ManagementProductListItem({
  product,
  selected,
  onSelect,
  onEdit,
  onDelete,
}: {
  product: ProductWithRelations;
  selected: boolean;
  onSelect: (checked: boolean) => void;
  onEdit: () => void;
  onDelete: () => void;
}) {
  const images = (product.images as string[] | null) || [];
  const hasImages = images.length > 0;
  const primaryImage = hasImages ? images[0] : null;
  const basePrice = parseFloat(product.basePrice);

  return (
    <div
      className="flex items-center gap-4 px-4 py-3 bg-card border rounded-md hover-elevate"
      data-testid={`row-manage-product-${product.id}`}
    >
      <Checkbox
        checked={selected}
        onCheckedChange={onSelect}
        data-testid={`checkbox-product-${product.id}`}
      />
      <div className="w-12 h-12 rounded-md overflow-hidden bg-muted shrink-0">
        {primaryImage ? (
          <img src={primaryImage} alt={product.name} className="w-full h-full object-cover" />
        ) : (
          <div className="w-full h-full flex items-center justify-center">
            <Package className="h-6 w-6 text-muted-foreground" />
          </div>
        )}
      </div>
      <span className="flex-1 font-medium text-sm truncate">{product.name}</span>
      <span className="w-28 text-sm text-muted-foreground truncate">{product.sku}</span>
      <span className="w-28 text-sm text-muted-foreground truncate">{product.category?.name || "-"}</span>
      <span className="w-28 text-sm text-muted-foreground truncate">{product.vendor?.name || "-"}</span>
      <span className="w-20 text-sm font-medium">${basePrice.toFixed(2)}</span>
      <span className="w-20 text-sm text-muted-foreground">
        {product.hasVariants && product.variants ? product.variants.length : "-"}
      </span>
      <div className="w-24 flex items-center gap-1">
        <Button
          variant="ghost"
          size="icon"
          onClick={onEdit}
          data-testid={`button-edit-product-${product.id}`}
        >
          <Pencil className="h-4 w-4" />
        </Button>
        <Button
          variant="ghost"
          size="icon"
          onClick={onDelete}
          data-testid={`button-delete-product-${product.id}`}
        >
          <Trash2 className="h-4 w-4 text-destructive" />
        </Button>
      </div>
    </div>
  );
}
