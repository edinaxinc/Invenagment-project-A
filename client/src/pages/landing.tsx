import { Building2, Package, ShoppingCart, Warehouse } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { ThemeToggle } from "@/components/ThemeToggle";
import { useQuery } from "@tanstack/react-query";
import { Link } from "wouter";
import { useAuth } from "@/hooks/use-auth";

interface SystemStatus {
  systemInitialized: boolean;
  hasAdmin: boolean;
  themeColor: string;
}

export default function LandingPage() {
  const { data: status } = useQuery<SystemStatus>({
    queryKey: ["/api/system/status"],
  });
  const { isAuthenticated, isLoading: authLoading } = useAuth();

  const hasAdmin = status?.hasAdmin ?? false;

  return (
    <div className="min-h-screen bg-background">
      <header className="flex items-center justify-between gap-4 px-4 md:px-6 lg:px-8 py-4 border-b">
        <div className="flex items-center gap-3">
          <Building2 className="h-8 w-8 text-primary" />
          <h1 className="text-xl font-semibold">PropManage</h1>
        </div>
        <div className="flex items-center gap-2">
          <ThemeToggle />
          {!authLoading && isAuthenticated ? (
            <Button asChild data-testid="button-dashboard">
              <Link href="/dashboard">Go to Dashboard</Link>
            </Button>
          ) : (
            <Button asChild data-testid="button-login">
              <a href="/api/login">Sign In</a>
            </Button>
          )}
        </div>
      </header>

      <main className="max-w-7xl mx-auto px-4 md:px-6 lg:px-8 py-16">
        <div className="text-center mb-16">
          <h2 className="text-3xl md:text-4xl font-bold mb-4">
            Property Management Procurement System
          </h2>
          <p className="text-lg text-muted-foreground max-w-2xl mx-auto mb-8">
            Streamline product requests, vendor management, and inventory tracking 
            across all your properties. Built for property management companies 
            with pre-negotiated vendor pricing.
          </p>
          {!authLoading && isAuthenticated ? (
            <Button size="lg" asChild data-testid="button-dashboard-main">
              <Link href="/dashboard">Go to Dashboard</Link>
            </Button>
          ) : !hasAdmin ? (
            <Button size="lg" asChild data-testid="button-get-started">
              <a href="/api/login">Get Started</a>
            </Button>
          ) : (
            <Button size="lg" asChild data-testid="button-sign-in-main">
              <a href="/api/login">Sign In to Continue</a>
            </Button>
          )}
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
          <Card>
            <CardContent className="pt-6">
              <div className="flex flex-col items-center text-center">
                <div className="h-12 w-12 rounded-full bg-primary/10 flex items-center justify-center mb-4">
                  <Package className="h-6 w-6 text-primary" />
                </div>
                <h3 className="font-semibold mb-2">Product Catalog</h3>
                <p className="text-sm text-muted-foreground">
                  Manage products with variants, bundles, and property-specific items
                </p>
              </div>
            </CardContent>
          </Card>

          <Card>
            <CardContent className="pt-6">
              <div className="flex flex-col items-center text-center">
                <div className="h-12 w-12 rounded-full bg-primary/10 flex items-center justify-center mb-4">
                  <ShoppingCart className="h-6 w-6 text-primary" />
                </div>
                <h3 className="font-semibold mb-2">Order Management</h3>
                <p className="text-sm text-muted-foreground">
                  Request products, track approvals, and manage vendor POs
                </p>
              </div>
            </CardContent>
          </Card>

          <Card>
            <CardContent className="pt-6">
              <div className="flex flex-col items-center text-center">
                <div className="h-12 w-12 rounded-full bg-primary/10 flex items-center justify-center mb-4">
                  <Warehouse className="h-6 w-6 text-primary" />
                </div>
                <h3 className="font-semibold mb-2">Inventory Tracking</h3>
                <p className="text-sm text-muted-foreground">
                  Storage rooms, QR codes, and real-time stock management
                </p>
              </div>
            </CardContent>
          </Card>

          <Card>
            <CardContent className="pt-6">
              <div className="flex flex-col items-center text-center">
                <div className="h-12 w-12 rounded-full bg-primary/10 flex items-center justify-center mb-4">
                  <Building2 className="h-6 w-6 text-primary" />
                </div>
                <h3 className="font-semibold mb-2">Multi-Property</h3>
                <p className="text-sm text-muted-foreground">
                  Manage 20+ properties with role-based access control
                </p>
              </div>
            </CardContent>
          </Card>
        </div>
      </main>

      <footer className="border-t mt-16">
        <div className="max-w-7xl mx-auto px-4 md:px-6 lg:px-8 py-8 text-center text-sm text-muted-foreground">
          Property Management Procurement System
        </div>
      </footer>
    </div>
  );
}
