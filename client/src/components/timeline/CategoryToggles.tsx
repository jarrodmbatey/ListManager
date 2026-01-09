import { Category, categoryColors, categoryLabels } from "@/lib/dateScale";
import { cn } from "@/lib/utils";

interface CategoryTogglesProps {
  categories: Category[];
  visibleCategories: Set<Category>;
  onToggle: (category: Category) => void;
}

export function CategoryToggles({ 
  categories, 
  visibleCategories, 
  onToggle 
}: CategoryTogglesProps) {
  return (
    <div className="flex flex-wrap gap-2" data-testid="category-toggles">
      {categories.map((category) => {
        const isVisible = visibleCategories.has(category);
        const color = categoryColors[category];
        
        return (
          <button
            key={category}
            onClick={() => onToggle(category)}
            className={cn(
              "inline-flex items-center gap-2 px-3 py-1.5 rounded-full text-sm font-medium",
              "transition-all duration-150 border",
              isVisible 
                ? "bg-card border-border shadow-sm" 
                : "bg-muted/50 border-transparent opacity-60"
            )}
            data-testid={`toggle-${category}`}
            aria-pressed={isVisible}
          >
            <span
              className={cn(
                "w-2.5 h-2.5 rounded-full transition-opacity",
                !isVisible && "opacity-40"
              )}
              style={{ backgroundColor: color }}
            />
            <span className={cn(
              "transition-opacity",
              !isVisible && "opacity-60"
            )}>
              {categoryLabels[category]}
            </span>
          </button>
        );
      })}
    </div>
  );
}
