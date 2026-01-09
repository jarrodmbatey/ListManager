import { Home, LayoutDashboard, Search, Settings, Calendar, Clock } from "lucide-react";
import { cn } from "@/lib/utils";
import { AppState } from "@shared/schema";
import { Link } from "wouter";

interface BottomNavProps {
  currentView: AppState['currentView'];
  onNavigate: (view: AppState['currentView']) => void;
}

const navItems = [
  { view: 'home' as const, icon: Home, label: 'Home' },
  { view: 'dashboard' as const, icon: LayoutDashboard, label: 'Dashboard' },
  { view: 'search' as const, icon: Search, label: 'Search' },
  { view: 'settings' as const, icon: Settings, label: 'Settings' },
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
          href="/lifeline"
          className={cn(
            "flex flex-col items-center justify-center gap-1 py-2 transition-colors",
            "hover-elevate text-muted-foreground"
          )}
          data-testid="nav-lifeline"
        >
          <Clock className="w-5 h-5" />
          <span className="text-xs">Lifeline</span>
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
      </div>
    </nav>
  );
}
