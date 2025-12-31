import { useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { useAuth } from "@/hooks/use-auth";
import { useAdminView } from "@/contexts/AdminViewContext";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { OrderList } from "@/components/orders";
import { FileText, Clock, Package, CheckCircle, XCircle, Ban, Inbox, Send } from "lucide-react";
import type { OrderWithRelations } from "@shared/models/orders";

const staffStatusTabs = [
  { value: "drafts", label: "Drafts", icon: FileText, statuses: ["draft"] },
  { value: "pending", label: "Pending", icon: Clock, statuses: ["pending"] },
  { value: "active", label: "Active", icon: Package, statuses: ["approved", "processing", "shipped"] },
  { value: "received", label: "Received", icon: CheckCircle, statuses: ["partial_received", "received", "completed"] },
  { value: "rejected", label: "Rejected", icon: XCircle, statuses: ["rejected"] },
  { value: "cancelled", label: "Cancelled", icon: Ban, statuses: ["cancelled"] },
];

function StaffOrdersView() {
  const [activeTab, setActiveTab] = useState("pending");
  const currentTabConfig = staffStatusTabs.find(tab => tab.value === activeTab);

  return (
    <div className="flex flex-col h-full">
      <div className="px-6 pt-6 pb-4">
        <h1 className="text-2xl font-bold">My Orders</h1>
        <p className="text-muted-foreground">View and track your purchase requests</p>
      </div>

      <Tabs value={activeTab} onValueChange={setActiveTab} className="flex-1 flex flex-col">
        <div className="px-6 border-b">
          <TabsList className="h-auto p-0 bg-transparent gap-4">
            {staffStatusTabs.map((tab) => (
              <TabsTrigger
                key={tab.value}
                value={tab.value}
                className="flex items-center gap-1.5 border-b-2 border-transparent data-[state=active]:border-primary rounded-none pb-3 pt-1 px-1"
                data-testid={`tab-staff-orders-${tab.value}`}
              >
                <tab.icon className="h-4 w-4" />
                {tab.label}
              </TabsTrigger>
            ))}
          </TabsList>
        </div>

        <div className="flex-1 overflow-auto p-6">
          {staffStatusTabs.map((tab) => (
            <TabsContent key={tab.value} value={tab.value} className="mt-0 h-full">
              <OrderList
                isAdmin={false}
                filterStatuses={tab.statuses}
                showReceiving={tab.value === "active" || tab.value === "received"}
              />
            </TabsContent>
          ))}
        </div>
      </Tabs>
    </div>
  );
}

function AdminOrdersView() {
  const [primaryTab, setPrimaryTab] = useState("staff");
  const { user } = useAuth();

  return (
    <div className="flex flex-col h-full">
      <div className="px-6 pt-6 pb-4">
        <h1 className="text-2xl font-bold">Order Management</h1>
        <p className="text-muted-foreground">Review and manage all purchase orders</p>
      </div>

      <Tabs value={primaryTab} onValueChange={setPrimaryTab} className="flex-1 flex flex-col">
        <div className="px-6 border-b">
          <TabsList className="h-auto p-0 bg-transparent gap-6">
            <TabsTrigger
              value="staff"
              className="flex items-center gap-2 border-b-2 border-transparent data-[state=active]:border-primary rounded-none pb-3 pt-1 px-1"
              data-testid="tab-admin-staff-orders"
            >
              <Inbox className="h-4 w-4" />
              Staff Orders
            </TabsTrigger>
            <TabsTrigger
              value="admin"
              className="flex items-center gap-2 border-b-2 border-transparent data-[state=active]:border-primary rounded-none pb-3 pt-1 px-1"
              data-testid="tab-admin-admin-orders"
            >
              <Send className="h-4 w-4" />
              Admin Orders
            </TabsTrigger>
          </TabsList>
        </div>

        <div className="flex-1 overflow-auto p-6">
          <TabsContent value="staff" className="mt-0 h-full">
            <OrderList
              isAdmin={true}
              excludeUserId={user?.id}
              showFilters={true}
            />
          </TabsContent>
          <TabsContent value="admin" className="mt-0 h-full">
            <OrderList
              isAdmin={true}
              filterUserId={user?.id}
              showFilters={true}
            />
          </TabsContent>
        </div>
      </Tabs>
    </div>
  );
}

export default function OrdersPage() {
  const { user } = useAuth();
  const { isAdminView } = useAdminView();
  const isAdmin = user?.role === "admin" && isAdminView;

  if (!isAdmin) {
    return <StaffOrdersView />;
  }

  return <AdminOrdersView />;
}
