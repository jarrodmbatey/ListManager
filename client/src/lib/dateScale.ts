export type Category = "lifeline" | "jobs" | "relationships" | "homes";

export interface TimelineEvent {
  id: string;
  category: Category;
  title: string;
  startDate: Date;
  endDate?: Date;
  description?: string;
  location?: string;
  notes?: string;
}

export interface TimelineConfig {
  birthDate: Date;
  presentDate: Date;
  tickIntervalYears: number;
  defaultVisibleCategories: Category[];
}

export const categoryColors: Record<Category, string> = {
  jobs: "hsl(210, 70%, 50%)",
  relationships: "hsl(15, 70%, 55%)",
  homes: "hsl(140, 50%, 45%)",
  lifeline: "hsl(var(--foreground))",
};

export const categoryLabels: Record<Category, string> = {
  jobs: "Jobs",
  relationships: "Relationships",
  homes: "Homes",
  lifeline: "LifeLine",
};

export function parseDate(dateStr: string | undefined): Date | null {
  if (!dateStr) return null;
  try {
    const date = new Date(dateStr);
    if (isNaN(date.getTime())) return null;
    return date;
  } catch {
    return null;
  }
}

export function dateToPosition(
  date: Date,
  birthDate: Date,
  presentDate: Date,
  canvasWidth: number
): number {
  const totalMs = presentDate.getTime() - birthDate.getTime();
  const dateMs = date.getTime() - birthDate.getTime();
  return (dateMs / totalMs) * canvasWidth;
}

export function positionToDate(
  x: number,
  birthDate: Date,
  presentDate: Date,
  canvasWidth: number
): Date {
  const totalMs = presentDate.getTime() - birthDate.getTime();
  const dateMs = (x / canvasWidth) * totalMs;
  return new Date(birthDate.getTime() + dateMs);
}

export function getYearFromDate(date: Date): number {
  return date.getFullYear();
}

export function generateTickMarks(
  birthDate: Date,
  presentDate: Date,
  intervalYears: number
): { year: number; position: number }[] {
  const startYear = Math.ceil(birthDate.getFullYear() / intervalYears) * intervalYears;
  const endYear = presentDate.getFullYear();
  const ticks: { year: number; position: number }[] = [];
  
  for (let year = startYear; year <= endYear; year += intervalYears) {
    const date = new Date(year, 0, 1);
    const totalMs = presentDate.getTime() - birthDate.getTime();
    const dateMs = date.getTime() - birthDate.getTime();
    const position = dateMs / totalMs;
    if (position >= 0 && position <= 1) {
      ticks.push({ year, position });
    }
  }
  
  return ticks;
}

export function formatDateRange(startDate: Date, endDate?: Date): string {
  const formatDate = (d: Date) => d.toLocaleDateString(undefined, { 
    year: 'numeric', 
    month: 'short' 
  });
  
  if (!endDate) {
    return `${formatDate(startDate)} – Present`;
  }
  return `${formatDate(startDate)} – ${formatDate(endDate)}`;
}

export function groupEventsByCategory(
  events: TimelineEvent[]
): Map<Category, TimelineEvent[]> {
  const grouped = new Map<Category, TimelineEvent[]>();
  
  for (const event of events) {
    const existing = grouped.get(event.category) || [];
    grouped.set(event.category, [...existing, event]);
  }
  
  return grouped;
}

export function detectOverlaps(
  events: TimelineEvent[]
): Map<string, number> {
  const sortedEvents = [...events].sort(
    (a, b) => a.startDate.getTime() - b.startDate.getTime()
  );
  
  const rows: { end: Date }[] = [];
  const eventRows = new Map<string, number>();
  
  for (const event of sortedEvents) {
    const endDate = event.endDate || new Date();
    let placed = false;
    
    for (let i = 0; i < rows.length; i++) {
      if (event.startDate >= rows[i].end) {
        rows[i].end = endDate;
        eventRows.set(event.id, i);
        placed = true;
        break;
      }
    }
    
    if (!placed) {
      eventRows.set(event.id, rows.length);
      rows.push({ end: endDate });
    }
  }
  
  return eventRows;
}
