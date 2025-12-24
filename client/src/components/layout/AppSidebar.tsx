import { useLocation, Link } from "wouter";
import { useAuth } from "@/hooks/use-auth";
import { useAdminView } from "@/contexts/AdminViewContext";
import {
  Home,
  Package,
  ClipboardList,
  ShoppingCart,
  Building2,
  BarChart3,
  Bell,
  Users,
  Settings,
  Shield,
  ChevronLeft,
  ChevronRight,
} from "lucide-react";
import {
  Sidebar,
  SidebarContent,
  SidebarFooter,
  SidebarGroup,
  SidebarGroupContent,
  SidebarHeader,
  SidebarMenu,
  SidebarMenuButton,
  SidebarMenuItem,
  useSidebar,
} from "@/components/ui/sidebar";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";

interface MenuItem {
  icon: React.ElementType;
  label: string;
  route: string;
  badge?: number;
  adminOnly?: boolean;
}

const adminMenuItems: MenuItem[] = [
  { icon: Home, label: "Dashboard", route: "/dashboard" },
  { icon: Package, label: "Products", route: "/products" },
  { icon: ClipboardList, label: "Inventory", route: "/inventory" },
  { icon: ShoppingCart, label: "Orders", route: "/orders" },
  { icon: Building2, label: "Properties & Units", route: "/properties" },
  { icon: BarChart3, label: "Reports", route: "/reports", adminOnly: true },
  { icon: Bell, label: "Alerts", route: "/alerts", badge: 0, adminOnly: true },
  { icon: Users, label: "Users", route: "/users", adminOnly: true },
  { icon: Shield, label: "Permission Groups", route: "/permission-groups", adminOnly: true },
  { icon: Settings, label: "Settings", route: "/settings", adminOnly: true },
];

const staffMenuItems: MenuItem[] = [
  { icon: Home, label: "Dashboard", route: "/dashboard" },
  { icon: Package, label: "Products", route: "/products" },
  { icon: ClipboardList, label: "Inventory", route: "/inventory" },
  { icon: ShoppingCart, label: "Orders", route: "/orders" },
  { icon: Building2, label: "Properties & Units", route: "/properties" },
];

export function AppSidebar() {
  const { user } = useAuth();
  const { isAdminView } = useAdminView();
  const [location] = useLocation();
  const { state, toggleSidebar } = useSidebar();
  const isCollapsed = state === "collapsed";

  const isAdmin = user?.role === "admin";
  const showAdminMenu = isAdmin && isAdminView;
  const menuItems = showAdminMenu ? adminMenuItems : staffMenuItems;

  const isActive = (route: string) => {
    if (route === "/dashboard") {
      return location === "/dashboard";
    }
    return location.startsWith(route);
  };

  return (
    <Sidebar collapsible="icon" data-testid="sidebar-nav">
      <SidebarHeader className="border-b border-sidebar-border px-3 py-4">
        <div className="flex items-center gap-2">
          {!isCollapsed && (
            <span className="font-semibold text-sm text-sidebar-foreground">
              Menu
            </span>
          )}
        </div>
      </SidebarHeader>

      <SidebarContent>
        <SidebarGroup>
          <SidebarGroupContent>
            <SidebarMenu>
              {menuItems.map((item) => {
                const active = isActive(item.route);
                return (
                  <SidebarMenuItem key={item.route}>
                    <SidebarMenuButton
                      asChild
                      isActive={active}
                      tooltip={isCollapsed ? item.label : undefined}
                      data-testid={`nav-${item.label.toLowerCase().replace(/\s+/g, "-")}`}
                    >
                      <Link href={item.route}>
                        <item.icon className="h-5 w-5" />
                        <span>{item.label}</span>
                        {item.badge !== undefined && item.badge > 0 && (
                          <Badge variant="destructive" className="ml-auto">
                            {item.badge}
                          </Badge>
                        )}
                      </Link>
                    </SidebarMenuButton>
                  </SidebarMenuItem>
                );
              })}
            </SidebarMenu>
          </SidebarGroupContent>
        </SidebarGroup>
      </SidebarContent>

      <SidebarFooter className="border-t border-sidebar-border p-3">
        <div className="flex items-center justify-between gap-2">
          {!isCollapsed && (
            <span className="text-xs text-sidebar-foreground/60">v1.0.0</span>
          )}
          <Button
            variant="ghost"
            size="icon"
            onClick={toggleSidebar}
            className="ml-auto"
            data-testid="button-toggle-sidebar"
          >
            {isCollapsed ? (
              <ChevronRight className="h-4 w-4" />
            ) : (
              <ChevronLeft className="h-4 w-4" />
            )}
          </Button>
        </div>
      </SidebarFooter>
    </Sidebar>
  );
}
