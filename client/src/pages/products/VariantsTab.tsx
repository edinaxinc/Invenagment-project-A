import { useState } from "react";
import { useQuery, useMutation } from "@tanstack/react-query";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import { Plus, Pencil, Trash2, Palette, ChevronRight } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Badge } from "@/components/ui/badge";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogFooter,
  DialogDescription,
} from "@/components/ui/dialog";
import {
  Form,
  FormControl,
  FormField,
  FormItem,
  FormLabel,
  FormMessage,
} from "@/components/ui/form";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Skeleton } from "@/components/ui/skeleton";
import { ConfirmDialog } from "@/components/common";
import { useToast } from "@/hooks/use-toast";
import { apiRequest, queryClient } from "@/lib/queryClient";
import type { VariantType, VariantValue } from "@shared/models/products";

const variantTypeFormSchema = z.object({
  name: z.string().min(1, "Name is required"),
  inputType: z.enum(["color_picker", "image_upload", "measurement"]),
});

const variantValueFormSchema = z.object({
  name: z.string().min(1, "Name is required"),
  colorCode: z.string().optional(),
  imageUrl: z.string().optional(),
  measurementValue: z.string().optional(),
});

type VariantTypeFormData = z.infer<typeof variantTypeFormSchema>;
type VariantValueFormData = z.infer<typeof variantValueFormSchema>;

export function VariantsTab() {
  const { toast } = useToast();
  const [selectedTypeId, setSelectedTypeId] = useState<number | null>(null);
  const [isTypeDialogOpen, setIsTypeDialogOpen] = useState(false);
  const [isValueDialogOpen, setIsValueDialogOpen] = useState(false);
  const [editingType, setEditingType] = useState<VariantType | null>(null);
  const [editingValue, setEditingValue] = useState<VariantValue | null>(null);
  const [deleteType, setDeleteType] = useState<VariantType | null>(null);
  const [deleteValue, setDeleteValue] = useState<VariantValue | null>(null);

  const { data: variantTypes = [], isLoading: typesLoading } = useQuery<VariantType[]>({
    queryKey: ["/api/variant-types"],
  });

  const { data: variantValues = [], isLoading: valuesLoading } = useQuery<VariantValue[]>({
    queryKey: ["/api/variant-types", selectedTypeId, "values"],
    enabled: !!selectedTypeId,
  });

  const typeForm = useForm<VariantTypeFormData>({
    resolver: zodResolver(variantTypeFormSchema),
    defaultValues: { name: "", inputType: "color_picker" },
  });

  const valueForm = useForm<VariantValueFormData>({
    resolver: zodResolver(variantValueFormSchema),
    defaultValues: { name: "", colorCode: "", imageUrl: "", measurementValue: "" },
  });

  const selectedType = variantTypes.find((t) => t.id === selectedTypeId);

  const createTypeMutation = useMutation({
    mutationFn: (data: VariantTypeFormData) =>
      apiRequest("POST", "/api/variant-types", data),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/variant-types"] });
      toast({ title: "Variant type created" });
      setIsTypeDialogOpen(false);
      typeForm.reset();
    },
    onError: () => {
      toast({ title: "Failed to create variant type", variant: "destructive" });
    },
  });

  const updateTypeMutation = useMutation({
    mutationFn: (data: VariantTypeFormData & { id: number }) =>
      apiRequest("PATCH", `/api/variant-types/${data.id}`, data),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/variant-types"] });
      toast({ title: "Variant type updated" });
      setIsTypeDialogOpen(false);
      setEditingType(null);
      typeForm.reset();
    },
    onError: () => {
      toast({ title: "Failed to update variant type", variant: "destructive" });
    },
  });

  const deleteTypeMutation = useMutation({
    mutationFn: (id: number) =>
      apiRequest("DELETE", `/api/variant-types/${id}`),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/variant-types"] });
      toast({ title: "Variant type deleted" });
      setDeleteType(null);
      if (selectedTypeId === deleteType?.id) {
        setSelectedTypeId(null);
      }
    },
    onError: () => {
      toast({ title: "Failed to delete variant type", variant: "destructive" });
    },
  });

  const createValueMutation = useMutation({
    mutationFn: (data: VariantValueFormData) =>
      apiRequest("POST", "/api/variant-values", { ...data, variantTypeId: selectedTypeId }),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/variant-types", selectedTypeId, "values"] });
      toast({ title: "Value added" });
      setIsValueDialogOpen(false);
      valueForm.reset();
    },
    onError: () => {
      toast({ title: "Failed to add value", variant: "destructive" });
    },
  });

  const updateValueMutation = useMutation({
    mutationFn: (data: VariantValueFormData & { id: number }) =>
      apiRequest("PATCH", `/api/variant-values/${data.id}`, data),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/variant-types", selectedTypeId, "values"] });
      toast({ title: "Value updated" });
      setIsValueDialogOpen(false);
      setEditingValue(null);
      valueForm.reset();
    },
    onError: () => {
      toast({ title: "Failed to update value", variant: "destructive" });
    },
  });

  const deleteValueMutation = useMutation({
    mutationFn: (id: number) =>
      apiRequest("DELETE", `/api/variant-values/${id}`),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/variant-types", selectedTypeId, "values"] });
      toast({ title: "Value deleted" });
      setDeleteValue(null);
    },
    onError: () => {
      toast({ title: "Failed to delete value", variant: "destructive" });
    },
  });

  const openCreateType = () => {
    setEditingType(null);
    typeForm.reset({ name: "", inputType: "color_picker" });
    setIsTypeDialogOpen(true);
  };

  const openEditType = (type: VariantType) => {
    setEditingType(type);
    typeForm.reset({ name: type.name, inputType: type.inputType as any });
    setIsTypeDialogOpen(true);
  };

  const openCreateValue = () => {
    setEditingValue(null);
    valueForm.reset({ name: "", colorCode: "", imageUrl: "", measurementValue: "" });
    setIsValueDialogOpen(true);
  };

  const openEditValue = (value: VariantValue) => {
    setEditingValue(value);
    valueForm.reset({
      name: value.name,
      colorCode: value.colorCode || "",
      imageUrl: value.imageUrl || "",
      measurementValue: value.measurementValue ? String(value.measurementValue) : "",
    });
    setIsValueDialogOpen(true);
  };

  const onTypeSubmit = (data: VariantTypeFormData) => {
    if (editingType) {
      updateTypeMutation.mutate({ ...data, id: editingType.id });
    } else {
      createTypeMutation.mutate(data);
    }
  };

  const onValueSubmit = (data: VariantValueFormData) => {
    if (editingValue) {
      updateValueMutation.mutate({ ...data, id: editingValue.id });
    } else {
      createValueMutation.mutate(data);
    }
  };

  const inputTypeLabels = {
    color_picker: "Color",
    image_upload: "Image",
    measurement: "Measurement",
  };

  return (
    <div className="grid grid-cols-1 md:grid-cols-2 gap-6 h-full">
      <div className="space-y-4">
        <div className="flex items-center justify-between gap-4">
          <h3 className="font-semibold">Variant Types</h3>
          <Button size="sm" onClick={openCreateType} data-testid="button-add-variant-type">
            <Plus className="h-4 w-4 mr-1" />
            Add Type
          </Button>
        </div>

        {typesLoading ? (
          <div className="space-y-2">
            {[...Array(4)].map((_, i) => (
              <Skeleton key={i} className="h-14" />
            ))}
          </div>
        ) : variantTypes.length === 0 ? (
          <div className="flex flex-col items-center justify-center py-16 text-center border rounded-lg">
            <Palette className="h-10 w-10 text-muted-foreground mb-4" />
            <p className="text-muted-foreground">No variant types yet</p>
            <p className="text-sm text-muted-foreground">
              Create types like "Color", "Size", or "Finish"
            </p>
          </div>
        ) : (
          <div className="space-y-1">
            {variantTypes.map((type) => (
              <div
                key={type.id}
                className={`flex items-center justify-between p-3 rounded-lg cursor-pointer hover-elevate ${
                  selectedTypeId === type.id ? "bg-accent" : ""
                }`}
                onClick={() => setSelectedTypeId(type.id)}
                data-testid={`row-variant-type-${type.id}`}
              >
                <div className="flex items-center gap-2 min-w-0">
                  <span className="font-medium truncate">{type.name}</span>
                  <Badge variant="outline" className="shrink-0">
                    {inputTypeLabels[type.inputType as keyof typeof inputTypeLabels] || type.inputType}
                  </Badge>
                </div>
                <div className="flex items-center gap-1 shrink-0">
                  <Button
                    variant="ghost"
                    size="icon"
                    onClick={(e) => {
                      e.stopPropagation();
                      openEditType(type);
                    }}
                    data-testid={`button-edit-type-${type.id}`}
                  >
                    <Pencil className="h-4 w-4" />
                  </Button>
                  <Button
                    variant="ghost"
                    size="icon"
                    onClick={(e) => {
                      e.stopPropagation();
                      setDeleteType(type);
                    }}
                    data-testid={`button-delete-type-${type.id}`}
                  >
                    <Trash2 className="h-4 w-4" />
                  </Button>
                  <ChevronRight className="h-4 w-4 text-muted-foreground" />
                </div>
              </div>
            ))}
          </div>
        )}
      </div>

      <div className="space-y-4 border-l pl-6">
        {selectedTypeId ? (
          <>
            <div className="flex items-center justify-between gap-4">
              <h3 className="font-semibold">
                {selectedType?.name} Values
              </h3>
              <Button size="sm" onClick={openCreateValue} data-testid="button-add-variant-value">
                <Plus className="h-4 w-4 mr-1" />
                Add Value
              </Button>
            </div>

            {valuesLoading ? (
              <div className="space-y-2">
                {[...Array(4)].map((_, i) => (
                  <Skeleton key={i} className="h-12" />
                ))}
              </div>
            ) : variantValues.length === 0 ? (
              <div className="flex flex-col items-center justify-center py-16 text-center border rounded-lg">
                <p className="text-muted-foreground">No values yet</p>
                <p className="text-sm text-muted-foreground">
                  Add values like "Red", "Blue", or "10 ft"
                </p>
              </div>
            ) : (
              <div className="space-y-1">
                {variantValues.map((value) => (
                  <div
                    key={value.id}
                    className="flex items-center justify-between p-3 rounded-lg border"
                    data-testid={`row-variant-value-${value.id}`}
                  >
                    <div className="flex items-center gap-2">
                      {selectedType?.inputType === "color_picker" && value.colorCode && (
                        <div
                          className="w-6 h-6 rounded-full border"
                          style={{ backgroundColor: value.colorCode }}
                        />
                      )}
                      {selectedType?.inputType === "image_upload" && value.imageUrl && (
                        <img
                          src={value.imageUrl}
                          alt={value.name}
                          className="w-8 h-8 rounded object-cover"
                        />
                      )}
                      <span>{value.name}</span>
                      {selectedType?.inputType === "measurement" && value.measurementValue && (
                        <Badge variant="secondary">{value.measurementValue}</Badge>
                      )}
                    </div>
                    <div className="flex items-center gap-1">
                      <Button
                        variant="ghost"
                        size="icon"
                        onClick={() => openEditValue(value)}
                        data-testid={`button-edit-value-${value.id}`}
                      >
                        <Pencil className="h-4 w-4" />
                      </Button>
                      <Button
                        variant="ghost"
                        size="icon"
                        onClick={() => setDeleteValue(value)}
                        data-testid={`button-delete-value-${value.id}`}
                      >
                        <Trash2 className="h-4 w-4" />
                      </Button>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </>
        ) : (
          <div className="flex flex-col items-center justify-center h-full text-center">
            <p className="text-muted-foreground">Select a variant type to manage its values</p>
          </div>
        )}
      </div>

      <Dialog open={isTypeDialogOpen} onOpenChange={setIsTypeDialogOpen}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>{editingType ? "Edit Variant Type" : "Add Variant Type"}</DialogTitle>
            <DialogDescription>
              {editingType ? "Update the variant type" : "Create a new variant type"}
            </DialogDescription>
          </DialogHeader>
          <Form {...typeForm}>
            <form onSubmit={typeForm.handleSubmit(onTypeSubmit)} className="space-y-4">
              <FormField
                control={typeForm.control}
                name="name"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>Name *</FormLabel>
                    <FormControl>
                      <Input {...field} placeholder="e.g., Color, Size, Finish" data-testid="input-type-name" />
                    </FormControl>
                    <FormMessage />
                  </FormItem>
                )}
              />
              <FormField
                control={typeForm.control}
                name="inputType"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>Input Type *</FormLabel>
                    <Select onValueChange={field.onChange} value={field.value}>
                      <FormControl>
                        <SelectTrigger data-testid="select-input-type">
                          <SelectValue placeholder="Select input type" />
                        </SelectTrigger>
                      </FormControl>
                      <SelectContent>
                        <SelectItem value="color_picker">Color Picker</SelectItem>
                        <SelectItem value="image_upload">Image Upload</SelectItem>
                        <SelectItem value="measurement">Measurement</SelectItem>
                      </SelectContent>
                    </Select>
                    <FormMessage />
                  </FormItem>
                )}
              />
              <DialogFooter>
                <Button type="button" variant="outline" onClick={() => setIsTypeDialogOpen(false)} data-testid="button-cancel-type">
                  Cancel
                </Button>
                <Button
                  type="submit"
                  disabled={createTypeMutation.isPending || updateTypeMutation.isPending}
                  data-testid="button-save-type"
                >
                  {editingType ? "Update" : "Create"}
                </Button>
              </DialogFooter>
            </form>
          </Form>
        </DialogContent>
      </Dialog>

      <Dialog open={isValueDialogOpen} onOpenChange={setIsValueDialogOpen}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>{editingValue ? "Edit Value" : "Add Value"}</DialogTitle>
            <DialogDescription>
              {editingValue ? "Update the variant value" : `Add a new value for ${selectedType?.name}`}
            </DialogDescription>
          </DialogHeader>
          <Form {...valueForm}>
            <form onSubmit={valueForm.handleSubmit(onValueSubmit)} className="space-y-4">
              <FormField
                control={valueForm.control}
                name="name"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>Name *</FormLabel>
                    <FormControl>
                      <Input {...field} placeholder="e.g., Red, Large, Matte" data-testid="input-value-name" />
                    </FormControl>
                    <FormMessage />
                  </FormItem>
                )}
              />
              {selectedType?.inputType === "color_picker" && (
                <FormField
                  control={valueForm.control}
                  name="colorCode"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>Color</FormLabel>
                      <FormControl>
                        <div className="flex items-center gap-2">
                          <Input
                            type="color"
                            {...field}
                            className="w-12 h-10 p-1"
                            data-testid="input-value-color"
                          />
                          <Input {...field} placeholder="#000000" className="flex-1" />
                        </div>
                      </FormControl>
                      <FormMessage />
                    </FormItem>
                  )}
                />
              )}
              {selectedType?.inputType === "image_upload" && (
                <FormField
                  control={valueForm.control}
                  name="imageUrl"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>Image URL</FormLabel>
                      <FormControl>
                        <Input {...field} placeholder="https://example.com/image.jpg" data-testid="input-value-image" />
                      </FormControl>
                      <FormMessage />
                    </FormItem>
                  )}
                />
              )}
              {selectedType?.inputType === "measurement" && (
                <FormField
                  control={valueForm.control}
                  name="measurementValue"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>Measurement</FormLabel>
                      <FormControl>
                        <Input {...field} placeholder="e.g., 10 ft, 25 cm" data-testid="input-value-measurement" />
                      </FormControl>
                      <FormMessage />
                    </FormItem>
                  )}
                />
              )}
              <DialogFooter>
                <Button type="button" variant="outline" onClick={() => setIsValueDialogOpen(false)} data-testid="button-cancel-value">
                  Cancel
                </Button>
                <Button
                  type="submit"
                  disabled={createValueMutation.isPending || updateValueMutation.isPending}
                  data-testid="button-save-value"
                >
                  {editingValue ? "Update" : "Create"}
                </Button>
              </DialogFooter>
            </form>
          </Form>
        </DialogContent>
      </Dialog>

      <ConfirmDialog
        open={!!deleteType}
        onOpenChange={(open) => !open && setDeleteType(null)}
        title="Delete Variant Type"
        description={`Are you sure you want to delete "${deleteType?.name}"? All values in this type will also be deleted.`}
        confirmText="Delete"
        onConfirm={() => deleteType && deleteTypeMutation.mutate(deleteType.id)}
        isLoading={deleteTypeMutation.isPending}
        variant="destructive"
      />

      <ConfirmDialog
        open={!!deleteValue}
        onOpenChange={(open) => !open && setDeleteValue(null)}
        title="Delete Value"
        description={`Are you sure you want to delete "${deleteValue?.name}"?`}
        confirmText="Delete"
        onConfirm={() => deleteValue && deleteValueMutation.mutate(deleteValue.id)}
        isLoading={deleteValueMutation.isPending}
        variant="destructive"
      />
    </div>
  );
}
