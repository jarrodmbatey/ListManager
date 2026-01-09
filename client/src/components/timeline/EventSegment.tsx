import { TimelineEvent, categoryColors } from "@/lib/dateScale";
import { cn } from "@/lib/utils";

interface EventSegmentProps {
  event: TimelineEvent;
  left: number;
  width: number;
  row: number;
  rowHeight: number;
  onClick: (event: TimelineEvent, rect: DOMRect) => void;
  isSelected?: boolean;
}

export function EventSegment({ 
  event, 
  left, 
  width, 
  row, 
  rowHeight, 
  onClick,
  isSelected 
}: EventSegmentProps) {
  const segmentHeight = 24;
  const top = row * (segmentHeight + 4) + 4;
  
  const handleClick = (e: React.MouseEvent<HTMLDivElement>) => {
    const rect = e.currentTarget.getBoundingClientRect();
    onClick(event, rect);
  };

  const handleKeyDown = (e: React.KeyboardEvent) => {
    if (e.key === 'Enter' || e.key === ' ') {
      e.preventDefault();
      const rect = (e.target as HTMLElement).getBoundingClientRect();
      onClick(event, rect);
    }
  };

  return (
    <div
      role="button"
      tabIndex={0}
      className={cn(
        "absolute cursor-pointer transition-all duration-150",
        "rounded-full shadow-sm",
        "focus:outline-none focus:ring-2 focus:ring-primary focus:ring-offset-1",
        "hover:shadow-md hover:brightness-110",
        isSelected && "ring-2 ring-primary shadow-md"
      )}
      style={{
        left: `${left}%`,
        width: `${Math.max(width, 0.5)}%`,
        top,
        height: segmentHeight,
        backgroundColor: categoryColors[event.category],
        opacity: 0.9,
      }}
      onClick={handleClick}
      onKeyDown={handleKeyDown}
      data-testid={`event-segment-${event.id}`}
      aria-label={`${event.title}, ${event.category}`}
    >
      <div 
        className="px-2 h-full flex items-center overflow-hidden"
        style={{ minWidth: 0 }}
      >
        <span 
          className="text-xs font-medium text-white truncate drop-shadow-sm"
          style={{ textShadow: '0 1px 2px rgba(0,0,0,0.3)' }}
        >
          {width > 8 ? event.title : ''}
        </span>
      </div>
    </div>
  );
}
