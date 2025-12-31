import { useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { useAuth } from "@/hooks/use-auth";
import { useTheme } from "@/contexts/ThemeContext";
import { useAdminView } from "@/contexts/AdminViewContext";
import { useCart } from "@/contexts/CartContext";
import { useToast } from "@/hooks/use-toast";
import { useSidebar } from "@/components/ui/sidebar";
import {
  Menu,
  Search,
  ShoppingCart,
  Bell,
  Sun,
  Moon,
  ChevronDown,
  LogOut,
  User,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { Badge } from "@/components/ui/badge";
import { Switch } from "@/components/ui/switch";
import { Label } from "@/components/ui/label";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Sheet, SheetContent, SheetHeader, SheetTitle } from "@/components/ui/sheet";

interface SystemSettings {
  id: number;
  companyName: string;
  companyLogo: string | null;
  themeColor: string;
  invitationCode: string;
}

export function Header() {
  const { user } = useAuth();
  const { theme, toggleTheme } = useTheme();
  const { isAdminView, toggleAdminView, selectedProperty, setSelectedProperty } = useAdminView();
  const { items, getItemCount, getTotal, removeFromCart, updateQuantity, clearCart } = useCart();
  const { toggleSidebar, isMobile } = useSidebar();
  const { toast } = useToast();
  
  const [searchOpen, setSearchOpen] = useState(false);
  const [cartOpen, setCartOpen] = useState(false);
  const [alertsOpen, setAlertsOpen] = useState(false);
  
  const cartCount = getItemCount();

  const { data: settings } = useQuery<SystemSettings>({
    queryKey: ["/api/settings"],
    enabled: user?.role === "admin",
  });

  const isAdmin = user?.role === "admin";
  const userInitials = user
    ? `${user.firstName?.[0] || ""}${user.lastName?.[0] || ""}`.toUpperCase() || "U"
    : "U";

  const handleProfileClick = () => {
    toast({
      title: "Coming Soon",
      description: "Profile settings will be available in a future update.",
    });
  };

  const handleLogout = () => {
    window.location.href = "/api/logout";
  };

  return (
    <>
      <header className="h-16 border-b bg-background flex items-center justify-between gap-4 px-4 sticky top-0 z-50">
        <div className="flex items-center gap-3">
          <Button
            variant="ghost"
            size="icon"
            onClick={toggleSidebar}
            data-testid="button-sidebar-toggle"
          >
            <Menu className="h-5 w-5" />
          </Button>

          <div className="flex items-center gap-2">
            {settings?.companyLogo ? (
              <img
                src={settings.companyLogo}
                alt={settings.companyName || "Company Logo"}
                className="h-8 w-auto"
                data-testid="img-company-logo"
              />
            ) : (
              <span className="font-semibold text-lg" data-testid="text-company-name">
                {settings?.companyName || "Inventory Management"}
              </span>
            )}
          </div>
        </div>

        {!isMobile && (
          <div className="flex-1 max-w-md mx-4">
            <div className="relative">
              <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
              <Input
                placeholder="Search products, orders, inventory..."
                className="pl-10"
                onClick={() => setSearchOpen(true)}
                readOnly
                data-testid="input-search"
              />
            </div>
          </div>
        )}

        <div className="flex items-center gap-2">
          {isMobile && (
            <Button
              variant="ghost"
              size="icon"
              onClick={() => setSearchOpen(true)}
              data-testid="button-search-mobile"
            >
              <Search className="h-5 w-5" />
            </Button>
          )}

          <Button
            variant="ghost"
            size="icon"
            onClick={() => setCartOpen(true)}
            className="relative"
            data-testid="button-cart"
          >
            <ShoppingCart className="h-5 w-5" />
            {cartCount > 0 && (
              <Badge
                variant="destructive"
                className="absolute -top-1 -right-1 h-5 w-5 flex items-center justify-center p-0 text-xs"
              >
                {cartCount > 99 ? "99+" : cartCount}
              </Badge>
            )}
          </Button>

          {isAdmin && (
            <Button
              variant="ghost"
              size="icon"
              onClick={() => setAlertsOpen(true)}
              className="relative"
              data-testid="button-alerts"
            >
              <Bell className="h-5 w-5" />
              <Badge
                variant="destructive"
                className="absolute -top-1 -right-1 h-5 w-5 flex items-center justify-center p-0 text-xs"
              >
                0
              </Badge>
            </Button>
          )}

          {isAdmin && !isMobile && (
            <div className="flex items-center gap-2 px-3 py-1 border rounded-md bg-muted/50">
              <Label
                htmlFor="admin-toggle"
                className={`text-xs ${isAdminView ? "font-semibold" : "text-muted-foreground"}`}
              >
                Admin
              </Label>
              <Switch
                id="admin-toggle"
                checked={!isAdminView}
                onCheckedChange={() => toggleAdminView()}
                data-testid="switch-admin-toggle"
              />
              <Label
                htmlFor="admin-toggle"
                className={`text-xs ${!isAdminView ? "font-semibold" : "text-muted-foreground"}`}
              >
                Staff
              </Label>
            </div>
          )}

          {isAdmin && !isAdminView && !isMobile && (
            <Select
              value={selectedProperty?.id?.toString() || ""}
              onValueChange={(value) => {
                setSelectedProperty({ id: parseInt(value), name: `Property ${value}` });
              }}
            >
              <SelectTrigger className="w-48" data-testid="select-property">
                <SelectValue placeholder="Select Property" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="1">Downtown Apartments</SelectItem>
                <SelectItem value="2">Riverside Complex</SelectItem>
                <SelectItem value="3">Sunset Towers</SelectItem>
              </SelectContent>
            </Select>
          )}

          <Button
            variant="ghost"
            size="icon"
            onClick={toggleTheme}
            data-testid="button-theme-toggle"
          >
            {theme === "dark" ? (
              <Sun className="h-5 w-5" />
            ) : (
              <Moon className="h-5 w-5" />
            )}
          </Button>

          <DropdownMenu>
            <DropdownMenuTrigger asChild>
              <Button
                variant="ghost"
                className="flex items-center gap-2 px-2"
                data-testid="button-profile-menu"
              >
                <Avatar className="h-8 w-8">
                  <AvatarImage src={user?.profileImageUrl || undefined} />
                  <AvatarFallback>{userInitials}</AvatarFallback>
                </Avatar>
                <ChevronDown className="h-4 w-4" />
              </Button>
            </DropdownMenuTrigger>
            <DropdownMenuContent align="end" className="w-56">
              <DropdownMenuLabel>
                <div className="flex flex-col">
                  <span className="font-semibold">
                    {user?.firstName} {user?.lastName}
                  </span>
                  <span className="text-xs text-muted-foreground font-normal">
                    {user?.email}
                  </span>
                </div>
              </DropdownMenuLabel>
              <DropdownMenuSeparator />
              <DropdownMenuItem
                onClick={handleProfileClick}
                data-testid="menu-item-profile"
              >
                <User className="h-4 w-4 mr-2" />
                My Profile
              </DropdownMenuItem>
              <DropdownMenuSeparator />
              <DropdownMenuItem
                onClick={handleLogout}
                className="text-destructive"
                data-testid="menu-item-logout"
              >
                <LogOut className="h-4 w-4 mr-2" />
                Logout
              </DropdownMenuItem>
            </DropdownMenuContent>
          </DropdownMenu>
        </div>
      </header>

      <Dialog open={searchOpen} onOpenChange={setSearchOpen}>
        <DialogContent className="sm:max-w-xl">
          <DialogHeader>
            <DialogTitle>Search</DialogTitle>
            <DialogDescription>
              Search products, orders, and inventory
            </DialogDescription>
          </DialogHeader>
          <div className="relative">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
            <Input
              placeholder="Type to search..."
              className="pl-10"
              autoFocus
              data-testid="input-search-modal"
            />
          </div>
          <div className="py-8 text-center text-muted-foreground">
            Search functionality coming soon
          </div>
        </DialogContent>
      </Dialog>

      <Sheet open={cartOpen} onOpenChange={setCartOpen}>
        <SheetContent>
          <SheetHeader>
            <SheetTitle className="flex items-center gap-2">
              <ShoppingCart className="h-5 w-5" />
              Cart ({cartCount})
            </SheetTitle>
          </SheetHeader>
          {items.length === 0 ? (
            <div className="py-12 text-center text-muted-foreground">
              Your cart is empty
            </div>
          ) : (
            <div className="flex flex-col h-[calc(100vh-8rem)]">
              <div className="flex-1 overflow-y-auto py-4 space-y-4">
                {items.map((item) => {
                  const basePrice = parseFloat(item.product.basePrice);
                  const adjustment = item.variant ? parseFloat(item.variant.priceAdjustment || "0") : 0;
                  const itemPrice = basePrice + adjustment;
                  const itemTotal = itemPrice * item.quantity;
                  
                  return (
                    <div
                      key={`${item.product.id}-${item.variant?.id ?? "base"}`}
                      className="flex items-start gap-3 p-3 border rounded-md"
                      data-testid={`cart-item-${item.product.id}`}
                    >
                      <div className="flex-1 min-w-0">
                        <p className="font-medium text-sm truncate">{item.product.name}</p>
                        {item.variant && (
                          <p className="text-xs text-muted-foreground">{item.variant.sku}</p>
                        )}
                        <p className="text-sm font-medium mt-1">${itemPrice.toFixed(2)}</p>
                      </div>
                      <div className="flex items-center gap-1">
                        <Button
                          variant="outline"
                          size="sm"
                          onClick={() => updateQuantity(item.product.id, item.variant?.id, item.quantity - 1)}
                          data-testid={`button-decrease-${item.product.id}`}
                        >
                          -
                        </Button>
                        <span className="w-8 text-center text-sm">{item.quantity}</span>
                        <Button
                          variant="outline"
                          size="sm"
                          onClick={() => updateQuantity(item.product.id, item.variant?.id, item.quantity + 1)}
                          data-testid={`button-increase-${item.product.id}`}
                        >
                          +
                        </Button>
                      </div>
                      <div className="text-right">
                        <p className="font-medium text-sm">${itemTotal.toFixed(2)}</p>
                        <Button
                          variant="ghost"
                          size="sm"
                          className="text-xs text-destructive h-6 px-2"
                          onClick={() => removeFromCart(item.product.id, item.variant?.id)}
                          data-testid={`button-remove-${item.product.id}`}
                        >
                          Remove
                        </Button>
                      </div>
                    </div>
                  );
                })}
              </div>
              <div className="border-t pt-4 space-y-3">
                <div className="flex items-center justify-between">
                  <span className="font-medium">Total</span>
                  <span className="font-bold text-lg">${getTotal().toFixed(2)}</span>
                </div>
                <Button className="w-full" data-testid="button-checkout">
                  Proceed to Order
                </Button>
                <Button
                  variant="outline"
                  className="w-full"
                  onClick={clearCart}
                  data-testid="button-clear-cart"
                >
                  Clear Cart
                </Button>
              </div>
            </div>
          )}
        </SheetContent>
      </Sheet>

      <Sheet open={alertsOpen} onOpenChange={setAlertsOpen}>
        <SheetContent>
          <SheetHeader>
            <SheetTitle className="flex items-center gap-2">
              <Bell className="h-5 w-5" />
              Alerts
            </SheetTitle>
          </SheetHeader>
          <div className="py-12 text-center text-muted-foreground">
            No new alerts
          </div>
        </SheetContent>
      </Sheet>
    </>
  );
}
