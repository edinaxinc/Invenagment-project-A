import { useState, useEffect } from "react";
import { useQuery, useMutation } from "@tanstack/react-query";
import {
  Building2,
  Plus,
  Search,
  Home,
  Loader2,
  ArrowLeft,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Card, CardContent } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Skeleton } from "@/components/ui/skeleton";
import { Tabs, TabsList, TabsTrigger, TabsContent } from "@/components/ui/tabs";
import { PropertyCard } from "@/components/properties/PropertyCard";
import { PropertyModal } from "@/components/properties/PropertyModal";
import { UnitModal } from "@/components/properties/UnitModal";
import { ConfirmDialog } from "@/components/common/ConfirmDialog";
import { useToast } from "@/hooks/use-toast";
import { useAdminView } from "@/contexts/AdminViewContext";
import { useAuth } from "@/hooks/use-auth";
import type { User } from "@shared/models/auth";
import { apiRequest, queryClient } from "@/lib/queryClient";
import type {
  PropertyWithRelations,
  Unit,
} from "@shared/models/properties";

type ViewMode = "list" | "detail";

export default function PropertiesPage() {
  const { toast } = useToast();
  const { isAdminView } = useAdminView();
  const { user } = useAuth();
  const userRole = (user as User)?.role;
  const isAdmin = isAdminView && userRole === "admin";
  const isStaff = userRole === "staff";

  const [activeTab, setActiveTab] = useState("properties");
  const [viewMode, setViewMode] = useState<ViewMode>("list");
  const [autoRoutedToSingleProperty, setAutoRoutedToSingleProperty] = useState(false);
  const [selectedProperty, setSelectedProperty] = useState<PropertyWithRelations | null>(null);
  const [searchQuery, setSearchQuery] = useState("");
  const [unitSearchQuery, setUnitSearchQuery] = useState("");

  const [propertyModalOpen, setPropertyModalOpen] = useState(false);
  const [editingProperty, setEditingProperty] = useState<PropertyWithRelations | null>(null);
  const [deletePropertyDialog, setDeletePropertyDialog] = useState<PropertyWithRelations | null>(null);

  const [unitModalOpen, setUnitModalOpen] = useState(false);
  const [editingUnit, setEditingUnit] = useState<Unit | null>(null);
  const [deleteUnitDialog, setDeleteUnitDialog] = useState<Unit | null>(null);

  const { data: properties = [], isLoading: propertiesLoading } = useQuery<PropertyWithRelations[]>({
    queryKey: ["/api/properties"],
  });

  const { data: units = [], isLoading: unitsLoading } = useQuery<Unit[]>({
    queryKey: ["/api/properties", selectedProperty?.id, "units"],
    enabled: !!selectedProperty?.id,
  });

  useEffect(() => {
    if (!propertiesLoading && isStaff && properties.length === 1 && !autoRoutedToSingleProperty) {
      setSelectedProperty(properties[0]);
      setViewMode("detail");
      setActiveTab("units");
      setAutoRoutedToSingleProperty(true);
    }
  }, [propertiesLoading, isStaff, properties, autoRoutedToSingleProperty]);

  const deletePropertyMutation = useMutation({
    mutationFn: (id: number) => apiRequest("DELETE", `/api/properties/${id}`),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/properties"] });
      toast({ title: "Property deleted successfully" });
      setDeletePropertyDialog(null);
      if (selectedProperty?.id === deletePropertyDialog?.id) {
        setSelectedProperty(null);
        setViewMode("list");
      }
    },
    onError: () => {
      toast({ title: "Failed to delete property", variant: "destructive" });
    },
  });

  const deleteUnitMutation = useMutation({
    mutationFn: (id: number) => apiRequest("DELETE", `/api/units/${id}`),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/properties", selectedProperty?.id, "units"] });
      queryClient.invalidateQueries({ queryKey: ["/api/properties"] });
      toast({ title: "Unit deleted successfully" });
      setDeleteUnitDialog(null);
    },
    onError: () => {
      toast({ title: "Failed to delete unit", variant: "destructive" });
    },
  });

  const filteredProperties = properties.filter((p) =>
    p.name.toLowerCase().includes(searchQuery.toLowerCase()) ||
    p.city?.toLowerCase().includes(searchQuery.toLowerCase()) ||
    p.address?.toLowerCase().includes(searchQuery.toLowerCase())
  );

  const filteredUnits = units.filter((u) =>
    u.name.toLowerCase().includes(unitSearchQuery.toLowerCase()) ||
    u.layoutType?.toLowerCase().includes(unitSearchQuery.toLowerCase())
  );

  const handlePropertyClick = (property: PropertyWithRelations) => {
    setSelectedProperty(property);
    setViewMode("detail");
    setActiveTab("units");
  };

  const handleEditProperty = (property: PropertyWithRelations) => {
    setEditingProperty(property);
    setPropertyModalOpen(true);
  };

  const handleAddUnit = () => {
    setEditingUnit(null);
    setUnitModalOpen(true);
  };

  const handleEditUnit = (unit: Unit) => {
    setEditingUnit(unit);
    setUnitModalOpen(true);
  };

  const handleBackToList = () => {
    setSelectedProperty(null);
    setViewMode("list");
    setActiveTab("properties");
  };

  if (propertiesLoading) {
    return (
      <div className="p-6 space-y-6">
        <div className="flex items-center justify-between">
          <Skeleton className="h-8 w-48" />
          <Skeleton className="h-10 w-36" />
        </div>
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          {[1, 2, 3].map((i) => (
            <Skeleton key={i} className="h-48" />
          ))}
        </div>
      </div>
    );
  }

  return (
    <div className="p-6 space-y-6">
      {viewMode === "list" ? (
        <>
          <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
            <div>
              <h1 className="text-2xl font-bold">Properties & Units</h1>
              <p className="text-muted-foreground">
                Manage your properties and their units
              </p>
            </div>
            {isAdmin && (
              <Button
                onClick={() => {
                  setEditingProperty(null);
                  setPropertyModalOpen(true);
                }}
                data-testid="button-add-property"
              >
                <Plus className="h-4 w-4 mr-2" />
                Add Property
              </Button>
            )}
          </div>

          <Tabs value={activeTab} onValueChange={setActiveTab}>
            <TabsList>
              <TabsTrigger value="properties" data-testid="tab-properties">
                <Building2 className="h-4 w-4 mr-2" />
                Properties ({properties.length})
              </TabsTrigger>
            </TabsList>

            <TabsContent value="properties" className="space-y-6">
              <div className="relative max-w-md">
                <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
                <Input
                  placeholder="Search properties..."
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  className="pl-9"
                  data-testid="input-search-properties"
                />
              </div>

              {filteredProperties.length === 0 ? (
                <Card>
                  <CardContent className="p-12 text-center">
                    <Building2 className="h-12 w-12 mx-auto text-muted-foreground mb-4" />
                    <h3 className="text-lg font-medium mb-2">
                      {searchQuery ? "No properties found" : "No properties yet"}
                    </h3>
                    <p className="text-muted-foreground mb-4">
                      {searchQuery
                        ? "Try adjusting your search terms"
                        : "Add your first property to get started"}
                    </p>
                    {isAdmin && !searchQuery && (
                      <Button
                        onClick={() => {
                          setEditingProperty(null);
                          setPropertyModalOpen(true);
                        }}
                        data-testid="button-add-first-property"
                      >
                        <Plus className="h-4 w-4 mr-2" />
                        Add Property
                      </Button>
                    )}
                  </CardContent>
                </Card>
              ) : (
                <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
                  {filteredProperties.map((property) => (
                    <PropertyCard
                      key={property.id}
                      property={property}
                      onClick={handlePropertyClick}
                      onEdit={isAdmin ? handleEditProperty : undefined}
                      onDelete={isAdmin ? setDeletePropertyDialog : undefined}
                      showActions={isAdmin}
                    />
                  ))}
                </div>
              )}
            </TabsContent>
          </Tabs>
        </>
      ) : (
        <>
          <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
            <div className="flex items-center gap-4">
              {(!isStaff || properties.length > 1) && (
                <Button
                  variant="ghost"
                  size="icon"
                  onClick={handleBackToList}
                  data-testid="button-back-to-properties"
                >
                  <ArrowLeft className="h-4 w-4" />
                </Button>
              )}
              <div>
                <h1 className="text-2xl font-bold">{selectedProperty?.name}</h1>
                <p className="text-muted-foreground">
                  {selectedProperty?.city}, {selectedProperty?.state}
                </p>
              </div>
            </div>
            <div className="flex items-center gap-3">
              {isAdmin && (
                <Button
                  variant="outline"
                  onClick={() => handleEditProperty(selectedProperty!)}
                  data-testid="button-edit-current-property"
                >
                  Edit Property
                </Button>
              )}
              <Button onClick={handleAddUnit} data-testid="button-add-unit">
                <Plus className="h-4 w-4 mr-2" />
                Add Unit
              </Button>
            </div>
          </div>

          <Tabs value={activeTab} onValueChange={setActiveTab}>
            <TabsList>
              <TabsTrigger value="units" data-testid="tab-units">
                <Home className="h-4 w-4 mr-2" />
                Units ({selectedProperty?.unitCount || 0})
              </TabsTrigger>
            </TabsList>

            <TabsContent value="units" className="space-y-6">
              <div className="relative max-w-md">
                <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
                <Input
                  placeholder="Search units..."
                  value={unitSearchQuery}
                  onChange={(e) => setUnitSearchQuery(e.target.value)}
                  className="pl-9"
                  data-testid="input-search-units"
                />
              </div>

              {unitsLoading ? (
                <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
                  {[1, 2, 3, 4].map((i) => (
                    <Skeleton key={i} className="h-32" />
                  ))}
                </div>
              ) : filteredUnits.length === 0 ? (
                <Card>
                  <CardContent className="p-12 text-center">
                    <Home className="h-12 w-12 mx-auto text-muted-foreground mb-4" />
                    <h3 className="text-lg font-medium mb-2">
                      {unitSearchQuery ? "No units found" : "No units yet"}
                    </h3>
                    <p className="text-muted-foreground mb-4">
                      {unitSearchQuery
                        ? "Try adjusting your search terms"
                        : "Add your first unit to this property"}
                    </p>
                    {!unitSearchQuery && (
                      <Button onClick={handleAddUnit} data-testid="button-add-first-unit">
                        <Plus className="h-4 w-4 mr-2" />
                        Add Unit
                      </Button>
                    )}
                  </CardContent>
                </Card>
              ) : (
                <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
                  {filteredUnits.map((unit) => (
                    <Card
                      key={unit.id}
                      className="overflow-visible hover-elevate cursor-pointer"
                      onClick={() => handleEditUnit(unit)}
                      data-testid={`card-unit-${unit.id}`}
                    >
                      <CardContent className="p-4">
                        <div className="flex items-start justify-between gap-2 mb-2">
                          <h3 className="font-semibold">Unit {unit.name}</h3>
                          <Badge variant="outline" className="shrink-0 text-xs">
                            {unit.layoutType || "Standard"}
                          </Badge>
                        </div>
                        <div className="text-sm text-muted-foreground space-y-1">
                          {unit.floor && <p>Floor {unit.floor}</p>}
                          <div className="flex flex-wrap gap-2">
                            {unit.bedrooms !== null && (
                              <span>{unit.bedrooms} BR</span>
                            )}
                            {unit.bathrooms && (
                              <span>{unit.bathrooms} BA</span>
                            )}
                            {unit.squareFeet && (
                              <span>{unit.squareFeet} sqft</span>
                            )}
                          </div>
                        </div>
                        <div className="flex justify-end gap-1 mt-3">
                          <Button
                            variant="ghost"
                            size="sm"
                            onClick={(e) => {
                              e.stopPropagation();
                              handleEditUnit(unit);
                            }}
                            data-testid={`button-edit-unit-${unit.id}`}
                          >
                            Edit
                          </Button>
                          {isAdmin && (
                            <Button
                              variant="ghost"
                              size="sm"
                              className="text-destructive"
                              onClick={(e) => {
                                e.stopPropagation();
                                setDeleteUnitDialog(unit);
                              }}
                              data-testid={`button-delete-unit-${unit.id}`}
                            >
                              Delete
                            </Button>
                          )}
                        </div>
                      </CardContent>
                    </Card>
                  ))}
                </div>
              )}
            </TabsContent>
          </Tabs>
        </>
      )}

      <PropertyModal
        open={propertyModalOpen}
        onOpenChange={(open) => {
          setPropertyModalOpen(open);
          if (!open) setEditingProperty(null);
        }}
        property={editingProperty}
      />

      {selectedProperty && (
        <UnitModal
          open={unitModalOpen}
          onOpenChange={(open) => {
            setUnitModalOpen(open);
            if (!open) setEditingUnit(null);
          }}
          propertyId={selectedProperty.id}
          unit={editingUnit}
        />
      )}

      <ConfirmDialog
        open={!!deletePropertyDialog}
        onOpenChange={(open) => !open && setDeletePropertyDialog(null)}
        title="Delete Property"
        description={`Are you sure you want to delete "${deletePropertyDialog?.name}"? This will also delete all ${deletePropertyDialog?.unitCount || 0} unit(s) associated with this property. This action cannot be undone.`}
        confirmText="Delete Property"
        variant="destructive"
        onConfirm={() => deletePropertyDialog && deletePropertyMutation.mutate(deletePropertyDialog.id)}
        isLoading={deletePropertyMutation.isPending}
      />

      <ConfirmDialog
        open={!!deleteUnitDialog}
        onOpenChange={(open) => !open && setDeleteUnitDialog(null)}
        title="Delete Unit"
        description={`Are you sure you want to delete unit "${deleteUnitDialog?.name}"? This action cannot be undone.`}
        confirmText="Delete Unit"
        variant="destructive"
        onConfirm={() => deleteUnitDialog && deleteUnitMutation.mutate(deleteUnitDialog.id)}
        isLoading={deleteUnitMutation.isPending}
      />
    </div>
  );
}
