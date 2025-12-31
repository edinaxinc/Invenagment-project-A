import { useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { Input } from "@/components/ui/input";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Skeleton } from "@/components/ui/skeleton";
import { OrderCard } from "./OrderCard";
import { OrderDetail } from "./OrderDetail";
import { Search, Package, Filter } from "lucide-react";
import type { OrderWithRelations, OrderStatus } from "@shared/models/orders";
import type { Property } from "@shared/models/properties";
import type { Vendor } from "@shared/models/products";

interface OrderListProps {
  isAdmin?: boolean;
  propertyId?: number;
  filterStatuses?: string[];
  filterUserId?: string;
  excludeUserId?: string;
  showFilters?: boolean;
  showReceiving?: boolean;
}

export function OrderList({ 
  isAdmin = false, 
  propertyId,
  filterStatuses,
  filterUserId,
  excludeUserId,
  showFilters = false,
  showReceiving = false,
}: OrderListProps) {
  const [search, setSearch] = useState("");
  const [selectedPropertyFilter, setSelectedPropertyFilter] = useState<string>("all");
  const [selectedStatusFilter, setSelectedStatusFilter] = useState<string>("all");
  const [selectedOrder, setSelectedOrder] = useState<OrderWithRelations | null>(null);
  const [detailOpen, setDetailOpen] = useState(false);

  // Build query params for server-side filtering (admin only)
  // Staff cannot use server-side filters - they get all their orders and filter client-side
  const queryParams = new URLSearchParams();
  if (isAdmin) {
    if (filterStatuses && filterStatuses.length > 0) {
      queryParams.set("statuses", filterStatuses.join(","));
    }
    if (filterUserId) {
      queryParams.set("userId", filterUserId);
    }
    if (excludeUserId) {
      queryParams.set("excludeUserId", excludeUserId);
    }
    if (propertyId) {
      queryParams.set("propertyId", propertyId.toString());
    }
  }
  const queryString = queryParams.toString();
  const apiUrl = queryString ? `/api/orders?${queryString}` : "/api/orders";

  const { data: orders = [], isLoading } = useQuery<OrderWithRelations[]>({
    queryKey: ["/api/orders", apiUrl],
    queryFn: async () => {
      const res = await fetch(apiUrl, { credentials: "include" });
      if (!res.ok) throw new Error("Failed to fetch orders");
      return res.json();
    },
  });

  const { data: properties = [] } = useQuery<Property[]>({
    queryKey: ["/api/properties"],
    enabled: showFilters,
  });

  // Client-side filtering for UI filters and staff status filtering
  const filteredOrders = orders.filter((order) => {
    // For staff, apply filterStatuses client-side since they can't use server-side filters
    if (!isAdmin && filterStatuses && filterStatuses.length > 0) {
      if (!filterStatuses.includes(order.status)) return false;
    }
    
    if (selectedPropertyFilter !== "all" && order.propertyId !== parseInt(selectedPropertyFilter)) {
      return false;
    }
    
    if (selectedStatusFilter !== "all" && order.status !== selectedStatusFilter) {
      return false;
    }
    
    if (search) {
      const searchLower = search.toLowerCase();
      const matchesSearch = 
        order.orderNumber.toLowerCase().includes(searchLower) ||
        order.property?.name?.toLowerCase().includes(searchLower) ||
        `${order.user?.firstName} ${order.user?.lastName}`.toLowerCase().includes(searchLower);
      if (!matchesSearch) return false;
    }
    
    return true;
  });

  const handleOrderClick = (order: OrderWithRelations) => {
    setSelectedOrder(order);
    setDetailOpen(true);
  };

  if (isLoading) {
    return (
      <div className="space-y-4">
        {[1, 2, 3].map((i) => (
          <Skeleton key={i} className="h-40 w-full" />
        ))}
      </div>
    );
  }

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap gap-3 items-center">
        <div className="relative flex-1 min-w-[200px]">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
          <Input
            placeholder="Search orders..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            className="pl-10"
            data-testid="input-search-orders"
          />
        </div>

        {showFilters && (
          <>
            <Select value={selectedPropertyFilter} onValueChange={setSelectedPropertyFilter}>
              <SelectTrigger className="w-[180px]" data-testid="select-filter-property">
                <SelectValue placeholder="All Properties" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="all">All Properties</SelectItem>
                {properties.map((property) => (
                  <SelectItem key={property.id} value={property.id.toString()}>
                    {property.name}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>

            <Select value={selectedStatusFilter} onValueChange={setSelectedStatusFilter}>
              <SelectTrigger className="w-[150px]" data-testid="select-filter-status">
                <SelectValue placeholder="All Statuses" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="all">All Statuses</SelectItem>
                <SelectItem value="draft">Draft</SelectItem>
                <SelectItem value="pending">Pending</SelectItem>
                <SelectItem value="approved">Approved</SelectItem>
                <SelectItem value="processing">Processing</SelectItem>
                <SelectItem value="shipped">Shipped</SelectItem>
                <SelectItem value="received">Received</SelectItem>
                <SelectItem value="completed">Completed</SelectItem>
                <SelectItem value="rejected">Rejected</SelectItem>
                <SelectItem value="cancelled">Cancelled</SelectItem>
              </SelectContent>
            </Select>
          </>
        )}
      </div>

      {filteredOrders.length === 0 ? (
        <div className="flex flex-col items-center justify-center py-12 text-center text-muted-foreground">
          <Package className="h-12 w-12 mb-4 opacity-50" />
          <p className="text-lg font-medium">No orders found</p>
          <p className="text-sm">
            {search ? "Try adjusting your search criteria" : "No orders to display"}
          </p>
        </div>
      ) : (
        <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
          {filteredOrders.map((order) => (
            <OrderCard
              key={order.id}
              order={order}
              onClick={() => handleOrderClick(order)}
              showReceiving={showReceiving}
            />
          ))}
        </div>
      )}

      <OrderDetail
        order={selectedOrder}
        open={detailOpen}
        onOpenChange={setDetailOpen}
        isAdmin={isAdmin}
        showReceiving={showReceiving}
      />
    </div>
  );
}
