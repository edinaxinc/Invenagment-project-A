import { Switch, Route, Redirect } from "wouter";
import { useAuth } from "@/hooks/use-auth";
import { useAdminView } from "@/contexts/AdminViewContext";
import { TabNavigation } from "@/components/layout";
import { OrderList } from "@/components/orders";

const adminOrderTabs = [
  { label: "Pending Approval", path: "" },
  { label: "Active Orders", path: "active" },
  { label: "Order History", path: "history" },
];

function PendingApprovalTab() {
  return <OrderList isAdmin={true} />;
}

function ActiveOrdersTab() {
  return <OrderList isAdmin={true} />;
}

function OrderHistoryTab() {
  return <OrderList isAdmin={true} />;
}

function MyOrdersContent() {
  return <OrderList isAdmin={false} />;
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
          <p className="text-muted-foreground">View and track your orders</p>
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
        <h1 className="text-2xl font-bold">Order Management</h1>
        <p className="text-muted-foreground">Review and manage all orders</p>
      </div>

      <TabNavigation tabs={adminOrderTabs} basePath="/orders" isAdmin={true} />

      <div className="flex-1 overflow-auto p-6">
        <Switch>
          <Route path="/orders" component={PendingApprovalTab} />
          <Route path="/orders/active" component={ActiveOrdersTab} />
          <Route path="/orders/history" component={OrderHistoryTab} />
          <Route>
            <Redirect to="/orders" />
          </Route>
        </Switch>
      </div>
    </div>
  );
}
