import { Columns2, Columns3, LayoutList } from "lucide-react";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";

interface ColumnLayoutToggleProps {
  layout: '1' | '2' | '3';
  onLayoutChange: (layout: '1' | '2' | '3') => void;
}

const layouts = [
  { value: '1' as const, icon: LayoutList, label: '1 Column' },
  { value: '2' as const, icon: Columns2, label: '2 Columns' },
  { value: '3' as const, icon: Columns3, label: '3 Columns' },
];

export function ColumnLayoutToggle({ layout, onLayoutChange }: ColumnLayoutToggleProps) {
  return (
    <div className="flex items-center gap-1 bg-muted p-1 rounded-lg">
      {layouts.map(({ value, icon: Icon, label }) => (
        <Button
          key={value}
          variant={layout === value ? "default" : "ghost"}
          size="sm"
          onClick={() => onLayoutChange(value)}
          className={cn(
            "px-3",
            layout === value && "shadow-sm"
          )}
          data-testid={`button-layout-${value}`}
        >
          <Icon className="w-4 h-4 mr-1.5" />
          <span className="hidden sm:inline text-xs">{label}</span>
        </Button>
      ))}
    </div>
  );
}
