import { TimelineEvent, formatDateRange, categoryLabels, categoryColors } from "@/lib/dateScale";
import { X, MapPin, FileText } from "lucide-react";
import { cn } from "@/lib/utils";

interface EventPopoverProps {
  event: TimelineEvent;
  position: { x: number; y: number };
  onClose: () => void;
}

export function EventPopover({ event, position, onClose }: EventPopoverProps) {
  const handleBackdropClick = (e: React.MouseEvent) => {
    if (e.target === e.currentTarget) {
      onClose();
    }
  };

  return (
    <div 
      className="fixed inset-0 z-50" 
      onClick={handleBackdropClick}
      data-testid="event-popover-backdrop"
    >
      <div
        className={cn(
          "absolute bg-card border rounded-md shadow-lg p-4 min-w-[250px] max-w-[320px]",
          "animate-in fade-in-0 zoom-in-95"
        )}
        style={{
          left: Math.min(position.x, window.innerWidth - 340),
          top: Math.min(position.y + 10, window.innerHeight - 200),
        }}
        data-testid={`event-popover-${event.id}`}
      >
        <div className="flex items-start justify-between gap-2 mb-3">
          <div>
            <div 
              className="inline-flex items-center gap-1.5 text-xs font-medium px-2 py-0.5 rounded-full mb-1"
              style={{ 
                backgroundColor: `${categoryColors[event.category]}20`,
                color: categoryColors[event.category]
              }}
            >
              <span 
                className="w-2 h-2 rounded-full" 
                style={{ backgroundColor: categoryColors[event.category] }}
              />
              {categoryLabels[event.category]}
            </div>
            <h3 className="font-semibold text-sm">{event.title}</h3>
          </div>
          <button
            onClick={onClose}
            className="text-muted-foreground hover:text-foreground transition-colors p-1"
            data-testid="button-close-popover"
          >
            <X className="h-4 w-4" />
          </button>
        </div>
        
        <div className="text-xs text-muted-foreground mb-2">
          {formatDateRange(event.startDate, event.endDate)}
        </div>
        
        {event.description && (
          <p className="text-sm text-foreground/80 mb-2">{event.description}</p>
        )}
        
        {event.location && (
          <div className="flex items-center gap-1.5 text-xs text-muted-foreground mb-1">
            <MapPin className="h-3 w-3" />
            {event.location}
          </div>
        )}
        
        {event.notes && (
          <div className="flex items-start gap-1.5 text-xs text-muted-foreground mt-2 pt-2 border-t">
            <FileText className="h-3 w-3 mt-0.5 shrink-0" />
            <span className="italic">{event.notes}</span>
          </div>
        )}
      </div>
    </div>
  );
}
