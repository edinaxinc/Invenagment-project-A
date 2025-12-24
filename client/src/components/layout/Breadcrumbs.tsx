import { useLocation, Link } from "wouter";
import { ChevronRight, Home } from "lucide-react";

interface BreadcrumbItem {
  label: string;
  path: string;
}

const routeLabels: Record<string, string> = {
  dashboard: "Dashboard",
  products: "Products",
  categories: "Categories",
  variants: "Variants",
  vendors: "Vendors",
  bundles: "Bundles",
  requests: "Product Requests",
  inventory: "Inventory",
  storage: "Storage Rooms",
  withdrawals: "Withdrawals",
  setups: "Setups",
  orders: "Orders",
  admin: "Admin Orders",
  properties: "Properties & Units",
  reports: "Reports",
  alerts: "Alerts",
  users: "Users",
  unassigned: "Unassigned",
  settings: "Settings",
  "permission-groups": "Permission Groups",
};

export function Breadcrumbs() {
  const [location] = useLocation();

  const getBreadcrumbs = (): BreadcrumbItem[] => {
    const segments = location.split("/").filter(Boolean);
    const breadcrumbs: BreadcrumbItem[] = [];

    let currentPath = "";
    segments.forEach((segment) => {
      currentPath += `/${segment}`;
      const label = routeLabels[segment] || segment.charAt(0).toUpperCase() + segment.slice(1);
      breadcrumbs.push({ label, path: currentPath });
    });

    return breadcrumbs;
  };

  const breadcrumbs = getBreadcrumbs();

  if (breadcrumbs.length === 0) {
    return null;
  }

  return (
    <nav
      className="flex items-center gap-1 text-sm text-muted-foreground px-6 py-3 border-b bg-background"
      aria-label="Breadcrumb"
      data-testid="nav-breadcrumbs"
    >
      <Link
        href="/dashboard"
        className="flex items-center gap-1 hover:text-foreground transition-colors"
        data-testid="link-breadcrumb-home"
      >
        <Home className="h-4 w-4" />
      </Link>

      {breadcrumbs.map((item, index) => {
        const isLast = index === breadcrumbs.length - 1;
        return (
          <span key={item.path} className="flex items-center gap-1">
            <ChevronRight className="h-4 w-4" />
            {isLast ? (
              <span className="font-medium text-foreground" data-testid={`text-breadcrumb-${index}`}>
                {item.label}
              </span>
            ) : (
              <Link
                href={item.path}
                className="hover:text-foreground transition-colors"
                data-testid={`link-breadcrumb-${index}`}
              >
                {item.label}
              </Link>
            )}
          </span>
        );
      })}
    </nav>
  );
}
