import { useState } from "react";
import { Filter, ChevronDown, ChevronUp, X } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Checkbox } from "@/components/ui/checkbox";
import { Label } from "@/components/ui/label";
import {
  Collapsible,
  CollapsibleContent,
  CollapsibleTrigger,
} from "@/components/ui/collapsible";
import {
  Sheet,
  SheetContent,
  SheetHeader,
  SheetTitle,
  SheetTrigger,
  SheetFooter,
  SheetClose,
} from "@/components/ui/sheet";

interface FilterOption {
  value: string | number;
  label: string;
  count?: number;
}

interface FilterSection {
  id: string;
  label: string;
  options: FilterOption[];
  selectedValues: (string | number)[];
  onChange: (values: (string | number)[]) => void;
}

interface FilterPanelProps {
  sections: FilterSection[];
  onClearAll: () => void;
  activeFilterCount: number;
}

export function FilterPanel({
  sections,
  onClearAll,
  activeFilterCount,
}: FilterPanelProps) {
  const [openSections, setOpenSections] = useState<Set<string>>(
    new Set(sections.map((s) => s.id))
  );

  const toggleSection = (id: string) => {
    const newOpen = new Set(openSections);
    if (newOpen.has(id)) {
      newOpen.delete(id);
    } else {
      newOpen.add(id);
    }
    setOpenSections(newOpen);
  };

  const handleOptionToggle = (section: FilterSection, value: string | number) => {
    const isSelected = section.selectedValues.includes(value);
    if (isSelected) {
      section.onChange(section.selectedValues.filter((v) => v !== value));
    } else {
      section.onChange([...section.selectedValues, value]);
    }
  };

  const FilterContent = () => (
    <div className="space-y-4">
      {sections.map((section) => (
        <Collapsible
          key={section.id}
          open={openSections.has(section.id)}
          onOpenChange={() => toggleSection(section.id)}
        >
          <CollapsibleTrigger className="flex items-center justify-between w-full py-2 text-sm font-medium">
            <span>{section.label}</span>
            {openSections.has(section.id) ? (
              <ChevronUp className="h-4 w-4" />
            ) : (
              <ChevronDown className="h-4 w-4" />
            )}
          </CollapsibleTrigger>
          <CollapsibleContent className="space-y-2 pt-2">
            {section.options.map((option) => (
              <div key={option.value} className="flex items-center gap-2">
                <Checkbox
                  id={`${section.id}-${option.value}`}
                  checked={section.selectedValues.includes(option.value)}
                  onCheckedChange={() => handleOptionToggle(section, option.value)}
                  data-testid={`checkbox-filter-${section.id}-${option.value}`}
                />
                <Label
                  htmlFor={`${section.id}-${option.value}`}
                  className="flex-1 text-sm cursor-pointer"
                >
                  {option.label}
                </Label>
                {option.count !== undefined && (
                  <span className="text-xs text-muted-foreground">
                    ({option.count})
                  </span>
                )}
              </div>
            ))}
          </CollapsibleContent>
        </Collapsible>
      ))}
    </div>
  );

  return (
    <Sheet>
      <SheetTrigger asChild>
        <Button variant="outline" className="gap-2" data-testid="button-open-filters">
          <Filter className="h-4 w-4" />
          Filters
          {activeFilterCount > 0 && (
            <Badge variant="secondary" className="ml-1">
              {activeFilterCount}
            </Badge>
          )}
        </Button>
      </SheetTrigger>
      <SheetContent side="right" className="w-80">
        <SheetHeader>
          <SheetTitle className="flex items-center justify-between gap-2">
            Filters
            {activeFilterCount > 0 && (
              <Button
                variant="ghost"
                size="sm"
                onClick={onClearAll}
                className="text-xs"
                data-testid="button-clear-filters"
              >
                <X className="h-3 w-3 mr-1" />
                Clear all
              </Button>
            )}
          </SheetTitle>
        </SheetHeader>
        <div className="py-6">
          <FilterContent />
        </div>
        <SheetFooter>
          <SheetClose asChild>
            <Button className="w-full" data-testid="button-apply-filters">
              Apply Filters
            </Button>
          </SheetClose>
        </SheetFooter>
      </SheetContent>
    </Sheet>
  );
}
