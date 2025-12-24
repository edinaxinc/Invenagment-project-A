import { Switch, Route, useLocation, Redirect } from "wouter";
import { queryClient } from "./lib/queryClient";
import { QueryClientProvider } from "@tanstack/react-query";
import { Toaster } from "@/components/ui/toaster";
import { TooltipProvider } from "@/components/ui/tooltip";
import { ThemeProvider } from "@/contexts/ThemeContext";
import { AdminViewProvider, useAdminView } from "@/contexts/AdminViewContext";
import { useAuth } from "@/hooks/use-auth";
import { useToast } from "@/hooks/use-toast";
import { SidebarProvider, SidebarInset } from "@/components/ui/sidebar";
import { AppSidebar, Header, Breadcrumbs } from "@/components/layout";
import { Skeleton } from "@/components/ui/skeleton";
import { useEffect } from "react";

import NotFound from "@/pages/not-found";
import LandingPage from "@/pages/landing";
import DashboardPage from "@/pages/dashboard";
import ProductsPage from "@/pages/products";
import InventoryPage from "@/pages/inventory";
import OrdersPage from "@/pages/orders";
import PropertiesPage from "@/pages/properties";
import ReportsPage from "@/pages/reports";
import AlertsPage from "@/pages/alerts";
import UsersPage from "@/pages/users";
import SettingsPage from "@/pages/settings";
import PermissionGroupsPage from "@/pages/permission-groups";

function LoadingState() {
  return (
    <div className="min-h-screen bg-background flex items-center justify-center">
      <div className="space-y-4 w-full max-w-md p-8">
        <Skeleton className="h-12 w-full" />
        <Skeleton className="h-8 w-3/4" />
        <Skeleton className="h-8 w-1/2" />
      </div>
    </div>
  );
}

function ProtectedRoute({ children }: { children: React.ReactNode }) {
  const { isAuthenticated, isLoading, isDeactivated, deactivatedMessage } = useAuth();
  const [location, setLocation] = useLocation();

  useEffect(() => {
    if (!isLoading && !isAuthenticated && !isDeactivated && location !== "/") {
      setLocation("/");
    }
  }, [isLoading, isAuthenticated, isDeactivated, location, setLocation]);

  if (isLoading) {
    return <LoadingState />;
  }

  if (isDeactivated) {
    return (
      <div className="min-h-screen bg-background flex items-center justify-center">
        <div className="max-w-md p-8 text-center space-y-4">
          <h1 className="text-2xl font-bold text-destructive">Account Deactivated</h1>
          <p className="text-muted-foreground">
            {deactivatedMessage || "Your account has been deactivated. Please contact an administrator."}
          </p>
          <a href="/api/logout" className="text-primary hover:underline">
            Return to Home
          </a>
        </div>
      </div>
    );
  }

  if (!isAuthenticated) {
    return null;
  }

  return <>{children}</>;
}

function AdminOnlyRoute({ children }: { children: React.ReactNode }) {
  const { user } = useAuth();
  const { isAdminView } = useAdminView();
  const { toast } = useToast();
  const [, setLocation] = useLocation();

  const isAdmin = user?.role === "admin" && isAdminView;

  useEffect(() => {
    if (!isAdmin) {
      toast({
        title: "Access Denied",
        description: "You don't have permission to access this page.",
        variant: "destructive",
      });
      setLocation("/dashboard");
    }
  }, [isAdmin]);

  if (!isAdmin) {
    return null;
  }

  return <>{children}</>;
}

function AppLayout({ children }: { children: React.ReactNode }) {
  const sidebarStyle = {
    "--sidebar-width": "16rem",
    "--sidebar-width-icon": "4.5rem",
  } as React.CSSProperties;

  return (
    <SidebarProvider style={sidebarStyle}>
      <div className="flex min-h-screen w-full">
        <AppSidebar />
        <SidebarInset className="flex flex-col flex-1">
          <Header />
          <Breadcrumbs />
          <main className="flex-1 overflow-auto">{children}</main>
        </SidebarInset>
      </div>
    </SidebarProvider>
  );
}

function AuthenticatedRouter() {
  const [location] = useLocation();
  console.log("AuthenticatedRouter location:", location);
  
  return (
    <AppLayout>
      <Switch>
        <Route path="/dashboard" component={DashboardPage} />
        <Route path="/products/:rest*" component={ProductsPage} />
        <Route path="/products" component={ProductsPage} />
        <Route path="/inventory/:rest*" component={InventoryPage} />
        <Route path="/inventory" component={InventoryPage} />
        <Route path="/orders/:rest*" component={OrdersPage} />
        <Route path="/orders" component={OrdersPage} />
        <Route path="/properties" component={PropertiesPage} />
        <Route path="/reports">
          <AdminOnlyRoute>
            <ReportsPage />
          </AdminOnlyRoute>
        </Route>
        <Route path="/alerts">
          <AdminOnlyRoute>
            <AlertsPage />
          </AdminOnlyRoute>
        </Route>
        <Route path="/users/:rest*">
          <AdminOnlyRoute>
            <UsersPage />
          </AdminOnlyRoute>
        </Route>
        <Route path="/users">
          <AdminOnlyRoute>
            <UsersPage />
          </AdminOnlyRoute>
        </Route>
        <Route path="/settings">
          <AdminOnlyRoute>
            <SettingsPage />
          </AdminOnlyRoute>
        </Route>
        <Route path="/permission-groups">
          <AdminOnlyRoute>
            <PermissionGroupsPage />
          </AdminOnlyRoute>
        </Route>
        <Route>
          <Redirect to="/dashboard" />
        </Route>
      </Switch>
    </AppLayout>
  );
}

function Router() {
  return (
    <Switch>
      <Route path="/:rest*">
        <ProtectedRoute>
          <AuthenticatedRouter />
        </ProtectedRoute>
      </Route>
      <Route path="/" component={LandingPage} />
      <Route component={NotFound} />
    </Switch>
  );
}

function App() {
  return (
    <QueryClientProvider client={queryClient}>
      <ThemeProvider>
        <AdminViewProvider>
          <TooltipProvider>
            <Toaster />
            <Router />
          </TooltipProvider>
        </AdminViewProvider>
      </ThemeProvider>
    </QueryClientProvider>
  );
}

export default App;
