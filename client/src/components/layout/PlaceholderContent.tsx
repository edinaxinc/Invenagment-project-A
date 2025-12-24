import { Construction } from "lucide-react";

interface PlaceholderContentProps {
  title: string;
  description?: string;
}

export function PlaceholderContent({
  title,
  description = "This section is under construction. Check back after the next update.",
}: PlaceholderContentProps) {
  return (
    <div
      className="flex flex-col items-center justify-center min-h-[400px] text-center p-8"
      data-testid="placeholder-content"
    >
      <Construction className="h-16 w-16 text-muted-foreground mb-4" />
      <h2 className="text-xl font-semibold mb-2">{title} Coming Soon</h2>
      <p className="text-muted-foreground max-w-md">{description}</p>
    </div>
  );
}
