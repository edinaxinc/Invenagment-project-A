import { useState } from "react";
import { useQuery, useMutation } from "@tanstack/react-query";
import { Plus, Pencil, Trash2, Shield } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogFooter,
} from "@/components/ui/dialog";
import { DataTable, ConfirmDialog, type Column } from "@/components/common";
import { useToast } from "@/hooks/use-toast";
import { apiRequest, queryClient } from "@/lib/queryClient";
import { Skeleton } from "@/components/ui/skeleton";
import type { PermissionGroup } from "@shared/models/auth";

interface PermissionGroupWithCount extends PermissionGroup {
  usersCount: number;
}

export default function PermissionGroupsSection() {
  const { toast } = useToast();
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [editingGroup, setEditingGroup] = useState<PermissionGroupWithCount | null>(null);
  const [deleteGroup, setDeleteGroup] = useState<PermissionGroupWithCount | null>(null);
  const [formData, setFormData] = useState({ name: "", description: "" });

  const { data: groups = [], isLoading } = useQuery<PermissionGroupWithCount[]>({
    queryKey: ["/api/permission-groups"],
  });

  const createMutation = useMutation({
    mutationFn: async (data: { name: string; description: string }) => {
      const res = await apiRequest("POST", "/api/permission-groups", data);
      return res.json();
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/permission-groups"] });
      toast({ title: "Permission group created successfully" });
      closeModal();
    },
    onError: (error: Error) => {
      toast({ title: "Error", description: error.message, variant: "destructive" });
    },
  });

  const updateMutation = useMutation({
    mutationFn: async ({ id, data }: { id: number; data: { name: string; description: string } }) => {
      const res = await apiRequest("PATCH", `/api/permission-groups/${id}`, data);
      return res.json();
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/permission-groups"] });
      toast({ title: "Permission group updated successfully" });
      closeModal();
    },
    onError: (error: Error) => {
      toast({ title: "Error", description: error.message, variant: "destructive" });
    },
  });

  const deleteMutation = useMutation({
    mutationFn: async (id: number) => {
      await apiRequest("DELETE", `/api/permission-groups/${id}`);
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/permission-groups"] });
      toast({ title: "Permission group deleted" });
      setDeleteGroup(null);
    },
    onError: (error: Error) => {
      toast({ title: "Error", description: error.message, variant: "destructive" });
    },
  });

  const openModal = (group?: PermissionGroupWithCount) => {
    if (group) {
      setEditingGroup(group);
      setFormData({ name: group.name, description: group.description || "" });
    } else {
      setEditingGroup(null);
      setFormData({ name: "", description: "" });
    }
    setIsModalOpen(true);
  };

  const closeModal = () => {
    setIsModalOpen(false);
    setEditingGroup(null);
    setFormData({ name: "", description: "" });
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!formData.name.trim()) return;

    if (editingGroup) {
      updateMutation.mutate({ id: editingGroup.id, data: formData });
    } else {
      createMutation.mutate(formData);
    }
  };

  const columns: Column<PermissionGroupWithCount>[] = [
    { key: "name", header: "Name", sortable: true },
    {
      key: "description",
      header: "Description",
      render: (group) => (
        <span className="text-muted-foreground">
          {group.description || "No description"}
        </span>
      ),
    },
    {
      key: "usersCount",
      header: "Users",
      sortable: true,
      render: (group) => group.usersCount,
    },
    {
      key: "actions",
      header: "Actions",
      render: (group) => (
        <div className="flex items-center gap-2">
          <Button
            variant="ghost"
            size="icon"
            onClick={() => openModal(group)}
            data-testid={`button-edit-group-${group.id}`}
          >
            <Pencil className="h-4 w-4" />
          </Button>
          <Button
            variant="ghost"
            size="icon"
            onClick={() => setDeleteGroup(group)}
            data-testid={`button-delete-group-${group.id}`}
          >
            <Trash2 className="h-4 w-4 text-destructive" />
          </Button>
        </div>
      ),
    },
  ];

  if (isLoading) {
    return (
      <Card>
        <CardHeader>
          <Skeleton className="h-6 w-48" />
          <Skeleton className="h-4 w-96" />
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
        <CardHeader className="flex flex-row items-start justify-between gap-4">
          <div className="space-y-1">
            <CardTitle>Permission Groups</CardTitle>
            <CardDescription>
              Create reusable permission templates to quickly assign to users
            </CardDescription>
          </div>
          <Button onClick={() => openModal()} data-testid="button-add-group">
            <Plus className="h-4 w-4 mr-2" />
            Add Permission Group
          </Button>
        </CardHeader>
        <CardContent>
          {groups.length === 0 ? (
            <div className="flex flex-col items-center justify-center py-12 text-center">
              <div className="h-12 w-12 rounded-full bg-muted flex items-center justify-center mb-4">
                <Shield className="h-6 w-6 text-muted-foreground" />
              </div>
              <p className="text-muted-foreground" data-testid="text-no-groups">
                No permission groups created yet
              </p>
            </div>
          ) : (
            <DataTable
              data={groups}
              columns={columns}
              keyField="id"
              searchable
              searchPlaceholder="Search groups..."
              emptyMessage="No permission groups found"
            />
          )}
        </CardContent>
      </Card>

      <Dialog open={isModalOpen} onOpenChange={setIsModalOpen}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>
              {editingGroup ? "Edit Permission Group" : "Add Permission Group"}
            </DialogTitle>
          </DialogHeader>
          <form onSubmit={handleSubmit} className="space-y-4">
            <div className="space-y-2">
              <Label htmlFor="groupName">
                Group Name <span className="text-destructive">*</span>
              </Label>
              <Input
                id="groupName"
                value={formData.name}
                onChange={(e) => setFormData({ ...formData, name: e.target.value })}
                placeholder="Enter group name"
                required
                data-testid="input-group-name"
              />
            </div>
            <div className="space-y-2">
              <Label htmlFor="groupDescription">Description</Label>
              <Textarea
                id="groupDescription"
                value={formData.description}
                onChange={(e) => setFormData({ ...formData, description: e.target.value })}
                placeholder="Enter description (optional)"
                rows={3}
                data-testid="input-group-description"
              />
            </div>
            <div className="rounded-md bg-muted p-4">
              <p className="text-sm text-muted-foreground">
                Permission options coming soon. Permissions will be available once system features are built.
              </p>
            </div>
            <DialogFooter>
              <Button
                type="button"
                variant="outline"
                onClick={closeModal}
                data-testid="button-cancel-group"
              >
                Cancel
              </Button>
              <Button
                type="submit"
                disabled={createMutation.isPending || updateMutation.isPending}
                data-testid="button-save-group"
              >
                {createMutation.isPending || updateMutation.isPending ? "Saving..." : "Save"}
              </Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>

      <ConfirmDialog
        open={!!deleteGroup}
        onOpenChange={(open) => !open && setDeleteGroup(null)}
        title="Delete Permission Group"
        description={`Are you sure you want to delete "${deleteGroup?.name}"?`}
        confirmText="Delete"
        onConfirm={() => deleteGroup && deleteMutation.mutate(deleteGroup.id)}
        variant="destructive"
        isLoading={deleteMutation.isPending}
      />
    </>
  );
}
