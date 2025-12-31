import { useState } from "react";
import { Switch, Route, Redirect } from "wouter";
import { useQuery } from "@tanstack/react-query";
import { useAuth } from "@/hooks/use-auth";
import { useAdminView } from "@/contexts/AdminViewContext";
import { useCart } from "@/contexts/CartContext";
import { useToast } from "@/hooks/use-toast";
import { TabNavigation, PlaceholderContent } from "@/components/layout";
import {
  SearchInput,
  ViewToggle,
  ProductCard,
  ProductListItem,
  ProductDetailModal,
  AddProductModal,
  StaffRequestProductForm,
  type ViewMode,
} from "@/components/products";
import { FilterPanel } from "@/components/products/FilterPanel";
import { Skeleton } from "@/components/ui/skeleton";
import { Button } from "@/components/ui/button";
import { Plus } from "lucide-react";
import { CategoriesTab } from "./CategoriesTab";
import { VendorsTab } from "./VendorsTab";
import { VariantsTab } from "./VariantsTab";
import { BundlesTab } from "./BundlesTab";
import { ProductRequestsTab } from "./ProductRequestsTab";
import type { ProductWithRelations, Category, Vendor } from "@shared/models/products";

const getProductTabs = (isAdmin: boolean) => {
  if (isAdmin) {
    return [
      { label: "Products", path: "" },
      { label: "Categories", path: "categories", adminOnly: true },
      { label: "Variants", path: "variants", adminOnly: true },
      { label: "Vendors", path: "vendors", adminOnly: true },
      { label: "Bundles", path: "bundles", adminOnly: true },
      { label: "Product Requests", path: "requests", adminOnly: true },
    ];
  }
  return [
    { label: "Products", path: "" },
    { label: "Request a Product", path: "request" },
  ];
};

function ProductsTab() {
  const { user } = useAuth();
  const { isAdminView } = useAdminView();
  const { addToCart } = useCart();
  const { toast } = useToast();
  const isAdmin = user?.role === "admin" && isAdminView;

  const [search, setSearch] = useState("");
  const [viewMode, setViewMode] = useState<ViewMode>("grid");
  const [selectedProduct, setSelectedProduct] = useState<ProductWithRelations | null>(null);
  const [selectedCategories, setSelectedCategories] = useState<(string | number)[]>([]);
  const [selectedVendors, setSelectedVendors] = useState<(string | number)[]>([]);
  const [selectedAccessTypes, setSelectedAccessTypes] = useState<(string | number)[]>([]);
  const [showAddProduct, setShowAddProduct] = useState(false);

  const { data: products = [], isLoading: productsLoading } = useQuery<ProductWithRelations[]>({
    queryKey: ["/api/products", search],
  });

  const { data: categories = [] } = useQuery<Category[]>({
    queryKey: ["/api/categories"],
  });

  const { data: vendors = [] } = useQuery<Vendor[]>({
    queryKey: ["/api/vendors"],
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

  const handleAddToCart = (product: ProductWithRelations) => {
    addToCart(product);
    toast({
      title: "Added to cart",
      description: `${product.name} has been added to your cart.`,
    });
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

  return (
    <div className="space-y-4">
      <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
        <div className="flex items-center gap-2 flex-1 w-full sm:w-auto">
          <SearchInput
            value={search}
            onChange={setSearch}
            placeholder="Search products..."
            className="flex-1 max-w-md"
          />
          <FilterPanel
            sections={filterSections}
            onClearAll={clearAllFilters}
            activeFilterCount={activeFilterCount}
          />
        </div>

        <div className="flex items-center gap-2">
          <ViewToggle mode={viewMode} onChange={setViewMode} />
          {isAdmin && (
            <Button className="gap-2" onClick={() => setShowAddProduct(true)} data-testid="button-add-product">
              <Plus className="h-4 w-4" />
              Add Product
            </Button>
          )}
        </div>
      </div>

      {productsLoading ? (
        <div className={viewMode === "grid" ? "grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-4" : "space-y-2"}>
          {[...Array(8)].map((_, i) => (
            <Skeleton key={i} className={viewMode === "grid" ? "h-64" : "h-20"} />
          ))}
        </div>
      ) : filteredProducts.length === 0 ? (
        <div className="flex flex-col items-center justify-center py-16 text-center">
          <p className="text-lg font-medium text-muted-foreground">No products found</p>
          <p className="text-sm text-muted-foreground">
            {search || activeFilterCount > 0
              ? "Try adjusting your search or filters"
              : "Products will appear here once added"}
          </p>
        </div>
      ) : viewMode === "grid" ? (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-4">
          {filteredProducts.map((product) => (
            <ProductCard
              key={product.id}
              product={product}
              onView={setSelectedProduct}
              onAddToCart={handleAddToCart}
              showActions={isAdmin}
            />
          ))}
        </div>
      ) : (
        <div className="space-y-2">
          {filteredProducts.map((product) => (
            <ProductListItem
              key={product.id}
              product={product}
              onView={setSelectedProduct}
              onAddToCart={handleAddToCart}
              showActions={isAdmin}
            />
          ))}
        </div>
      )}

      <ProductDetailModal
        product={selectedProduct}
        open={!!selectedProduct}
        onClose={() => setSelectedProduct(null)}
        onAddToCart={handleAddToCart}
      />

      {isAdmin && (
        <AddProductModal
          open={showAddProduct}
          onClose={() => setShowAddProduct(false)}
        />
      )}
    </div>
  );
}


export default function ProductsPage() {
  const { user } = useAuth();
  const { isAdminView } = useAdminView();
  const isAdmin = user?.role === "admin" && isAdminView;
  const tabs = getProductTabs(isAdmin);

  return (
    <div className="flex flex-col h-full">
      <div className="px-6 pt-6 pb-4">
        <h1 className="text-2xl font-bold">Products</h1>
      </div>

      <TabNavigation tabs={tabs} basePath="/products" isAdmin={isAdmin} />

      <div className="flex-1 overflow-auto p-6">
        <Switch>
          <Route path="/products/categories">
            {isAdmin ? <CategoriesTab /> : <Redirect to="/products" />}
          </Route>
          <Route path="/products/variants">
            {isAdmin ? <VariantsTab /> : <Redirect to="/products" />}
          </Route>
          <Route path="/products/vendors">
            {isAdmin ? <VendorsTab /> : <Redirect to="/products" />}
          </Route>
          <Route path="/products/bundles">
            {isAdmin ? <BundlesTab /> : <Redirect to="/products" />}
          </Route>
          <Route path="/products/requests">
            {isAdmin ? <ProductRequestsTab /> : <Redirect to="/products" />}
          </Route>
          <Route path="/products/request">
            {!isAdmin ? <StaffRequestProductForm /> : <Redirect to="/products" />}
          </Route>
          <Route path="/products" component={ProductsTab} />
          <Route>
            <Redirect to="/products" />
          </Route>
        </Switch>
      </div>
    </div>
  );
}
