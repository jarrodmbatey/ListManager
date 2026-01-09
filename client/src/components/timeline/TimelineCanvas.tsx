import { useRef, useMemo } from "react";
import { 
  TimelineEvent, 
  Category, 
  generateTickMarks, 
  detectOverlaps,
  categoryColors 
} from "@/lib/dateScale";
import { EventSegment } from "./EventSegment";

interface TimelineCanvasProps {
  events: TimelineEvent[];
  visibleCategories: Set<Category>;
  birthDate: Date;
  presentDate: Date;
  tickIntervalYears: number;
  zoom: number;
  onEventClick: (event: TimelineEvent, rect: DOMRect) => void;
  selectedEventId?: string;
}

const CATEGORY_ORDER: Category[] = ["lifeline", "jobs", "relationships", "homes"];
const ROW_HEIGHT = 48;
const SEGMENT_HEIGHT = 28;

export function TimelineCanvas({
  events,
  visibleCategories,
  birthDate,
  presentDate,
  tickIntervalYears,
  zoom,
  onEventClick,
  selectedEventId
}: TimelineCanvasProps) {
  const canvasRef = useRef<HTMLDivElement>(null);
  
  const ticks = useMemo(
    () => generateTickMarks(birthDate, presentDate, tickIntervalYears),
    [birthDate, presentDate, tickIntervalYears]
  );

  const visibleCategoriesArray = CATEGORY_ORDER.filter(c => visibleCategories.has(c));

  const eventsByCategory = useMemo(() => {
    const grouped = new Map<Category, TimelineEvent[]>();
    for (const cat of CATEGORY_ORDER) {
      grouped.set(cat, []);
    }
    for (const event of events) {
      if (visibleCategories.has(event.category)) {
        grouped.get(event.category)?.push(event);
      }
    }
    return grouped;
  }, [events, visibleCategories]);

  const overlapsByCategory = useMemo(() => {
    const overlaps = new Map<Category, Map<string, number>>();
    Array.from(eventsByCategory.entries()).forEach(([category, categoryEvents]) => {
      overlaps.set(category, detectOverlaps(categoryEvents));
    });
    return overlaps;
  }, [eventsByCategory]);

  const categoryRowCounts = useMemo(() => {
    const counts = new Map<Category, number>();
    Array.from(overlapsByCategory.entries()).forEach(([category, overlapsMap]) => {
      const values = Array.from(overlapsMap.values()) as number[];
      const maxRow = Math.max(0, ...values);
      counts.set(category, maxRow + 1);
    });
    return counts;
  }, [overlapsByCategory]);

  const getEventPosition = (event: TimelineEvent) => {
    const totalMs = presentDate.getTime() - birthDate.getTime();
    const startMs = event.startDate.getTime() - birthDate.getTime();
    const endMs = (event.endDate || presentDate).getTime() - birthDate.getTime();
    
    const left = (startMs / totalMs) * 100;
    const width = ((endMs - startMs) / totalMs) * 100;
    
    return { left, width };
  };

  const baseWidth = 100 * zoom;

  return (
    <div 
      ref={canvasRef}
      className="relative overflow-x-auto overflow-y-visible pb-4"
      data-testid="timeline-canvas"
    >
      <div 
        className="relative min-h-[200px]"
        style={{ width: `${baseWidth}%`, minWidth: '100%' }}
      >
        <div className="absolute inset-x-0 bottom-0 h-px bg-border" />
        
        <div className="absolute left-0 bottom-[-20px] text-xs text-muted-foreground font-medium">
          Birth
        </div>
        <div className="absolute right-0 bottom-[-20px] text-xs text-muted-foreground font-medium">
          Present
        </div>

        {ticks.map(({ year, position }) => (
          <div
            key={year}
            className="absolute bottom-0 flex flex-col items-center"
            style={{ left: `${position * 100}%`, transform: 'translateX(-50%)' }}
          >
            <div className="w-px h-3 bg-border/60" />
            <span className="text-[10px] text-muted-foreground mt-1">{year}</span>
          </div>
        ))}

        <div className="pb-8">
          {visibleCategoriesArray.map((category, catIndex) => {
            const categoryEvents = eventsByCategory.get(category) || [];
            const overlapsMap = overlapsByCategory.get(category) || new Map();
            const rowCount = categoryRowCounts.get(category) || 1;
            const sectionHeight = rowCount * (SEGMENT_HEIGHT + 4) + 16;
            
            const previousCategories = visibleCategoriesArray.slice(0, catIndex);
            const topOffset = previousCategories.reduce((acc, prevCat) => {
              const prevRowCount = categoryRowCounts.get(prevCat) || 1;
              return acc + prevRowCount * (SEGMENT_HEIGHT + 4) + 24;
            }, 0);

            return (
              <div
                key={category}
                className="relative transition-all duration-300"
                style={{ 
                  height: sectionHeight,
                  marginTop: catIndex === 0 ? 0 : 8
                }}
                data-testid={`category-row-${category}`}
              >
                <div 
                  className="absolute left-0 right-0 h-0.5 rounded-full opacity-30"
                  style={{ 
                    backgroundColor: categoryColors[category],
                    top: sectionHeight / 2 
                  }}
                />
                
                <div 
                  className="absolute -left-2 text-[10px] font-medium uppercase tracking-wider px-1 bg-background"
                  style={{ 
                    color: categoryColors[category],
                    top: 0,
                    writingMode: 'vertical-rl',
                    transform: 'rotate(180deg)'
                  }}
                >
                  {category}
                </div>

                {categoryEvents.map((event) => {
                  const { left, width } = getEventPosition(event);
                  const row = overlapsMap.get(event.id) || 0;
                  
                  return (
                    <EventSegment
                      key={event.id}
                      event={event}
                      left={left}
                      width={width}
                      row={row}
                      rowHeight={SEGMENT_HEIGHT}
                      onClick={onEventClick}
                      isSelected={event.id === selectedEventId}
                    />
                  );
                })}
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
}
