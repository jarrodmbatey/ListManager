import { ColumnLayoutToggle } from "./column-layout-toggle";
import { ThemeToggle } from "./theme-toggle";
import { AppState } from "@shared/schema";
import { LayoutGrid, Plus, Minus } from "lucide-react";
import { Button } from "@/components/ui/button";

interface HeaderProps {
  currentView: AppState['currentView'];
  columnLayout: '1' | '2' | '3';
  columnCount: number;
  theme: 'light' | 'dark';
  onLayoutChange: (layout: '1' | '2' | '3') => void;
  onColumnCountChange?: (count: number) => void;
  onToggleTheme: () => void;
  isMultiColumnMode?: boolean;
}

const viewTitles: Record<AppState['currentView'], string> = {
  home: 'My Lists',
  dashboard: 'Dashboard',
  search: 'Search',
  settings: 'Settings',
};

export function Header({
  currentView,
  columnLayout,
  columnCount,
  theme,
  onLayoutChange,
  onColumnCountChange,
  onToggleTheme,
  isMultiColumnMode = false,
}: HeaderProps) {
  return (
    <header className="sticky top-0 z-20 bg-background border-b px-4 py-3">
      <div className="flex items-center justify-between gap-4 max-w-screen-2xl mx-auto">
        <div className="flex items-center gap-3">
          <div className="w-8 h-8 rounded-lg bg-primary flex items-center justify-center">
            <LayoutGrid className="w-4 h-4 text-primary-foreground" />
          </div>
          <h1 className="font-semibold text-lg">{viewTitles[currentView]}</h1>
        </div>
        
        <div className="flex items-center gap-2">
          {currentView === 'home' && !isMultiColumnMode && (
            <ColumnLayoutToggle
              layout={columnLayout}
              onLayoutChange={onLayoutChange}
            />
          )}
          {isMultiColumnMode && onColumnCountChange && (
            <div className="flex items-center gap-1 bg-muted rounded-md px-2 py-1">
              <Button
                size="icon"
                variant="ghost"
                className="h-7 w-7"
                onClick={() => onColumnCountChange(Math.max(1, columnCount - 1))}
                disabled={columnCount <= 1}
                data-testid="button-remove-column"
              >
                <Minus className="w-4 h-4" />
              </Button>
              <span className="text-sm font-medium min-w-[3ch] text-center">
                {columnCount}
              </span>
              <Button
                size="icon"
                variant="ghost"
                className="h-7 w-7"
                onClick={() => onColumnCountChange(Math.min(10, columnCount + 1))}
                disabled={columnCount >= 10}
                data-testid="button-add-column"
              >
                <Plus className="w-4 h-4" />
              </Button>
            </div>
          )}
          <ThemeToggle theme={theme} onToggle={onToggleTheme} />
        </div>
      </div>
    </header>
  );
}
