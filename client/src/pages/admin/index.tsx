import { useState } from "react";
import { Building2, LogOut, Settings, Users, Shield } from "lucide-react";
import { Button } from "@/components/ui/button";
import { ThemeToggle } from "@/components/ThemeToggle";
import { useAuth } from "@/hooks/use-auth";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import SettingsSection from "./SettingsSection";
import PermissionGroupsSection from "./PermissionGroupsSection";
import UsersSection from "./UsersSection";

export default function AdminDashboard() {
  const { user, logout, isLoggingOut } = useAuth();
  const [activeTab, setActiveTab] = useState("settings");

  const initials = user
    ? `${user.firstName?.[0] || ""}${user.lastName?.[0] || ""}`.toUpperCase() || "U"
    : "U";

  return (
    <div className="min-h-screen bg-background">
      <header className="flex items-center justify-between gap-4 px-4 md:px-6 lg:px-8 py-4 border-b sticky top-0 bg-background z-50">
        <div className="flex items-center gap-3">
          <Building2 className="h-8 w-8 text-primary" />
          <h1 className="text-xl font-semibold">PropManage</h1>
        </div>
        <div className="flex items-center gap-3">
          <ThemeToggle />
          <div className="flex items-center gap-2">
            <Avatar className="h-8 w-8">
              <AvatarImage src={user?.profileImageUrl || undefined} alt={user?.firstName || "User"} />
              <AvatarFallback>{initials}</AvatarFallback>
            </Avatar>
            <span className="text-sm font-medium hidden sm:inline">
              {user?.firstName} {user?.lastName}
            </span>
          </div>
          <Button
            variant="ghost"
            size="icon"
            onClick={() => logout()}
            disabled={isLoggingOut}
            data-testid="button-logout"
            aria-label="Logout"
          >
            <LogOut className="h-5 w-5" />
          </Button>
        </div>
      </header>

      <main className="max-w-7xl mx-auto px-4 md:px-6 lg:px-8 py-8">
        <Tabs value={activeTab} onValueChange={setActiveTab} className="space-y-6">
          <TabsList className="grid w-full grid-cols-3 max-w-md">
            <TabsTrigger value="settings" className="gap-2" data-testid="tab-settings">
              <Settings className="h-4 w-4" />
              <span className="hidden sm:inline">Settings</span>
            </TabsTrigger>
            <TabsTrigger value="permissions" className="gap-2" data-testid="tab-permissions">
              <Shield className="h-4 w-4" />
              <span className="hidden sm:inline">Permission Groups</span>
            </TabsTrigger>
            <TabsTrigger value="users" className="gap-2" data-testid="tab-users">
              <Users className="h-4 w-4" />
              <span className="hidden sm:inline">Users</span>
            </TabsTrigger>
          </TabsList>

          <TabsContent value="settings">
            <SettingsSection />
          </TabsContent>

          <TabsContent value="permissions">
            <PermissionGroupsSection />
          </TabsContent>

          <TabsContent value="users">
            <UsersSection />
          </TabsContent>
        </Tabs>
      </main>
    </div>
  );
}
