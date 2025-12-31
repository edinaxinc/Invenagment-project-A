import { Building2, MapPin, Users, Home, Edit, Trash2, MoreVertical } from "lucide-react";
import { Card, CardContent } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import type { PropertyWithRelations } from "@shared/models/properties";

interface PropertyCardProps {
  property: PropertyWithRelations;
  onClick: (property: PropertyWithRelations) => void;
  onEdit?: (property: PropertyWithRelations) => void;
  onDelete?: (property: PropertyWithRelations) => void;
  showActions?: boolean;
}

export function PropertyCard({
  property,
  onClick,
  onEdit,
  onDelete,
  showActions = false,
}: PropertyCardProps) {
  const unitCount = property.unitCount || 0;
  const staffCount = property.staffCount || 0;
  const storageRoomCount = property.storageRoomCount || 0;

  const formatAddress = () => {
    const parts = [property.address];
    if (property.city) parts.push(property.city);
    if (property.state) parts.push(property.state);
    if (property.zipCode) parts.push(property.zipCode);
    return parts.filter(Boolean).join(", ") || "No address";
  };

  return (
    <Card
      className="group overflow-visible hover-elevate cursor-pointer"
      onClick={() => onClick(property)}
      data-testid={`card-property-${property.id}`}
    >
      <CardContent className="p-6">
        <div className="flex items-start justify-between gap-4">
          <div className="flex items-start gap-4 min-w-0 flex-1">
            <div className="flex h-12 w-12 items-center justify-center rounded-lg bg-primary/10 shrink-0">
              <Building2 className="h-6 w-6 text-primary" />
            </div>
            <div className="min-w-0 flex-1">
              <h3 className="font-semibold text-lg truncate">{property.name}</h3>
              <div className="flex items-center gap-1.5 text-sm text-muted-foreground mt-0.5">
                <MapPin className="h-3.5 w-3.5 shrink-0" />
                <span className="truncate">{formatAddress()}</span>
              </div>
            </div>
          </div>

          {showActions && (onEdit || onDelete) && (
            <DropdownMenu>
              <DropdownMenuTrigger asChild>
                <Button
                  variant="ghost"
                  size="icon"
                  onClick={(e) => e.stopPropagation()}
                  data-testid={`button-property-menu-${property.id}`}
                >
                  <MoreVertical className="h-4 w-4" />
                </Button>
              </DropdownMenuTrigger>
              <DropdownMenuContent align="end">
                {onEdit && (
                  <DropdownMenuItem
                    onClick={(e) => {
                      e.stopPropagation();
                      onEdit(property);
                    }}
                    data-testid={`menu-edit-property-${property.id}`}
                  >
                    <Edit className="h-4 w-4 mr-2" />
                    Edit Property
                  </DropdownMenuItem>
                )}
                {onDelete && (
                  <DropdownMenuItem
                    onClick={(e) => {
                      e.stopPropagation();
                      onDelete(property);
                    }}
                    className="text-destructive focus:text-destructive"
                    data-testid={`menu-delete-property-${property.id}`}
                  >
                    <Trash2 className="h-4 w-4 mr-2" />
                    Delete Property
                  </DropdownMenuItem>
                )}
              </DropdownMenuContent>
            </DropdownMenu>
          )}
        </div>

        <div className="flex flex-wrap items-center gap-3 mt-6">
          <Badge variant="secondary" className="gap-1">
            <Home className="h-3 w-3" />
            {unitCount} {unitCount === 1 ? "Unit" : "Units"}
          </Badge>
          <Badge variant="secondary" className="gap-1">
            <Users className="h-3 w-3" />
            {staffCount} Staff
          </Badge>
          {storageRoomCount > 0 && (
            <Badge variant="outline" className="gap-1">
              {storageRoomCount} Storage {storageRoomCount === 1 ? "Room" : "Rooms"}
            </Badge>
          )}
        </div>

        {property.phone || property.email ? (
          <div className="mt-4 pt-4 border-t text-sm text-muted-foreground">
            {property.phone && <p>{property.phone}</p>}
            {property.email && <p className="truncate">{property.email}</p>}
          </div>
        ) : null}
      </CardContent>
    </Card>
  );
}
