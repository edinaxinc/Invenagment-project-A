import { useLocation, Link } from "wouter";
import { cn } from "@/lib/utils";

interface Tab {
  label: string;
  path: string;
  adminOnly?: boolean;
}

interface TabNavigationProps {
  tabs: Tab[];
  basePath: string;
  isAdmin?: boolean;
}

export function TabNavigation({ tabs, basePath, isAdmin = false }: TabNavigationProps) {
  const [location] = useLocation();

  const visibleTabs = tabs.filter((tab) => !tab.adminOnly || isAdmin);

  if (visibleTabs.length <= 1) {
    return null;
  }

  const isActive = (tabPath: string) => {
    const fullPath = tabPath === "" ? basePath : `${basePath}/${tabPath}`;
    if (tabPath === "") {
      return location === basePath || location === `${basePath}/`;
    }
    return location.startsWith(fullPath);
  };

  return (
    <div className="border-b" data-testid="tab-navigation">
      <nav className="flex gap-4 px-6" aria-label="Tabs">
        {visibleTabs.map((tab) => {
          const fullPath = tab.path === "" ? basePath : `${basePath}/${tab.path}`;
          const active = isActive(tab.path);

          return (
            <Link
              key={tab.path}
              href={fullPath}
              onClick={() => console.log("Tab clicked, navigating to:", fullPath)}
              className={cn(
                "py-3 px-1 text-sm font-medium border-b-2 -mb-px transition-colors",
                active
                  ? "border-primary text-primary"
                  : "border-transparent text-muted-foreground hover:text-foreground hover:border-muted"
              )}
              data-testid={`tab-${tab.label.toLowerCase().replace(/\s+/g, "-")}`}
            >
              {tab.label}
            </Link>
          );
        })}
      </nav>
    </div>
  );
}
