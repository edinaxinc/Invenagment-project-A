import { LayoutGrid, List } from "lucide-react";
import { Button } from "@/components/ui/button";

export type ViewMode = "grid" | "list";

interface ViewToggleProps {
  mode: ViewMode;
  onChange: (mode: ViewMode) => void;
}

export function ViewToggle({ mode, onChange }: ViewToggleProps) {
  return (
    <div className="flex rounded-md border overflow-hidden">
      <Button
        variant="ghost"
        size="icon"
        className={`rounded-none toggle-elevate ${mode === "grid" ? "toggle-elevated bg-muted" : ""}`}
        onClick={() => onChange("grid")}
        data-testid="button-view-grid"
      >
        <LayoutGrid className="h-4 w-4" />
      </Button>
      <Button
        variant="ghost"
        size="icon"
        className={`rounded-none border-l toggle-elevate ${mode === "list" ? "toggle-elevated bg-muted" : ""}`}
        onClick={() => onChange("list")}
        data-testid="button-view-list"
      >
        <List className="h-4 w-4" />
      </Button>
    </div>
  );
}
