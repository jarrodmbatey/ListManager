import { List, LayoutDashboard, Search, Settings, Calendar, Clock } from "lucide-react";
import { cn } from "@/lib/utils";
import { AppState } from "@shared/schema";
import { Link } from "wouter";

interface BottomNavProps {
  currentView: AppState['currentView'];
  onNavigate: (view: AppState['currentView']) => void;
}

const navItems = [
  { view: 'dashboard' as const, icon: LayoutDashboard, label: 'Dashboard' },
  { view: 'lists' as const, icon: List, label: 'Lists' },
  { view: 'search' as const, icon: Search, label: 'Search' },
];

export function BottomNav({ currentView, onNavigate }: BottomNavProps) {
  return (
    <nav className="fixed bottom-0 left-0 right-0 bg-background border-t z-50">
      <div className="grid grid-cols-6 h-16 max-w-screen-2xl mx-auto">
        {navItems.map(({ view, icon: Icon, label }) => (
          <button
            key={view}
            onClick={() => onNavigate(view)}
            className={cn(
              "flex flex-col items-center justify-center gap-1 py-2 transition-colors",
              "hover-elevate",
              currentView === view
                ? "text-primary"
                : "text-muted-foreground"
            )}
            data-testid={`nav-${view}`}
          >
            <Icon className={cn("w-5 h-5", currentView === view && "stroke-[2.5px]")} />
            <span className={cn(
              "text-xs",
              currentView === view && "font-semibold"
            )}>
              {label}
            </span>
          </button>
        ))}
        <Link
          href="/timelines"
          className={cn(
            "flex flex-col items-center justify-center gap-1 py-2 transition-colors",
            "hover-elevate text-muted-foreground"
          )}
          data-testid="nav-timelines"
        >
          <Clock className="w-5 h-5" />
          <span className="text-xs">Timelines</span>
        </Link>
        <Link
          href="/calendar"
          className={cn(
            "flex flex-col items-center justify-center gap-1 py-2 transition-colors",
            "hover-elevate text-muted-foreground"
          )}
          data-testid="nav-calendar"
        >
          <Calendar className="w-5 h-5" />
          <span className="text-xs">Calendar</span>
        </Link>
        <button
          onClick={() => onNavigate('settings')}
          className={cn(
            "flex flex-col items-center justify-center gap-1 py-2 transition-colors",
            "hover-elevate",
            currentView === 'settings'
              ? "text-primary"
              : "text-muted-foreground"
          )}
          data-testid="nav-settings"
        >
          <Settings className={cn("w-5 h-5", currentView === 'settings' && "stroke-[2.5px]")} />
          <span className={cn(
            "text-xs",
            currentView === 'settings' && "font-semibold"
          )}>
            Settings
          </span>
        </button>
      </div>
    </nav>
  );
}
