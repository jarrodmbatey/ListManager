import { useState, useCallback, useMemo } from "react";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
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
  Home,
  Calendar,
  Clock,
  Edit2,
  Trash2,
  ChevronLeft,
  List,
  LayoutGrid,
  Settings2,
} from "lucide-react";
import { useToast } from "@/hooks/use-toast";
import { Link } from "wouter";
import {
  Block,
  Item,
  createBlock,
  generateId,
  defaultTimelineCategories,
} from "@shared/schema";
import { TimelineCanvas } from "@/components/timeline/TimelineCanvas";
import { CategoryToggles } from "@/components/timeline/CategoryToggles";
import { ZoomControls } from "@/components/timeline/ZoomControls";
import { EventPopover } from "@/components/timeline/EventPopover";
import { TimelineEvent, Category, categoryColors } from "@/lib/dateScale";

const STORAGE_KEY = "concurrent-list-manager-state";

interface TimelineEntry extends Item {
  metadata: {
    timelineUser?: string;
    timelineCategory?: string;
    timelineStartDate?: string;
    timelineEndDate?: string;
    description?: string;
    location?: string;
    notes?: string;
  };
}

const SAMPLE_EVENTS: TimelineEvent[] = [
  {
    id: "sample-1",
    category: "lifeline",
    title: "Life Journey",
    startDate: new Date(1990, 0, 1),
    endDate: undefined,
    description: "Main life timeline",
  },
  {
    id: "sample-2",
    category: "jobs",
    title: "First Job - Startup",
    startDate: new Date(2012, 5, 1),
    endDate: new Date(2015, 8, 30),
    description: "Software Developer",
    location: "San Francisco, CA",
  },
  {
    id: "sample-3",
    category: "jobs",
    title: "Tech Company",
    startDate: new Date(2015, 9, 1),
    endDate: undefined,
    description: "Senior Engineer",
    location: "New York, NY",
  },
  {
    id: "sample-4",
    category: "relationships",
    title: "Partner",
    startDate: new Date(2014, 2, 14),
    endDate: undefined,
    description: "Met at a conference",
  },
  {
    id: "sample-5",
    category: "homes",
    title: "College Dorm",
    startDate: new Date(2008, 8, 1),
    endDate: new Date(2012, 5, 15),
    location: "Boston, MA",
  },
  {
    id: "sample-6",
    category: "homes",
    title: "First Apartment",
    startDate: new Date(2012, 6, 1),
    endDate: new Date(2016, 3, 30),
    location: "San Francisco, CA",
  },
  {
    id: "sample-7",
    category: "homes",
    title: "Current Home",
    startDate: new Date(2016, 4, 1),
    endDate: undefined,
    location: "Brooklyn, NY",
  },
];

export default function LifelinePage() {
  const { toast } = useToast();
  const [blocks, setBlocks] = useState<Block[]>(() => {
    try {
      const stored = localStorage.getItem(STORAGE_KEY);
      if (stored) {
        const state = JSON.parse(stored);
        return (state.blocks || []).filter((b: Block) => b.type === "timeline");
      }
    } catch (e) {
      console.error("Failed to load state:", e);
    }
    return [];
  });

  const [selectedBlock, setSelectedBlock] = useState<Block | null>(null);
  const [viewMode, setViewMode] = useState<"visual" | "table">("visual");
  const [isCreateBlockOpen, setIsCreateBlockOpen] = useState(false);
  const [isCreateEntryOpen, setIsCreateEntryOpen] = useState(false);
  const [isEditEntryOpen, setIsEditEntryOpen] = useState(false);
  const [isConfigOpen, setIsConfigOpen] = useState(false);
  const [newBlockTitle, setNewBlockTitle] = useState("");
  const [editingEntry, setEditingEntry] = useState<TimelineEntry | null>(null);
  
  const [zoom, setZoom] = useState(1);
  const [visibleCategories, setVisibleCategories] = useState<Set<Category>>(
    () => new Set<Category>(["lifeline", "jobs", "relationships", "homes"])
  );
  const [selectedEvent, setSelectedEvent] = useState<TimelineEvent | null>(null);
  const [popoverPosition, setPopoverPosition] = useState({ x: 0, y: 0 });
  
  const [birthDate, setBirthDate] = useState(() => new Date(1990, 0, 1));
  const [tickInterval, setTickInterval] = useState(5);

  const [entryForm, setEntryForm] = useState({
    title: "",
    category: "jobs" as Category,
    startDate: "",
    endDate: "",
    description: "",
    location: "",
    notes: "",
  });

  const saveBlocks = useCallback((updatedBlocks: Block[]) => {
    try {
      const stored = localStorage.getItem(STORAGE_KEY);
      const state = stored ? JSON.parse(stored) : { blocks: [] };
      const otherBlocks = state.blocks.filter((b: Block) => b.type !== "timeline");
      state.blocks = [...otherBlocks, ...updatedBlocks];
      localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
      setBlocks(updatedBlocks);
    } catch (e) {
      console.error("Failed to save state:", e);
      toast({ title: "Error", description: "Failed to save changes", variant: "destructive" });
    }
  }, [toast]);

  const createTimeline = () => {
    if (!newBlockTitle.trim()) return;
    
    const block = createBlock(newBlockTitle.trim(), "timeline");
    const updatedBlocks = [...blocks, block];
    saveBlocks(updatedBlocks);
    setNewBlockTitle("");
    setIsCreateBlockOpen(false);
    setSelectedBlock(block);
    toast({ title: "Timeline created" });
  };

  const deleteTimeline = (blockId: string) => {
    const updatedBlocks = blocks.filter((b) => b.id !== blockId);
    saveBlocks(updatedBlocks);
    if (selectedBlock?.id === blockId) {
      setSelectedBlock(null);
    }
    toast({ title: "Timeline deleted" });
  };

  const getCategories = (): string[] => {
    if (!selectedBlock?.tableConfig?.timelineCategories) {
      return [...defaultTimelineCategories];
    }
    return selectedBlock.tableConfig.timelineCategories;
  };

  const openCreateEntry = () => {
    setEntryForm({
      title: "",
      category: "jobs",
      startDate: "",
      endDate: "",
      description: "",
      location: "",
      notes: "",
    });
    setIsCreateEntryOpen(true);
  };

  const openEditEntry = (entry: TimelineEntry) => {
    setEditingEntry(entry);
    setEntryForm({
      title: entry.metadata.timelineUser || entry.content,
      category: (entry.metadata.timelineCategory as Category) || "jobs",
      startDate: entry.metadata.timelineStartDate || "",
      endDate: entry.metadata.timelineEndDate || "",
      description: entry.metadata.description || "",
      location: entry.metadata.location || "",
      notes: entry.metadata.notes || "",
    });
    setIsEditEntryOpen(true);
  };

  const saveEntry = (isEdit: boolean) => {
    if (!selectedBlock) return;
    if (!entryForm.title.trim() || !entryForm.startDate) {
      toast({ title: "Please fill in required fields", variant: "destructive" });
      return;
    }

    let updatedItems: Item[];
    
    if (isEdit && editingEntry) {
      updatedItems = selectedBlock.items.map((item) =>
        item.id === editingEntry.id
          ? {
              ...item,
              content: entryForm.title,
              metadata: {
                ...item.metadata,
                timelineUser: entryForm.title,
                timelineCategory: entryForm.category,
                timelineStartDate: entryForm.startDate,
                timelineEndDate: entryForm.endDate || undefined,
                description: entryForm.description || undefined,
                location: entryForm.location || undefined,
                notes: entryForm.notes || undefined,
              },
            }
          : item
      );
    } else {
      const newEntry: Item = {
        id: generateId(),
        content: entryForm.title,
        level: 0,
        sublists: [],
        metadata: {
          timelineUser: entryForm.title,
          timelineCategory: entryForm.category,
          timelineStartDate: entryForm.startDate,
          timelineEndDate: entryForm.endDate || undefined,
          description: entryForm.description || undefined,
          location: entryForm.location || undefined,
          notes: entryForm.notes || undefined,
        },
      };
      updatedItems = [...selectedBlock.items, newEntry];
    }

    const updatedBlock = {
      ...selectedBlock,
      items: updatedItems,
      updatedAt: new Date().toISOString(),
    };

    const updatedBlocks = blocks.map((b) => (b.id === selectedBlock.id ? updatedBlock : b));
    saveBlocks(updatedBlocks);
    setSelectedBlock(updatedBlock);
    setIsCreateEntryOpen(false);
    setIsEditEntryOpen(false);
    setEditingEntry(null);
    toast({ title: isEdit ? "Entry updated" : "Entry added" });
  };

  const deleteEntry = (entryId: string) => {
    if (!selectedBlock) return;
    
    const updatedItems = selectedBlock.items.filter((item) => item.id !== entryId);
    const updatedBlock = {
      ...selectedBlock,
      items: updatedItems,
      updatedAt: new Date().toISOString(),
    };

    const updatedBlocks = blocks.map((b) => (b.id === selectedBlock.id ? updatedBlock : b));
    saveBlocks(updatedBlocks);
    setSelectedBlock(updatedBlock);
    toast({ title: "Entry deleted" });
  };

  const timelineEvents = useMemo((): TimelineEvent[] => {
    if (!selectedBlock) return SAMPLE_EVENTS;
    
    return selectedBlock.items.map((item): TimelineEvent => {
      const cat = item.metadata.timelineCategory?.toLowerCase() || "lifeline";
      const category: Category = ["jobs", "relationships", "homes", "lifeline"].includes(cat) 
        ? cat as Category 
        : "lifeline";
      
      return {
        id: item.id,
        category,
        title: item.metadata.timelineUser || item.content,
        startDate: new Date(item.metadata.timelineStartDate || Date.now()),
        endDate: item.metadata.timelineEndDate ? new Date(item.metadata.timelineEndDate) : undefined,
        description: item.metadata.description,
        location: item.metadata.location,
        notes: item.metadata.notes,
      };
    });
  }, [selectedBlock]);

  const handleEventClick = (event: TimelineEvent, rect: DOMRect) => {
    setSelectedEvent(event);
    setPopoverPosition({ x: rect.left, y: rect.bottom });
  };

  const toggleCategory = (category: Category) => {
    const newVisible = new Set(visibleCategories);
    if (newVisible.has(category)) {
      newVisible.delete(category);
    } else {
      newVisible.add(category);
    }
    setVisibleCategories(newVisible);
  };

  const handleZoomIn = () => setZoom((z) => Math.min(z + 0.5, 5));
  const handleZoomOut = () => setZoom((z) => Math.max(z - 0.5, 1));
  const handleZoomReset = () => setZoom(1);

  const formatDate = (dateStr?: string) => {
    if (!dateStr) return "-";
    try {
      return new Date(dateStr).toLocaleDateString();
    } catch {
      return dateStr;
    }
  };

  const allCategories: Category[] = ["lifeline", "jobs", "relationships", "homes"];

  return (
    <div className="min-h-screen bg-background pb-20">
      <header className="sticky top-0 z-40 border-b bg-background/95 backdrop-blur supports-[backdrop-filter]:bg-background/60">
        <div className="flex h-14 items-center justify-between gap-2 px-4">
          <div className="flex items-center gap-2">
            {selectedBlock ? (
              <Button variant="ghost" size="icon" onClick={() => setSelectedBlock(null)} data-testid="button-back">
                <ChevronLeft className="h-4 w-4" />
              </Button>
            ) : (
              <Link href="/">
                <Button variant="ghost" size="icon" data-testid="button-home">
                  <Home className="h-4 w-4" />
                </Button>
              </Link>
            )}
            <Clock className="h-5 w-5 text-primary" />
            <h1 className="font-semibold truncate">
              {selectedBlock ? selectedBlock.title : "Lifeline"}
            </h1>
          </div>
          <div className="flex items-center gap-2">
            {selectedBlock && (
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
                    variant={viewMode === "table" ? "secondary" : "ghost"}
                    size="sm"
                    onClick={() => setViewMode("table")}
                    className="rounded-l-none"
                    data-testid="button-view-table"
                  >
                    <List className="h-4 w-4" />
                  </Button>
                </div>
                <Button variant="outline" size="icon" onClick={() => setIsConfigOpen(true)} data-testid="button-config">
                  <Settings2 className="h-4 w-4" />
                </Button>
                <Button onClick={openCreateEntry} data-testid="button-add-entry">
                  <Plus className="h-4 w-4 sm:mr-1" />
                  <span className="hidden sm:inline">Add Event</span>
                </Button>
              </>
            )}
            {!selectedBlock && (
              <Button onClick={() => setIsCreateBlockOpen(true)} data-testid="button-create-timeline">
                <Plus className="h-4 w-4 mr-1" />
                New Timeline
              </Button>
            )}
          </div>
        </div>
      </header>

      <div className="p-4">
        {selectedBlock ? (
          viewMode === "visual" ? (
            <div className="space-y-4">
              <div className="sticky top-14 z-30 bg-background/95 backdrop-blur py-3 -mx-4 px-4 border-b">
                <div className="flex flex-wrap items-center justify-between gap-4">
                  <CategoryToggles
                    categories={allCategories}
                    visibleCategories={visibleCategories}
                    onToggle={toggleCategory}
                  />
                  <ZoomControls
                    zoom={zoom}
                    onZoomIn={handleZoomIn}
                    onZoomOut={handleZoomOut}
                    onReset={handleZoomReset}
                  />
                </div>
              </div>
              
              <Card>
                <CardContent className="pt-6 pb-10 overflow-hidden">
                  <TimelineCanvas
                    events={timelineEvents}
                    visibleCategories={visibleCategories}
                    birthDate={birthDate}
                    presentDate={new Date()}
                    tickIntervalYears={tickInterval}
                    zoom={zoom}
                    onEventClick={handleEventClick}
                    selectedEventId={selectedEvent?.id}
                  />
                </CardContent>
              </Card>

              {timelineEvents.length === 0 && (
                <div className="text-center py-12 text-muted-foreground">
                  <Clock className="h-12 w-12 mx-auto mb-4 opacity-50" />
                  <p>No events yet. Click "Add Event" to create your first life event.</p>
                </div>
              )}
            </div>
          ) : (
            <Card>
              <CardContent className="p-0">
                <div className="overflow-x-auto">
                  <table className="w-full">
                    <thead>
                      <tr className="border-b">
                        <th className="text-left p-3 font-medium">Title</th>
                        <th className="text-left p-3 font-medium">Category</th>
                        <th className="text-left p-3 font-medium">Start</th>
                        <th className="text-left p-3 font-medium">End</th>
                        <th className="w-20 p-3"></th>
                      </tr>
                    </thead>
                    <tbody>
                      {selectedBlock.items.length === 0 ? (
                        <tr>
                          <td colSpan={5} className="text-center text-muted-foreground py-8">
                            No entries yet. Click "Add Event" to create one.
                          </td>
                        </tr>
                      ) : (
                        selectedBlock.items.map((item) => (
                          <tr key={item.id} className="border-b" data-testid={`timeline-row-${item.id}`}>
                            <td className="p-3 font-medium">
                              {item.metadata.timelineUser || item.content}
                            </td>
                            <td className="p-3">
                              <span 
                                className="inline-flex items-center gap-1.5 px-2 py-0.5 rounded-full text-xs font-medium"
                                style={{
                                  backgroundColor: `${categoryColors[(item.metadata.timelineCategory?.toLowerCase() as Category) || "lifeline"]}20`,
                                  color: categoryColors[(item.metadata.timelineCategory?.toLowerCase() as Category) || "lifeline"]
                                }}
                              >
                                <span 
                                  className="w-2 h-2 rounded-full"
                                  style={{ backgroundColor: categoryColors[(item.metadata.timelineCategory?.toLowerCase() as Category) || "lifeline"] }}
                                />
                                {item.metadata.timelineCategory || "LifeLine"}
                              </span>
                            </td>
                            <td className="p-3 text-sm">{formatDate(item.metadata.timelineStartDate)}</td>
                            <td className="p-3 text-sm">{formatDate(item.metadata.timelineEndDate)}</td>
                            <td className="p-3">
                              <div className="flex items-center gap-1">
                                <Button
                                  variant="ghost"
                                  size="icon"
                                  onClick={() => openEditEntry(item as TimelineEntry)}
                                  data-testid={`button-edit-entry-${item.id}`}
                                >
                                  <Edit2 className="h-4 w-4" />
                                </Button>
                                <Button
                                  variant="ghost"
                                  size="icon"
                                  onClick={() => deleteEntry(item.id)}
                                  data-testid={`button-delete-entry-${item.id}`}
                                >
                                  <Trash2 className="h-4 w-4 text-destructive" />
                                </Button>
                              </div>
                            </td>
                          </tr>
                        ))
                      )}
                    </tbody>
                  </table>
                </div>
              </CardContent>
            </Card>
          )
        ) : (
          <div className="space-y-4">
            {blocks.length === 0 ? (
              <Card>
                <CardContent className="py-12 text-center">
                  <Clock className="h-12 w-12 mx-auto mb-4 text-muted-foreground" />
                  <h2 className="text-lg font-medium mb-2">No Timelines Yet</h2>
                  <p className="text-muted-foreground mb-4">
                    Create a timeline to visualize life events like jobs, homes, and relationships.
                  </p>
                  <Button onClick={() => setIsCreateBlockOpen(true)} data-testid="button-create-first-timeline">
                    <Plus className="h-4 w-4 mr-1" />
                    Create Timeline
                  </Button>
                </CardContent>
              </Card>
            ) : (
              <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
                {blocks.map((block) => (
                  <Card
                    key={block.id}
                    className="hover-elevate cursor-pointer"
                    style={{ borderLeftColor: block.borderColor, borderLeftWidth: 4 }}
                    onClick={() => setSelectedBlock(block)}
                    data-testid={`timeline-card-${block.id}`}
                  >
                    <CardHeader className="pb-2">
                      <CardTitle className="text-lg flex items-center justify-between gap-2">
                        <span className="truncate">{block.title}</span>
                        <Button
                          variant="ghost"
                          size="icon"
                          onClick={(e) => {
                            e.stopPropagation();
                            deleteTimeline(block.id);
                          }}
                          data-testid={`button-delete-timeline-${block.id}`}
                        >
                          <Trash2 className="h-4 w-4 text-destructive" />
                        </Button>
                      </CardTitle>
                    </CardHeader>
                    <CardContent>
                      <p className="text-sm text-muted-foreground">
                        {block.items.length} {block.items.length === 1 ? "event" : "events"}
                      </p>
                    </CardContent>
                  </Card>
                ))}
              </div>
            )}
          </div>
        )}
      </div>

      <nav className="fixed bottom-0 left-0 right-0 border-t bg-background/95 backdrop-blur supports-[backdrop-filter]:bg-background/60">
        <div className="flex justify-around py-2">
          <Link href="/">
            <Button variant="ghost" className="flex-col h-auto py-2" data-testid="nav-home">
              <Home className="h-5 w-5" />
              <span className="text-xs mt-1">Home</span>
            </Button>
          </Link>
          <Link href="/lifeline">
            <Button variant="ghost" className="flex-col h-auto py-2 text-primary" data-testid="nav-lifeline">
              <Clock className="h-5 w-5" />
              <span className="text-xs mt-1">Lifeline</span>
            </Button>
          </Link>
          <Link href="/calendar">
            <Button variant="ghost" className="flex-col h-auto py-2" data-testid="nav-calendar">
              <Calendar className="h-5 w-5" />
              <span className="text-xs mt-1">Calendar</span>
            </Button>
          </Link>
        </div>
      </nav>

      {selectedEvent && (
        <EventPopover
          event={selectedEvent}
          position={popoverPosition}
          onClose={() => setSelectedEvent(null)}
        />
      )}

      <Dialog open={isCreateBlockOpen} onOpenChange={setIsCreateBlockOpen}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Create Timeline</DialogTitle>
          </DialogHeader>
          <div className="space-y-4 py-4">
            <div className="space-y-2">
              <Label htmlFor="timeline-title">Title</Label>
              <Input
                id="timeline-title"
                value={newBlockTitle}
                onChange={(e) => setNewBlockTitle(e.target.value)}
                placeholder="My Life Timeline"
                onKeyDown={(e) => e.key === "Enter" && createTimeline()}
                data-testid="input-timeline-title"
              />
            </div>
          </div>
          <DialogFooter>
            <Button onClick={createTimeline} disabled={!newBlockTitle.trim()} data-testid="button-confirm-create">
              Create
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      <Dialog open={isCreateEntryOpen || isEditEntryOpen} onOpenChange={(open) => {
        if (!open) {
          setIsCreateEntryOpen(false);
          setIsEditEntryOpen(false);
          setEditingEntry(null);
        }
      }}>
        <DialogContent className="max-w-md">
          <DialogHeader>
            <DialogTitle>{isEditEntryOpen ? "Edit Event" : "Add Event"}</DialogTitle>
          </DialogHeader>
          <div className="space-y-4 py-4">
            <div className="space-y-2">
              <Label htmlFor="entry-title">Title</Label>
              <Input
                id="entry-title"
                value={entryForm.title}
                onChange={(e) => setEntryForm({ ...entryForm, title: e.target.value })}
                placeholder="Event title"
                data-testid="input-entry-title"
              />
            </div>
            <div className="space-y-2">
              <Label htmlFor="entry-category">Category</Label>
              <Select
                value={entryForm.category}
                onValueChange={(value) => setEntryForm({ ...entryForm, category: value as Category })}
              >
                <SelectTrigger data-testid="select-entry-category">
                  <SelectValue placeholder="Select category" />
                </SelectTrigger>
                <SelectContent>
                  {allCategories.map((cat) => (
                    <SelectItem key={cat} value={cat}>
                      <div className="flex items-center gap-2">
                        <span 
                          className="w-2 h-2 rounded-full"
                          style={{ backgroundColor: categoryColors[cat] }}
                        />
                        {cat.charAt(0).toUpperCase() + cat.slice(1)}
                      </div>
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
            <div className="grid grid-cols-2 gap-4">
              <div className="space-y-2">
                <Label htmlFor="entry-start">Start Date</Label>
                <Input
                  id="entry-start"
                  type="date"
                  value={entryForm.startDate}
                  onChange={(e) => setEntryForm({ ...entryForm, startDate: e.target.value })}
                  data-testid="input-entry-start"
                />
              </div>
              <div className="space-y-2">
                <Label htmlFor="entry-end">End Date</Label>
                <Input
                  id="entry-end"
                  type="date"
                  value={entryForm.endDate}
                  onChange={(e) => setEntryForm({ ...entryForm, endDate: e.target.value })}
                  data-testid="input-entry-end"
                />
              </div>
            </div>
            <div className="space-y-2">
              <Label htmlFor="entry-description">Description</Label>
              <Input
                id="entry-description"
                value={entryForm.description}
                onChange={(e) => setEntryForm({ ...entryForm, description: e.target.value })}
                placeholder="Brief description"
                data-testid="input-entry-description"
              />
            </div>
            <div className="space-y-2">
              <Label htmlFor="entry-location">Location</Label>
              <Input
                id="entry-location"
                value={entryForm.location}
                onChange={(e) => setEntryForm({ ...entryForm, location: e.target.value })}
                placeholder="City, State"
                data-testid="input-entry-location"
              />
            </div>
            <div className="space-y-2">
              <Label htmlFor="entry-notes">Notes</Label>
              <Textarea
                id="entry-notes"
                value={entryForm.notes}
                onChange={(e) => setEntryForm({ ...entryForm, notes: e.target.value })}
                placeholder="Additional notes..."
                className="resize-none"
                rows={2}
                data-testid="input-entry-notes"
              />
            </div>
          </div>
          <DialogFooter>
            <Button onClick={() => saveEntry(isEditEntryOpen)} data-testid="button-save-entry">
              {isEditEntryOpen ? "Save Changes" : "Add Event"}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      <Dialog open={isConfigOpen} onOpenChange={setIsConfigOpen}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Timeline Settings</DialogTitle>
          </DialogHeader>
          <div className="space-y-4 py-4">
            <div className="space-y-2">
              <Label htmlFor="birth-date">Birth Date (Timeline Start)</Label>
              <Input
                id="birth-date"
                type="date"
                value={birthDate.toISOString().split('T')[0]}
                onChange={(e) => setBirthDate(new Date(e.target.value))}
                data-testid="input-birth-date"
              />
            </div>
            <div className="space-y-2">
              <Label htmlFor="tick-interval">Tick Interval (Years)</Label>
              <Select
                value={String(tickInterval)}
                onValueChange={(value) => setTickInterval(Number(value))}
              >
                <SelectTrigger data-testid="select-tick-interval">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="1">Every year</SelectItem>
                  <SelectItem value="2">Every 2 years</SelectItem>
                  <SelectItem value="5">Every 5 years</SelectItem>
                  <SelectItem value="10">Every 10 years</SelectItem>
                </SelectContent>
              </Select>
            </div>
          </div>
          <DialogFooter>
            <Button onClick={() => setIsConfigOpen(false)} data-testid="button-close-config">
              Done
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}
