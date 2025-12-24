import { useState } from "react";
import { useQuery, useMutation } from "@tanstack/react-query";
import {
  Plus,
  Pencil,
  Trash2,
  Key,
  Copy,
  RefreshCw,
  Users,
  Building2,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Checkbox } from "@/components/ui/checkbox";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogFooter,
  DialogDescription,
} from "@/components/ui/dialog";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { DataTable, ConfirmDialog, FormInput, MultiSelect, type Column } from "@/components/common";
import { useToast } from "@/hooks/use-toast";
import { apiRequest, queryClient } from "@/lib/queryClient";
import { Skeleton } from "@/components/ui/skeleton";
import type { User, PermissionGroup, SystemSettings } from "@shared/models/auth";
import { format } from "date-fns";

interface PermissionGroupWithCount extends PermissionGroup {
  usersCount: number;
}

type ModalType = "add" | "edit" | "resetPassword" | "assignProperties" | null;

export default function UsersSection() {
  const { toast } = useToast();
  const [activeTab, setActiveTab] = useState("unassigned");
  const [modalType, setModalType] = useState<ModalType>(null);
  const [selectedUser, setSelectedUser] = useState<User | null>(null);
  const [deleteUser, setDeleteUser] = useState<User | null>(null);
  const [regenerateConfirm, setRegenerateConfirm] = useState(false);

  const [addForm, setAddForm] = useState({
    firstName: "",
    lastName: "",
    email: "",
    password: "",
    confirmPassword: "",
    isOneTimePassword: false,
  });

  const [editForm, setEditForm] = useState({
    firstName: "",
    lastName: "",
    email: "",
    role: "staff" as "admin" | "staff",
    permissionGroupId: null as number | null,
    propertyIds: [] as number[],
  });

  const [passwordForm, setPasswordForm] = useState({
    password: "",
    confirmPassword: "",
    isOneTimePassword: false,
  });

  const [assignPropertyIds, setAssignPropertyIds] = useState<string[]>([]);

  const { data: settings } = useQuery<SystemSettings>({
    queryKey: ["/api/settings"],
  });

  const { data: assignedUsers = [], isLoading: loadingAssigned } = useQuery<User[]>({
    queryKey: ["/api/users/assigned"],
  });

  const { data: unassignedUsers = [], isLoading: loadingUnassigned } = useQuery<User[]>({
    queryKey: ["/api/users/unassigned"],
  });

  const { data: permissionGroups = [] } = useQuery<PermissionGroupWithCount[]>({
    queryKey: ["/api/permission-groups"],
  });

  const copyCode = () => {
    if (settings?.invitationCode) {
      navigator.clipboard.writeText(settings.invitationCode);
      toast({ title: "Code copied!" });
    }
  };

  const regenerateMutation = useMutation({
    mutationFn: async () => {
      const res = await apiRequest("POST", "/api/settings/regenerate-code");
      return res.json();
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/settings"] });
      toast({ title: "Invitation code regenerated" });
      setRegenerateConfirm(false);
    },
    onError: (error: Error) => {
      toast({ title: "Error", description: error.message, variant: "destructive" });
    },
  });

  const createMutation = useMutation({
    mutationFn: async (data: typeof addForm) => {
      const res = await apiRequest("POST", "/api/users", {
        firstName: data.firstName,
        lastName: data.lastName,
        email: data.email,
        password: data.password,
        isOneTimePassword: data.isOneTimePassword,
      });
      return res.json();
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/users/assigned"] });
      queryClient.invalidateQueries({ queryKey: ["/api/users/unassigned"] });
      toast({ title: "User created successfully" });
      closeModal();
    },
    onError: (error: Error) => {
      toast({ title: "Error", description: error.message, variant: "destructive" });
    },
  });

  const updateMutation = useMutation({
    mutationFn: async ({ id, data }: { id: string; data: typeof editForm }) => {
      const res = await apiRequest("PATCH", `/api/users/${id}`, data);
      return res.json();
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/users/assigned"] });
      queryClient.invalidateQueries({ queryKey: ["/api/users/unassigned"] });
      toast({ title: "User updated successfully" });
      closeModal();
    },
    onError: (error: Error) => {
      toast({ title: "Error", description: error.message, variant: "destructive" });
    },
  });

  const deleteMutation = useMutation({
    mutationFn: async (id: string) => {
      await apiRequest("DELETE", `/api/users/${id}`);
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/users/assigned"] });
      queryClient.invalidateQueries({ queryKey: ["/api/users/unassigned"] });
      toast({ title: "User deleted" });
      setDeleteUser(null);
    },
    onError: (error: Error) => {
      toast({ title: "Error", description: error.message, variant: "destructive" });
    },
  });

  const resetPasswordMutation = useMutation({
    mutationFn: async ({ id, data }: { id: string; data: { password: string; isOneTimePassword: boolean } }) => {
      await apiRequest("POST", `/api/users/${id}/reset-password`, data);
    },
    onSuccess: () => {
      toast({ title: "Password reset successfully" });
      closeModal();
    },
    onError: (error: Error) => {
      toast({ title: "Error", description: error.message, variant: "destructive" });
    },
  });

  const assignPropertiesMutation = useMutation({
    mutationFn: async ({ id, propertyIds }: { id: string; propertyIds: number[] }) => {
      const res = await apiRequest("POST", `/api/users/${id}/assign-properties`, { propertyIds });
      return res.json();
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/users/assigned"] });
      queryClient.invalidateQueries({ queryKey: ["/api/users/unassigned"] });
      toast({ title: "Properties assigned successfully" });
      closeModal();
    },
    onError: (error: Error) => {
      toast({ title: "Error", description: error.message, variant: "destructive" });
    },
  });

  const openModal = (type: ModalType, user?: User) => {
    setModalType(type);
    setSelectedUser(user || null);

    if (type === "edit" && user) {
      setEditForm({
        firstName: user.firstName || "",
        lastName: user.lastName || "",
        email: user.email || "",
        role: user.role as "admin" | "staff",
        permissionGroupId: user.permissionGroupId,
        propertyIds: user.propertyIds || [],
      });
    } else if (type === "add") {
      setAddForm({
        firstName: "",
        lastName: "",
        email: "",
        password: "",
        confirmPassword: "",
        isOneTimePassword: false,
      });
    } else if (type === "resetPassword") {
      setPasswordForm({
        password: "",
        confirmPassword: "",
        isOneTimePassword: false,
      });
    } else if (type === "assignProperties") {
      setAssignPropertyIds([]);
    }
  };

  const closeModal = () => {
    setModalType(null);
    setSelectedUser(null);
  };

  const handleAddUser = (e: React.FormEvent) => {
    e.preventDefault();
    if (addForm.password !== addForm.confirmPassword) {
      toast({ title: "Passwords do not match", variant: "destructive" });
      return;
    }
    if (addForm.password.length < 8) {
      toast({ title: "Password must be at least 8 characters", variant: "destructive" });
      return;
    }
    createMutation.mutate(addForm);
  };

  const handleEditUser = (e: React.FormEvent) => {
    e.preventDefault();
    if (selectedUser) {
      updateMutation.mutate({ id: selectedUser.id, data: editForm });
    }
  };

  const handleResetPassword = (e: React.FormEvent) => {
    e.preventDefault();
    if (passwordForm.password !== passwordForm.confirmPassword) {
      toast({ title: "Passwords do not match", variant: "destructive" });
      return;
    }
    if (passwordForm.password.length < 8) {
      toast({ title: "Password must be at least 8 characters", variant: "destructive" });
      return;
    }
    if (selectedUser) {
      resetPasswordMutation.mutate({
        id: selectedUser.id,
        data: {
          password: passwordForm.password,
          isOneTimePassword: passwordForm.isOneTimePassword,
        },
      });
    }
  };

  const handleAssignProperties = (e: React.FormEvent) => {
    e.preventDefault();
    if (selectedUser) {
      assignPropertiesMutation.mutate({
        id: selectedUser.id,
        propertyIds: assignPropertyIds.map(Number),
      });
    }
  };

  const getPermissionGroupName = (id: number | null) => {
    if (!id) return "None";
    const group = permissionGroups.find((g) => g.id === id);
    return group?.name || "None";
  };

  const assignedColumns: Column<User>[] = [
    {
      key: "name",
      header: "Name",
      sortable: true,
      render: (user) => `${user.firstName || ""} ${user.lastName || ""}`.trim() || "—",
    },
    { key: "email", header: "Email", sortable: true },
    {
      key: "propertyIds",
      header: "Properties",
      render: (user) =>
        user.propertyIds?.length ? (
          <Badge variant="secondary">{user.propertyIds.length} properties</Badge>
        ) : (
          "—"
        ),
    },
    {
      key: "permissionGroupId",
      header: "Permission Group",
      render: (user) => getPermissionGroupName(user.permissionGroupId),
    },
    {
      key: "actions",
      header: "Actions",
      render: (user) => (
        <DropdownMenu>
          <DropdownMenuTrigger asChild>
            <Button variant="ghost" size="sm" data-testid={`button-actions-${user.id}`}>
              Actions
            </Button>
          </DropdownMenuTrigger>
          <DropdownMenuContent align="end">
            <DropdownMenuItem onClick={() => openModal("edit", user)}>
              <Pencil className="h-4 w-4 mr-2" />
              Edit
            </DropdownMenuItem>
            <DropdownMenuItem onClick={() => openModal("resetPassword", user)}>
              <Key className="h-4 w-4 mr-2" />
              Reset Password
            </DropdownMenuItem>
            <DropdownMenuItem
              onClick={() => setDeleteUser(user)}
              className="text-destructive"
            >
              <Trash2 className="h-4 w-4 mr-2" />
              Delete
            </DropdownMenuItem>
          </DropdownMenuContent>
        </DropdownMenu>
      ),
    },
  ];

  const unassignedColumns: Column<User>[] = [
    {
      key: "name",
      header: "Name",
      sortable: true,
      render: (user) => `${user.firstName || ""} ${user.lastName || ""}`.trim() || "—",
    },
    { key: "email", header: "Email", sortable: true },
    {
      key: "permissionGroupId",
      header: "Permission Group",
      render: (user) => getPermissionGroupName(user.permissionGroupId),
    },
    {
      key: "createdAt",
      header: "Created",
      sortable: true,
      render: (user) =>
        user.createdAt ? format(new Date(user.createdAt), "MMM d, yyyy") : "—",
    },
    {
      key: "actions",
      header: "Actions",
      render: (user) => (
        <div className="flex items-center gap-2">
          <Button
            variant="outline"
            size="sm"
            onClick={() => openModal("assignProperties", user)}
            data-testid={`button-assign-${user.id}`}
          >
            <Building2 className="h-4 w-4 mr-2" />
            Assign
          </Button>
          <DropdownMenu>
            <DropdownMenuTrigger asChild>
              <Button variant="ghost" size="sm" data-testid={`button-more-${user.id}`}>
                More
              </Button>
            </DropdownMenuTrigger>
            <DropdownMenuContent align="end">
              <DropdownMenuItem onClick={() => openModal("edit", user)}>
                <Pencil className="h-4 w-4 mr-2" />
                Edit
              </DropdownMenuItem>
              <DropdownMenuItem
                onClick={() => setDeleteUser(user)}
                className="text-destructive"
              >
                <Trash2 className="h-4 w-4 mr-2" />
                Delete
              </DropdownMenuItem>
            </DropdownMenuContent>
          </DropdownMenu>
        </div>
      ),
    },
  ];

  const isLoading = loadingAssigned || loadingUnassigned;

  if (isLoading) {
    return (
      <Card>
        <CardHeader>
          <Skeleton className="h-6 w-32" />
          <Skeleton className="h-4 w-64" />
        </CardHeader>
        <CardContent>
          <Skeleton className="h-64 w-full" />
        </CardContent>
      </Card>
    );
  }

  return (
    <>
      <Card>
        <CardHeader className="flex flex-col gap-4 sm:flex-row sm:items-start sm:justify-between">
          <div className="space-y-1">
            <CardTitle>Users</CardTitle>
            <CardDescription>
              Manage user accounts and property assignments
            </CardDescription>
          </div>
          <div className="flex flex-col sm:flex-row items-start sm:items-center gap-3">
            <div className="flex items-center gap-2 rounded-md border px-3 py-2 bg-muted/50">
              <span className="text-sm text-muted-foreground">Invitation Code:</span>
              <code className="font-mono font-semibold" data-testid="text-invitation-code">
                {settings?.invitationCode || "—"}
              </code>
              <Button
                variant="ghost"
                size="icon"
                onClick={copyCode}
                data-testid="button-copy-code"
              >
                <Copy className="h-4 w-4" />
              </Button>
              <Button
                variant="ghost"
                size="icon"
                onClick={() => setRegenerateConfirm(true)}
                data-testid="button-regenerate-code"
              >
                <RefreshCw className="h-4 w-4" />
              </Button>
            </div>
            <Button onClick={() => openModal("add")} data-testid="button-add-user">
              <Plus className="h-4 w-4 mr-2" />
              Add User
            </Button>
          </div>
        </CardHeader>
        <CardContent>
          <Tabs value={activeTab} onValueChange={setActiveTab}>
            <TabsList className="mb-4">
              <TabsTrigger value="assigned" data-testid="tab-assigned-users">
                Assigned ({assignedUsers.length})
              </TabsTrigger>
              <TabsTrigger value="unassigned" data-testid="tab-unassigned-users">
                Unassigned ({unassignedUsers.length})
              </TabsTrigger>
            </TabsList>

            <TabsContent value="assigned">
              {assignedUsers.length === 0 ? (
                <div className="flex flex-col items-center justify-center py-12 text-center">
                  <div className="h-12 w-12 rounded-full bg-muted flex items-center justify-center mb-4">
                    <Users className="h-6 w-6 text-muted-foreground" />
                  </div>
                  <p className="text-muted-foreground" data-testid="text-no-assigned">
                    No users with assigned properties
                  </p>
                </div>
              ) : (
                <DataTable
                  data={assignedUsers}
                  columns={assignedColumns}
                  keyField="id"
                  searchable
                  searchPlaceholder="Search users..."
                />
              )}
            </TabsContent>

            <TabsContent value="unassigned">
              {unassignedUsers.length === 0 ? (
                <div className="flex flex-col items-center justify-center py-12 text-center">
                  <div className="h-12 w-12 rounded-full bg-muted flex items-center justify-center mb-4">
                    <Users className="h-6 w-6 text-muted-foreground" />
                  </div>
                  <p className="text-muted-foreground" data-testid="text-no-unassigned">
                    All users have been assigned to properties
                  </p>
                </div>
              ) : (
                <DataTable
                  data={unassignedUsers}
                  columns={unassignedColumns}
                  keyField="id"
                  searchable
                  searchPlaceholder="Search users..."
                />
              )}
            </TabsContent>
          </Tabs>
        </CardContent>
      </Card>

      {/* Add User Modal */}
      <Dialog open={modalType === "add"} onOpenChange={() => closeModal()}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Add User</DialogTitle>
          </DialogHeader>
          <form onSubmit={handleAddUser} className="space-y-4">
            <div className="grid grid-cols-2 gap-4">
              <FormInput
                id="firstName"
                label="First Name"
                value={addForm.firstName}
                onChange={(e) => setAddForm({ ...addForm, firstName: e.target.value })}
                required
              />
              <FormInput
                id="lastName"
                label="Last Name"
                value={addForm.lastName}
                onChange={(e) => setAddForm({ ...addForm, lastName: e.target.value })}
                required
              />
            </div>
            <FormInput
              id="email"
              label="Email"
              type="email"
              value={addForm.email}
              onChange={(e) => setAddForm({ ...addForm, email: e.target.value })}
              required
            />
            <FormInput
              id="password"
              label="Password"
              type="password"
              value={addForm.password}
              onChange={(e) => setAddForm({ ...addForm, password: e.target.value })}
              required
              showPasswordToggle
              helperText="Minimum 8 characters"
            />
            <FormInput
              id="confirmPassword"
              label="Confirm Password"
              type="password"
              value={addForm.confirmPassword}
              onChange={(e) => setAddForm({ ...addForm, confirmPassword: e.target.value })}
              required
              showPasswordToggle
            />
            <div className="flex items-center space-x-2">
              <Checkbox
                id="isOneTimePassword"
                checked={addForm.isOneTimePassword}
                onCheckedChange={(checked) =>
                  setAddForm({ ...addForm, isOneTimePassword: !!checked })
                }
                data-testid="checkbox-one-time-password"
              />
              <Label htmlFor="isOneTimePassword" className="text-sm font-normal">
                Require user to change password on first login
              </Label>
            </div>
            <DialogFooter>
              <Button type="button" variant="outline" onClick={closeModal}>
                Cancel
              </Button>
              <Button type="submit" disabled={createMutation.isPending} data-testid="button-save-user">
                {createMutation.isPending ? "Creating..." : "Save"}
              </Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>

      {/* Edit User Modal */}
      <Dialog open={modalType === "edit"} onOpenChange={() => closeModal()}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Edit User</DialogTitle>
          </DialogHeader>
          <form onSubmit={handleEditUser} className="space-y-4">
            <div className="grid grid-cols-2 gap-4">
              <FormInput
                id="editFirstName"
                label="First Name"
                value={editForm.firstName}
                onChange={(e) => setEditForm({ ...editForm, firstName: e.target.value })}
                required
              />
              <FormInput
                id="editLastName"
                label="Last Name"
                value={editForm.lastName}
                onChange={(e) => setEditForm({ ...editForm, lastName: e.target.value })}
                required
              />
            </div>
            <FormInput
              id="editEmail"
              label="Email"
              type="email"
              value={editForm.email}
              onChange={(e) => setEditForm({ ...editForm, email: e.target.value })}
              required
            />
            <div className="space-y-2">
              <Label>Role</Label>
              <Select
                value={editForm.role}
                onValueChange={(value) => setEditForm({ ...editForm, role: value as "admin" | "staff" })}
              >
                <SelectTrigger data-testid="select-role">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="admin">Admin</SelectItem>
                  <SelectItem value="staff">Staff</SelectItem>
                </SelectContent>
              </Select>
            </div>
            <div className="space-y-2">
              <Label>Permission Group</Label>
              <Select
                value={editForm.permissionGroupId?.toString() || "none"}
                onValueChange={(value) =>
                  setEditForm({
                    ...editForm,
                    permissionGroupId: value === "none" ? null : parseInt(value),
                  })
                }
              >
                <SelectTrigger data-testid="select-permission-group">
                  <SelectValue placeholder="Select permission group" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="none">None</SelectItem>
                  {permissionGroups.map((group) => (
                    <SelectItem key={group.id} value={group.id.toString()}>
                      {group.name}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
            <div className="rounded-md bg-muted p-4">
              <p className="text-sm text-muted-foreground">
                Individual permission overrides coming soon
              </p>
            </div>
            <DialogFooter>
              <Button type="button" variant="outline" onClick={closeModal}>
                Cancel
              </Button>
              <Button type="submit" disabled={updateMutation.isPending} data-testid="button-update-user">
                {updateMutation.isPending ? "Saving..." : "Save"}
              </Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>

      {/* Reset Password Modal */}
      <Dialog open={modalType === "resetPassword"} onOpenChange={() => closeModal()}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>
              Reset Password for {selectedUser?.firstName} {selectedUser?.lastName}
            </DialogTitle>
          </DialogHeader>
          <form onSubmit={handleResetPassword} className="space-y-4">
            <FormInput
              id="newPassword"
              label="New Password"
              type="password"
              value={passwordForm.password}
              onChange={(e) => setPasswordForm({ ...passwordForm, password: e.target.value })}
              required
              showPasswordToggle
              helperText="Minimum 8 characters"
            />
            <FormInput
              id="confirmNewPassword"
              label="Confirm Password"
              type="password"
              value={passwordForm.confirmPassword}
              onChange={(e) => setPasswordForm({ ...passwordForm, confirmPassword: e.target.value })}
              required
              showPasswordToggle
            />
            <div className="flex items-center space-x-2">
              <Checkbox
                id="resetOneTimePassword"
                checked={passwordForm.isOneTimePassword}
                onCheckedChange={(checked) =>
                  setPasswordForm({ ...passwordForm, isOneTimePassword: !!checked })
                }
                data-testid="checkbox-reset-one-time"
              />
              <Label htmlFor="resetOneTimePassword" className="text-sm font-normal">
                Require user to change password on first login
              </Label>
            </div>
            <DialogFooter>
              <Button type="button" variant="outline" onClick={closeModal}>
                Cancel
              </Button>
              <Button
                type="submit"
                disabled={resetPasswordMutation.isPending}
                data-testid="button-reset-password"
              >
                {resetPasswordMutation.isPending ? "Resetting..." : "Reset"}
              </Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>

      {/* Assign Properties Modal */}
      <Dialog open={modalType === "assignProperties"} onOpenChange={() => closeModal()}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>
              Assign Properties to {selectedUser?.firstName} {selectedUser?.lastName}
            </DialogTitle>
            <DialogDescription>
              Select properties to assign to this user
            </DialogDescription>
          </DialogHeader>
          <form onSubmit={handleAssignProperties} className="space-y-4">
            <div className="rounded-md bg-muted p-4 text-center">
              <Building2 className="h-8 w-8 text-muted-foreground mx-auto mb-2" />
              <p className="text-sm text-muted-foreground">
                No properties available yet. Properties will be available after the Properties & Units section is built.
              </p>
            </div>
            <DialogFooter>
              <Button type="button" variant="outline" onClick={closeModal}>
                Cancel
              </Button>
              <Button type="submit" disabled data-testid="button-assign-properties">
                Assign
              </Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>

      {/* Delete Confirmation */}
      <ConfirmDialog
        open={!!deleteUser}
        onOpenChange={(open) => !open && setDeleteUser(null)}
        title="Delete User"
        description={`Are you sure you want to delete ${deleteUser?.firstName} ${deleteUser?.lastName}? This action can be undone from Settings > Deleted Items.`}
        confirmText="Delete"
        onConfirm={() => deleteUser && deleteMutation.mutate(deleteUser.id)}
        variant="destructive"
        isLoading={deleteMutation.isPending}
      />

      {/* Regenerate Code Confirmation */}
      <ConfirmDialog
        open={regenerateConfirm}
        onOpenChange={setRegenerateConfirm}
        title="Regenerate Invitation Code"
        description="Are you sure? Old code will stop working."
        confirmText="Regenerate"
        onConfirm={() => regenerateMutation.mutate()}
        isLoading={regenerateMutation.isPending}
      />
    </>
  );
}
