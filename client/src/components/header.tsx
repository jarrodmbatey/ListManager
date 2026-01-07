import { ColumnLayoutToggle } from "./column-layout-toggle";
import { ThemeToggle } from "./theme-toggle";
import { AppState } from "@shared/schema";
import { LayoutGrid } from "lucide-react";

interface HeaderProps {
  currentView: AppState['currentView'];
  columnLayout: '1' | '2' | '3';
  theme: 'light' | 'dark';
  onLayoutChange: (layout: '1' | '2' | '3') => void;
  onToggleTheme: () => void;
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
  theme,
  onLayoutChange,
  onToggleTheme,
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
          {currentView === 'home' && (
            <ColumnLayoutToggle
              layout={columnLayout}
              onLayoutChange={onLayoutChange}
            />
          )}
          <ThemeToggle theme={theme} onToggle={onToggleTheme} />
        </div>
      </div>
    </header>
  );
}
