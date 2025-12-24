import { Switch, Route, useLocation, Redirect } from "wouter";
import { useAuth } from "@/hooks/use-auth";
import { useAdminView } from "@/contexts/AdminViewContext";
import { TabNavigation, PlaceholderContent } from "@/components/layout";

const productTabs = [
  { label: "Products", path: "" },
  { label: "Categories", path: "categories", adminOnly: true },
  { label: "Variants", path: "variants", adminOnly: true },
  { label: "Vendors", path: "vendors", adminOnly: true },
  { label: "Bundles", path: "bundles", adminOnly: true },
  { label: "Product Requests", path: "requests", adminOnly: true },
];

function ProductsTab() {
  return <PlaceholderContent title="Products" />;
}

function CategoriesTab() {
  return <PlaceholderContent title="Categories" />;
}

function VariantsTab() {
  return <PlaceholderContent title="Variants" />;
}

function VendorsTab() {
  return <PlaceholderContent title="Vendors" />;
}

function BundlesTab() {
  return <PlaceholderContent title="Bundles" />;
}

function ProductRequestsTab() {
  return <PlaceholderContent title="Product Requests" />;
}

export default function ProductsPage() {
  const { user } = useAuth();
  const { isAdminView } = useAdminView();
  const isAdmin = user?.role === "admin" && isAdminView;

  return (
    <div className="flex flex-col h-full">
      <div className="px-6 pt-6 pb-4">
        <h1 className="text-2xl font-bold">Products</h1>
      </div>

      <TabNavigation tabs={productTabs} basePath="/products" isAdmin={isAdmin} />

      <div className="flex-1 overflow-auto p-6">
        <Switch>
          <Route path="/products" component={ProductsTab} />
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
          <Route>
            <Redirect to="/products" />
          </Route>
        </Switch>
      </div>
    </div>
  );
}
