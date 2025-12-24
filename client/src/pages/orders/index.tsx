import { Switch, Route, Redirect } from "wouter";
import { useAuth } from "@/hooks/use-auth";
import { useAdminView } from "@/contexts/AdminViewContext";
import { TabNavigation, PlaceholderContent } from "@/components/layout";

const adminOrderTabs = [
  { label: "Staff Orders", path: "" },
  { label: "Admin Orders", path: "admin" },
];

function StaffOrdersTab() {
  return <PlaceholderContent title="Staff Orders" />;
}

function AdminOrdersTab() {
  return <PlaceholderContent title="Admin Orders" />;
}

function MyOrdersContent() {
  return <PlaceholderContent title="My Orders" />;
}

export default function OrdersPage() {
  const { user } = useAuth();
  const { isAdminView } = useAdminView();
  const isAdmin = user?.role === "admin" && isAdminView;

  if (!isAdmin) {
    return (
      <div className="flex flex-col h-full">
        <div className="px-6 pt-6 pb-4">
          <h1 className="text-2xl font-bold">My Orders</h1>
        </div>
        <div className="flex-1 overflow-auto p-6">
          <MyOrdersContent />
        </div>
      </div>
    );
  }

  return (
    <div className="flex flex-col h-full">
      <div className="px-6 pt-6 pb-4">
        <h1 className="text-2xl font-bold">Orders</h1>
      </div>

      <TabNavigation tabs={adminOrderTabs} basePath="/orders" isAdmin={true} />

      <div className="flex-1 overflow-auto p-6">
        <Switch>
          <Route path="/orders" component={StaffOrdersTab} />
          <Route path="/orders/admin" component={AdminOrdersTab} />
          <Route>
            <Redirect to="/orders" />
          </Route>
        </Switch>
      </div>
    </div>
  );
}
