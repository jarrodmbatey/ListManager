import { useState, useCallback, useMemo, useEffect } from "react";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Switch } from "@/components/ui/switch";
import { Badge } from "@/components/ui/badge";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogFooter,
} from "@/components/ui/dialog";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import {
  Plus,
  Clock,
  Edit2,
  Trash2,
  ChevronLeft,
  List,
  LayoutGrid,
  Settings2,
  Eye,
  EyeOff,
  GripVertical,
  Calendar as CalendarIcon,
} from "lucide-react";
import { useToast } from "@/hooks/use-toast";
import { useAuth } from "@/hooks/use-auth";
import { Link } from "wouter";
import {
  Timeline,
  TimelineItem,
  TimelineType,
  TimelinesState,
  createTimeline as createTimelineHelper,
  createTimelineItem,
  generateId,
  defaultBlockColors,
  BASE_LIFELINE_COLOR,
} from "@shared/schema";
import { parseDate, dateToPosition, generateTickMarks, formatDateRange } from "@/lib/dateScale";

const TIMELINES_STORAGE_KEY = "concurrent-list-manager-timelines";

const defaultTimelinesState: TimelinesState = {
  timelines: [],
  birthDate: undefined,
};

export default function TimelinesPage() {
  const { toast } = useToast();
  const { user } = useAuth();
  
  const [state, setState] = useState<TimelinesState>(() => {
    try {
      const stored = localStorage.getItem(TIMELINES_STORAGE_KEY);
      if (stored) {
        const parsed = JSON.parse(stored);
        // Ensure base lifeline exists
        const hasBaseLifeline = parsed.timelines?.some((t: Timeline) => t.isBaseLifeline);
        if (!hasBaseLifeline) {
          const baseLifeline = createTimelineHelper("Lifeline", "general", true, BASE_LIFELINE_COLOR);
          parsed.timelines = [baseLifeline, ...(parsed.timelines || [])];
        }
        return parsed;
      }
    } catch (e) {
      console.error("Failed to load timelines state:", e);
    }
    // Create default state with base lifeline
    const baseLifeline = createTimelineHelper("Lifeline", "general", true, BASE_LIFELINE_COLOR);
    return { ...defaultTimelinesState, timelines: [baseLifeline] };
  });

  const [selectedTimeline, setSelectedTimeline] = useState<Timeline | null>(null);
  const [viewMode, setViewMode] = useState<"visual" | "list">("visual");
  const [isCreateTimelineOpen, setIsCreateTimelineOpen] = useState(false);
  const [isCreateItemOpen, setIsCreateItemOpen] = useState(false);
  const [isEditItemOpen, setIsEditItemOpen] = useState(false);
  const [isEditTimelineOpen, setIsEditTimelineOpen] = useState(false);
  const [editingTimeline, setEditingTimeline] = useState<Timeline | null>(null);
  const [editingItem, setEditingItem] = useState<TimelineItem | null>(null);
  
  const [zoom, setZoom] = useState(1);
  
  const [newTimelineForm, setNewTimelineForm] = useState({
    name: "",
    type: "general" as TimelineType,
    color: defaultBlockColors[0],
  });
  
  const [itemForm, setItemForm] = useState({
    title: "",
    startDate: "",
    endDate: "",
    description: "",
    location: "",
    notes: "",
  });

  const birthDate = useMemo(() => {
    if (state.birthDate) {
      const parsed = new Date(state.birthDate);
      if (!isNaN(parsed.getTime())) return parsed;
    }
    if (user?.birthday) {
      const parsed = new Date(user.birthday);
      if (!isNaN(parsed.getTime())) return parsed;
    }
    return new Date(1990, 0, 1);
  }, [state.birthDate, user?.birthday]);

  const presentDate = useMemo(() => new Date(), []);

  // Save state to localStorage
  const saveState = useCallback((newState: TimelinesState) => {
    try {
      localStorage.setItem(TIMELINES_STORAGE_KEY, JSON.stringify(newState));
      setState(newState);
    } catch (e) {
      console.error("Failed to save timelines state:", e);
      toast({ title: "Error", description: "Failed to save changes", variant: "destructive" });
    }
  }, [toast]);

  // Sync user birthday
  useEffect(() => {
    if (user?.birthday && !state.birthDate) {
      saveState({ ...state, birthDate: user.birthday });
    }
  }, [user?.birthday, state, saveState]);

  // Timeline CRUD operations
  const handleCreateTimeline = () => {
    if (!newTimelineForm.name.trim()) return;
    
    const timeline = createTimelineHelper(
      newTimelineForm.name.trim(),
      newTimelineForm.type,
      false,
      newTimelineForm.color
    );
    timeline.order = state.timelines.length;
    
    saveState({ ...state, timelines: [...state.timelines, timeline] });
    setNewTimelineForm({ name: "", type: "general", color: defaultBlockColors[0] });
    setIsCreateTimelineOpen(false);
    toast({ title: "Timeline created" });
  };

  const handleDeleteTimeline = (timelineId: string) => {
    const timeline = state.timelines.find(t => t.id === timelineId);
    if (timeline?.isBaseLifeline) {
      toast({ title: "Cannot delete", description: "The base Lifeline cannot be deleted", variant: "destructive" });
      return;
    }
    
    const updatedTimelines = state.timelines.filter(t => t.id !== timelineId);
    saveState({ ...state, timelines: updatedTimelines });
    
    if (selectedTimeline?.id === timelineId) {
      setSelectedTimeline(null);
    }
    toast({ title: "Timeline deleted" });
  };

  const handleToggleVisibility = (timelineId: string) => {
    const updatedTimelines = state.timelines.map(t =>
      t.id === timelineId ? { ...t, isVisible: !t.isVisible } : t
    );
    saveState({ ...state, timelines: updatedTimelines });
  };

  const handleUpdateTimeline = () => {
    if (!editingTimeline) return;
    
    // Find the original timeline to check if it's base lifeline
    const original = state.timelines.find(t => t.id === editingTimeline.id);
    
    const updatedTimelines = state.timelines.map(t => {
      if (t.id !== editingTimeline.id) return t;
      
      // For base lifeline, preserve name and type, only allow color changes
      if (t.isBaseLifeline) {
        return {
          ...t,
          color: editingTimeline.color,
          updatedAt: new Date().toISOString(),
        };
      }
      
      return { ...editingTimeline, updatedAt: new Date().toISOString() };
    });
    
    saveState({ ...state, timelines: updatedTimelines });
    setIsEditTimelineOpen(false);
    setEditingTimeline(null);
    toast({ title: "Timeline updated" });
  };

  // Item CRUD operations
  const handleCreateItem = () => {
    if (!selectedTimeline || !itemForm.title.trim() || !itemForm.startDate) return;
    
    const item = createTimelineItem(
      selectedTimeline.id,
      itemForm.title.trim(),
      itemForm.startDate,
      itemForm.endDate || undefined
    );
    item.metadata = {
      description: itemForm.description || undefined,
      location: itemForm.location || undefined,
      notes: itemForm.notes || undefined,
    };
    
    const updatedTimelines = state.timelines.map(t =>
      t.id === selectedTimeline.id
        ? { ...t, items: [...t.items, item], updatedAt: new Date().toISOString() }
        : t
    );
    saveState({ ...state, timelines: updatedTimelines });
    
    // Update selected timeline reference
    const updated = updatedTimelines.find(t => t.id === selectedTimeline.id);
    if (updated) setSelectedTimeline(updated);
    
    resetItemForm();
    setIsCreateItemOpen(false);
    toast({ title: "Event added" });
  };

  const handleUpdateItem = () => {
    if (!selectedTimeline || !editingItem || !itemForm.title.trim() || !itemForm.startDate) return;
    
    const updatedItem: TimelineItem = {
      ...editingItem,
      title: itemForm.title.trim(),
      startDate: itemForm.startDate,
      endDate: itemForm.endDate || undefined,
      metadata: {
        description: itemForm.description || undefined,
        location: itemForm.location || undefined,
        notes: itemForm.notes || undefined,
      },
    };
    
    const updatedTimelines = state.timelines.map(t =>
      t.id === selectedTimeline.id
        ? {
            ...t,
            items: t.items.map(i => i.id === editingItem.id ? updatedItem : i),
            updatedAt: new Date().toISOString(),
          }
        : t
    );
    saveState({ ...state, timelines: updatedTimelines });
    
    const updated = updatedTimelines.find(t => t.id === selectedTimeline.id);
    if (updated) setSelectedTimeline(updated);
    
    resetItemForm();
    setIsEditItemOpen(false);
    setEditingItem(null);
    toast({ title: "Event updated" });
  };

  const handleDeleteItem = (itemId: string) => {
    if (!selectedTimeline) return;
    
    const updatedTimelines = state.timelines.map(t =>
      t.id === selectedTimeline.id
        ? { ...t, items: t.items.filter(i => i.id !== itemId), updatedAt: new Date().toISOString() }
        : t
    );
    saveState({ ...state, timelines: updatedTimelines });
    
    const updated = updatedTimelines.find(t => t.id === selectedTimeline.id);
    if (updated) setSelectedTimeline(updated);
    
    toast({ title: "Event deleted" });
  };

  const resetItemForm = () => {
    setItemForm({
      title: "",
      startDate: "",
      endDate: "",
      description: "",
      location: "",
      notes: "",
    });
  };

  const openEditItem = (item: TimelineItem) => {
    setEditingItem(item);
    setItemForm({
      title: item.title,
      startDate: item.startDate,
      endDate: item.endDate || "",
      description: item.metadata.description || "",
      location: item.metadata.location || "",
      notes: item.metadata.notes || "",
    });
    setIsEditItemOpen(true);
  };

  const openEditTimeline = (timeline: Timeline) => {
    setEditingTimeline({ ...timeline });
    setIsEditTimelineOpen(true);
  };

  // Get visible timelines for visualization
  const visibleTimelines = useMemo(() => 
    state.timelines.filter(t => t.isVisible).sort((a, b) => {
      // Base lifeline always first
      if (a.isBaseLifeline) return -1;
      if (b.isBaseLifeline) return 1;
      return a.order - b.order;
    }),
    [state.timelines]
  );

  // Generate tick marks for timeline axis
  const tickMarks = useMemo(() => 
    generateTickMarks(birthDate, presentDate, 5),
    [birthDate, presentDate]
  );

  const handleZoomIn = () => setZoom(z => Math.min(z + 0.5, 5));
  const handleZoomOut = () => setZoom(z => Math.max(z - 0.5, 0.5));

  // Render timeline visualization
  const renderTimelineVisualization = () => {
    const canvasWidth = 100 * zoom; // percentage-based width
    
    return (
      <div className="space-y-4">
        {/* Zoom controls */}
        <div className="flex items-center justify-end gap-2">
          <Button variant="outline" size="sm" onClick={handleZoomOut} disabled={zoom <= 0.5} data-testid="button-zoom-out">
            -
          </Button>
          <span className="text-sm min-w-[4ch] text-center">{Math.round(zoom * 100)}%</span>
          <Button variant="outline" size="sm" onClick={handleZoomIn} disabled={zoom >= 5} data-testid="button-zoom-in">
            +
          </Button>
        </div>

        {/* Timeline canvas */}
        <div className="overflow-x-auto border rounded-lg bg-muted/20 p-4">
          <div style={{ width: `${canvasWidth}%`, minWidth: '100%' }}>
            {/* Year axis */}
            <div className="relative h-8 border-b mb-4">
              <div className="absolute left-0 text-xs text-muted-foreground">Birth</div>
              <div className="absolute right-0 text-xs text-muted-foreground">Present</div>
              {tickMarks.map(tick => (
                <div
                  key={tick.year}
                  className="absolute top-0 h-full flex flex-col items-center"
                  style={{ left: `${tick.position * 100}%` }}
                >
                  <div className="w-px h-3 bg-border" />
                  <span className="text-xs text-muted-foreground mt-1">{tick.year}</span>
                </div>
              ))}
            </div>

            {/* Timeline rows */}
            {visibleTimelines.map((timeline, index) => (
              <div key={timeline.id} className="mb-6">
                {/* Timeline label */}
                <div className="flex items-center gap-2 mb-2">
                  <div
                    className="w-3 h-3 rounded-full"
                    style={{ backgroundColor: timeline.color }}
                  />
                  <span className="text-sm font-medium">{timeline.name}</span>
                  {timeline.isBaseLifeline && (
                    <Badge variant="secondary" className="text-xs">Base</Badge>
                  )}
                  <Badge variant="outline" className="text-xs capitalize">{timeline.type}</Badge>
                </div>

                {/* Timeline track - taller for planner type */}
                <div className={`relative bg-muted/30 rounded border ${timeline.type === 'planner' ? 'min-h-16' : 'h-12'}`}>
                  {/* Render items as bars or points */}
                  {timeline.items.map((item, itemIndex) => {
                    const startDate = parseDate(item.startDate);
                    if (!startDate) return null;
                    
                    const endDate = item.endDate ? parseDate(item.endDate) : null;
                    
                    // Calculate position as percentage (0-100)
                    const totalMs = presentDate.getTime() - birthDate.getTime();
                    const startMs = startDate.getTime() - birthDate.getTime();
                    const startPos = Math.max(0, Math.min(100, (startMs / totalMs) * 100));
                    
                    if (endDate || timeline.type === 'planner') {
                      // Render as bar (span) - use current date as end for planner items without end
                      const actualEndDate = endDate || presentDate;
                      const endMs = actualEndDate.getTime() - birthDate.getTime();
                      const endPos = Math.max(0, Math.min(100, (endMs / totalMs) * 100));
                      const width = Math.max(endPos - startPos, 0.5);
                      
                      // Planner-style: stacked rows for overlapping items
                      const row = timeline.type === 'planner' ? itemIndex % 3 : 0;
                      const topOffset = timeline.type === 'planner' ? 4 + row * 14 : 8;
                      const barHeight = timeline.type === 'planner' ? 12 : 32;
                      
                      return (
                        <div
                          key={item.id}
                          className="absolute rounded cursor-pointer hover:opacity-80 transition-opacity flex items-center px-1 overflow-hidden shadow-sm"
                          style={{
                            left: `${startPos}%`,
                            width: `${width}%`,
                            top: `${topOffset}px`,
                            height: `${barHeight}px`,
                            backgroundColor: timeline.color,
                            minWidth: '16px',
                          }}
                          onClick={() => {
                            setSelectedTimeline(timeline);
                            openEditItem(item);
                          }}
                          title={`${item.title}\n${formatDateRange(startDate, endDate || undefined)}${item.metadata.progress !== undefined ? `\nProgress: ${item.metadata.progress}%` : ''}`}
                          data-testid={`timeline-item-${item.id}`}
                        >
                          <span className="text-xs text-white truncate font-medium">
                            {item.title}
                          </span>
                          {/* Progress indicator for planner items */}
                          {timeline.type === 'planner' && item.metadata.progress !== undefined && (
                            <div
                              className="absolute bottom-0 left-0 h-1 bg-white/50 rounded-b"
                              style={{ width: `${item.metadata.progress}%` }}
                            />
                          )}
                        </div>
                      );
                    } else {
                      // Render as point (only for general timelines without end date)
                      return (
                        <div
                          key={item.id}
                          className="absolute top-1/2 -translate-y-1/2 w-4 h-4 rounded-full cursor-pointer hover:scale-125 transition-transform border-2 border-white shadow-sm"
                          style={{
                            left: `${startPos}%`,
                            backgroundColor: timeline.color,
                          }}
                          onClick={() => {
                            setSelectedTimeline(timeline);
                            openEditItem(item);
                          }}
                          title={`${item.title}\n${startDate.toLocaleDateString()}`}
                          data-testid={`timeline-item-${item.id}`}
                        />
                      );
                    }
                  })}
                </div>
              </div>
            ))}

            {visibleTimelines.length === 0 && (
              <div className="text-center py-8 text-muted-foreground">
                No visible timelines. Toggle some timelines to see them here.
              </div>
            )}
          </div>
        </div>
      </div>
    );
  };

  // Render timeline list view
  const renderTimelineList = () => (
    <div className="space-y-4">
      {state.timelines.map((timeline) => (
        <Card
          key={timeline.id}
          className="hover-elevate cursor-pointer"
          onClick={() => setSelectedTimeline(timeline)}
          data-testid={`timeline-card-${timeline.id}`}
        >
          <CardHeader className="pb-2">
            <div className="flex items-center justify-between gap-2">
              <div className="flex items-center gap-2 flex-1 min-w-0">
                <div
                  className="w-4 h-4 rounded-full flex-shrink-0"
                  style={{ backgroundColor: timeline.color }}
                />
                <CardTitle className="text-lg truncate">{timeline.name}</CardTitle>
                {timeline.isBaseLifeline && (
                  <Badge variant="secondary" className="flex-shrink-0">Base</Badge>
                )}
                <Badge variant="outline" className="flex-shrink-0 capitalize">{timeline.type}</Badge>
              </div>
              <div className="flex items-center gap-1 flex-shrink-0">
                <Button
                  variant="ghost"
                  size="icon"
                  onClick={(e) => {
                    e.stopPropagation();
                    handleToggleVisibility(timeline.id);
                  }}
                  data-testid={`button-toggle-visibility-${timeline.id}`}
                >
                  {timeline.isVisible ? <Eye className="h-4 w-4" /> : <EyeOff className="h-4 w-4" />}
                </Button>
                <Button
                  variant="ghost"
                  size="icon"
                  onClick={(e) => {
                    e.stopPropagation();
                    openEditTimeline(timeline);
                  }}
                  data-testid={`button-edit-timeline-${timeline.id}`}
                >
                  <Edit2 className="h-4 w-4" />
                </Button>
                {!timeline.isBaseLifeline && (
                  <Button
                    variant="ghost"
                    size="icon"
                    onClick={(e) => {
                      e.stopPropagation();
                      handleDeleteTimeline(timeline.id);
                    }}
                    data-testid={`button-delete-timeline-${timeline.id}`}
                  >
                    <Trash2 className="h-4 w-4 text-destructive" />
                  </Button>
                )}
              </div>
            </div>
          </CardHeader>
          <CardContent>
            <p className="text-sm text-muted-foreground">
              {timeline.items.length} {timeline.items.length === 1 ? "event" : "events"}
              {!timeline.isVisible && " • Hidden"}
            </p>
          </CardContent>
        </Card>
      ))}
    </div>
  );

  // Render selected timeline detail view
  const renderSelectedTimeline = () => {
    if (!selectedTimeline) return null;
    
    return (
      <div className="space-y-4">
        {/* Events list */}
        {selectedTimeline.items.length === 0 ? (
          <Card className="p-8 text-center">
            <CalendarIcon className="w-12 h-12 mx-auto text-muted-foreground mb-4" />
            <h3 className="text-lg font-medium mb-2">No events yet</h3>
            <p className="text-muted-foreground mb-4">Add events to this timeline</p>
            <Button onClick={() => setIsCreateItemOpen(true)} data-testid="button-add-first-event">
              <Plus className="h-4 w-4 mr-2" />
              Add Event
            </Button>
          </Card>
        ) : (
          <div className="space-y-2">
            {selectedTimeline.items
              .sort((a, b) => new Date(b.startDate).getTime() - new Date(a.startDate).getTime())
              .map((item) => {
                const startDate = parseDate(item.startDate);
                const endDate = item.endDate ? parseDate(item.endDate) : null;
                
                return (
                  <Card key={item.id} className="hover-elevate" data-testid={`event-card-${item.id}`}>
                    <CardContent className="py-3">
                      <div className="flex items-center justify-between gap-2">
                        <div className="flex-1 min-w-0">
                          <div className="flex items-center gap-2">
                            {endDate ? (
                              <div
                                className="w-8 h-2 rounded"
                                style={{ backgroundColor: selectedTimeline.color }}
                              />
                            ) : (
                              <div
                                className="w-3 h-3 rounded-full"
                                style={{ backgroundColor: selectedTimeline.color }}
                              />
                            )}
                            <span className="font-medium truncate">{item.title}</span>
                          </div>
                          <p className="text-xs text-muted-foreground mt-1">
                            {startDate && formatDateRange(startDate, endDate || undefined)}
                          </p>
                          {item.metadata.description && (
                            <p className="text-sm text-muted-foreground mt-1 line-clamp-2">
                              {item.metadata.description}
                            </p>
                          )}
                        </div>
                        <div className="flex items-center gap-1 flex-shrink-0">
                          <Button
                            variant="ghost"
                            size="icon"
                            onClick={() => openEditItem(item)}
                            data-testid={`button-edit-event-${item.id}`}
                          >
                            <Edit2 className="h-4 w-4" />
                          </Button>
                          <Button
                            variant="ghost"
                            size="icon"
                            onClick={() => handleDeleteItem(item.id)}
                            data-testid={`button-delete-event-${item.id}`}
                          >
                            <Trash2 className="h-4 w-4 text-destructive" />
                          </Button>
                        </div>
                      </div>
                    </CardContent>
                  </Card>
                );
              })}
          </div>
        )}
      </div>
    );
  };

  return (
    <div className="min-h-screen bg-background pb-20">
      {/* Header */}
      <header className="sticky top-0 z-40 border-b bg-background/95 backdrop-blur supports-[backdrop-filter]:bg-background/60">
        <div className="flex h-14 items-center justify-between gap-2 px-4">
          <div className="flex items-center gap-2">
            {selectedTimeline ? (
              <Button
                variant="ghost"
                size="icon"
                onClick={() => setSelectedTimeline(null)}
                data-testid="button-back"
              >
                <ChevronLeft className="h-4 w-4" />
              </Button>
            ) : (
              <Link href="/">
                <Button variant="ghost" size="icon" data-testid="button-lists">
                  <List className="h-4 w-4" />
                </Button>
              </Link>
            )}
            <Clock className="h-5 w-5 text-primary" />
            <h1 className="font-semibold truncate">
              {selectedTimeline ? selectedTimeline.name : "Timelines"}
            </h1>
            {selectedTimeline && (
              <Badge variant="outline" className="capitalize">{selectedTimeline.type}</Badge>
            )}
          </div>
          <div className="flex items-center gap-2">
            {!selectedTimeline && (
              <>
                <div className="hidden sm:flex border rounded-md">
                  <Button
                    variant={viewMode === "visual" ? "secondary" : "ghost"}
                    size="sm"
                    onClick={() => setViewMode("visual")}
                    className="rounded-r-none"
                    data-testid="button-view-visual"
                  >
                    <LayoutGrid className="h-4 w-4" />
                  </Button>
                  <Button
                    variant={viewMode === "list" ? "secondary" : "ghost"}
                    size="sm"
                    onClick={() => setViewMode("list")}
                    className="rounded-l-none"
                    data-testid="button-view-list"
                  >
                    <List className="h-4 w-4" />
                  </Button>
                </div>
                <Button onClick={() => setIsCreateTimelineOpen(true)} data-testid="button-create-timeline">
                  <Plus className="h-4 w-4 sm:mr-1" />
                  <span className="hidden sm:inline">New Timeline</span>
                </Button>
              </>
            )}
            {selectedTimeline && (
              <Button onClick={() => setIsCreateItemOpen(true)} data-testid="button-add-event">
                <Plus className="h-4 w-4 sm:mr-1" />
                <span className="hidden sm:inline">Add Event</span>
              </Button>
            )}
          </div>
        </div>
      </header>

      {/* Main content */}
      <div className="p-4">
        {selectedTimeline ? (
          renderSelectedTimeline()
        ) : viewMode === "visual" ? (
          renderTimelineVisualization()
        ) : (
          renderTimelineList()
        )}
      </div>

      {/* Bottom navigation */}
      <nav className="fixed bottom-0 left-0 right-0 border-t bg-background/95 backdrop-blur supports-[backdrop-filter]:bg-background/60">
        <div className="flex justify-around py-2">
          <Link href="/">
            <Button variant="ghost" className="flex-col h-auto py-2" data-testid="nav-lists">
              <List className="h-5 w-5" />
              <span className="text-xs mt-1">Lists</span>
            </Button>
          </Link>
          <Link href="/timelines">
            <Button variant="ghost" className="flex-col h-auto py-2 text-primary" data-testid="nav-timelines">
              <Clock className="h-5 w-5" />
              <span className="text-xs mt-1">Timelines</span>
            </Button>
          </Link>
          <Link href="/calendar">
            <Button variant="ghost" className="flex-col h-auto py-2" data-testid="nav-calendar">
              <CalendarIcon className="h-5 w-5" />
              <span className="text-xs mt-1">Calendar</span>
            </Button>
          </Link>
        </div>
      </nav>

      {/* Create Timeline Dialog */}
      <Dialog open={isCreateTimelineOpen} onOpenChange={setIsCreateTimelineOpen}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Create Timeline</DialogTitle>
          </DialogHeader>
          <div className="space-y-4 py-4">
            <div className="space-y-2">
              <Label htmlFor="timeline-name">Name</Label>
              <Input
                id="timeline-name"
                value={newTimelineForm.name}
                onChange={(e) => setNewTimelineForm({ ...newTimelineForm, name: e.target.value })}
                placeholder="My Timeline"
                data-testid="input-timeline-name"
              />
            </div>
            <div className="space-y-2">
              <Label htmlFor="timeline-type">Type</Label>
              <Select
                value={newTimelineForm.type}
                onValueChange={(v) => setNewTimelineForm({ ...newTimelineForm, type: v as TimelineType })}
              >
                <SelectTrigger data-testid="select-timeline-type">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="general">General</SelectItem>
                  <SelectItem value="planner">Planner</SelectItem>
                </SelectContent>
              </Select>
              <p className="text-xs text-muted-foreground">
                {newTimelineForm.type === "general"
                  ? "Free-form date-based events"
                  : "Task-oriented items with start/end dates (Gantt-style)"}
              </p>
            </div>
            <div className="space-y-2">
              <Label>Color</Label>
              <div className="flex flex-wrap gap-2">
                {defaultBlockColors.map((color) => (
                  <button
                    key={color}
                    className={`w-8 h-8 rounded-full border-2 ${
                      newTimelineForm.color === color ? "border-foreground" : "border-transparent"
                    }`}
                    style={{ backgroundColor: color }}
                    onClick={() => setNewTimelineForm({ ...newTimelineForm, color })}
                    data-testid={`color-${color}`}
                  />
                ))}
              </div>
            </div>
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => setIsCreateTimelineOpen(false)}>
              Cancel
            </Button>
            <Button
              onClick={handleCreateTimeline}
              disabled={!newTimelineForm.name.trim()}
              data-testid="button-confirm-create-timeline"
            >
              Create
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* Edit Timeline Dialog */}
      <Dialog open={isEditTimelineOpen} onOpenChange={setIsEditTimelineOpen}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Edit Timeline</DialogTitle>
          </DialogHeader>
          {editingTimeline && (
            <div className="space-y-4 py-4">
              <div className="space-y-2">
                <Label htmlFor="edit-timeline-name">Name</Label>
                <Input
                  id="edit-timeline-name"
                  value={editingTimeline.name}
                  onChange={(e) => setEditingTimeline({ ...editingTimeline, name: e.target.value })}
                  disabled={editingTimeline.isBaseLifeline}
                  data-testid="input-edit-timeline-name"
                />
                {editingTimeline.isBaseLifeline && (
                  <p className="text-xs text-muted-foreground">Base Lifeline name cannot be changed</p>
                )}
              </div>
              <div className="space-y-2">
                <Label>Color</Label>
                <div className="flex flex-wrap gap-2">
                  {defaultBlockColors.map((color) => (
                    <button
                      key={color}
                      className={`w-8 h-8 rounded-full border-2 ${
                        editingTimeline.color === color ? "border-foreground" : "border-transparent"
                      }`}
                      style={{ backgroundColor: color }}
                      onClick={() => setEditingTimeline({ ...editingTimeline, color })}
                      data-testid={`edit-color-${color}`}
                    />
                  ))}
                </div>
              </div>
            </div>
          )}
          <DialogFooter>
            <Button variant="outline" onClick={() => setIsEditTimelineOpen(false)}>
              Cancel
            </Button>
            <Button onClick={handleUpdateTimeline} data-testid="button-confirm-edit-timeline">
              Save
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* Create Item Dialog */}
      <Dialog open={isCreateItemOpen} onOpenChange={setIsCreateItemOpen}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Add Event</DialogTitle>
          </DialogHeader>
          <div className="space-y-4 py-4">
            <div className="space-y-2">
              <Label htmlFor="item-title">Title</Label>
              <Input
                id="item-title"
                value={itemForm.title}
                onChange={(e) => setItemForm({ ...itemForm, title: e.target.value })}
                placeholder="Event title"
                data-testid="input-item-title"
              />
            </div>
            <div className="grid grid-cols-2 gap-4">
              <div className="space-y-2">
                <Label htmlFor="item-start-date">Start Date</Label>
                <Input
                  id="item-start-date"
                  type="date"
                  value={itemForm.startDate}
                  onChange={(e) => setItemForm({ ...itemForm, startDate: e.target.value })}
                  data-testid="input-item-start-date"
                />
              </div>
              <div className="space-y-2">
                <Label htmlFor="item-end-date">End Date (optional)</Label>
                <Input
                  id="item-end-date"
                  type="date"
                  value={itemForm.endDate}
                  onChange={(e) => setItemForm({ ...itemForm, endDate: e.target.value })}
                  data-testid="input-item-end-date"
                />
              </div>
            </div>
            <div className="space-y-2">
              <Label htmlFor="item-description">Description</Label>
              <Textarea
                id="item-description"
                value={itemForm.description}
                onChange={(e) => setItemForm({ ...itemForm, description: e.target.value })}
                placeholder="Event description"
                data-testid="input-item-description"
              />
            </div>
            <div className="space-y-2">
              <Label htmlFor="item-location">Location</Label>
              <Input
                id="item-location"
                value={itemForm.location}
                onChange={(e) => setItemForm({ ...itemForm, location: e.target.value })}
                placeholder="Location"
                data-testid="input-item-location"
              />
            </div>
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => { resetItemForm(); setIsCreateItemOpen(false); }}>
              Cancel
            </Button>
            <Button
              onClick={handleCreateItem}
              disabled={!itemForm.title.trim() || !itemForm.startDate}
              data-testid="button-confirm-create-item"
            >
              Add Event
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* Edit Item Dialog */}
      <Dialog open={isEditItemOpen} onOpenChange={setIsEditItemOpen}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Edit Event</DialogTitle>
          </DialogHeader>
          <div className="space-y-4 py-4">
            <div className="space-y-2">
              <Label htmlFor="edit-item-title">Title</Label>
              <Input
                id="edit-item-title"
                value={itemForm.title}
                onChange={(e) => setItemForm({ ...itemForm, title: e.target.value })}
                placeholder="Event title"
                data-testid="input-edit-item-title"
              />
            </div>
            <div className="grid grid-cols-2 gap-4">
              <div className="space-y-2">
                <Label htmlFor="edit-item-start-date">Start Date</Label>
                <Input
                  id="edit-item-start-date"
                  type="date"
                  value={itemForm.startDate}
                  onChange={(e) => setItemForm({ ...itemForm, startDate: e.target.value })}
                  data-testid="input-edit-item-start-date"
                />
              </div>
              <div className="space-y-2">
                <Label htmlFor="edit-item-end-date">End Date (optional)</Label>
                <Input
                  id="edit-item-end-date"
                  type="date"
                  value={itemForm.endDate}
                  onChange={(e) => setItemForm({ ...itemForm, endDate: e.target.value })}
                  data-testid="input-edit-item-end-date"
                />
              </div>
            </div>
            <div className="space-y-2">
              <Label htmlFor="edit-item-description">Description</Label>
              <Textarea
                id="edit-item-description"
                value={itemForm.description}
                onChange={(e) => setItemForm({ ...itemForm, description: e.target.value })}
                placeholder="Event description"
                data-testid="input-edit-item-description"
              />
            </div>
            <div className="space-y-2">
              <Label htmlFor="edit-item-location">Location</Label>
              <Input
                id="edit-item-location"
                value={itemForm.location}
                onChange={(e) => setItemForm({ ...itemForm, location: e.target.value })}
                placeholder="Location"
                data-testid="input-edit-item-location"
              />
            </div>
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => { resetItemForm(); setIsEditItemOpen(false); setEditingItem(null); }}>
              Cancel
            </Button>
            <Button
              onClick={handleUpdateItem}
              disabled={!itemForm.title.trim() || !itemForm.startDate}
              data-testid="button-confirm-edit-item"
            >
              Save
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}
