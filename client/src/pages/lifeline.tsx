import { useState, useCallback, useMemo } from "react";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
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
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import {
  Plus,
  Home,
  Calendar,
  Clock,
  Edit2,
  Trash2,
  User,
  Tag,
  ChevronLeft,
} from "lucide-react";
import { useToast } from "@/hooks/use-toast";
import { Link } from "wouter";
import {
  Block,
  Item,
  createBlock,
  createItem,
  generateId,
  defaultTimelineCategories,
} from "@shared/schema";

const STORAGE_KEY = "concurrent-list-manager-state";

interface TimelineEntry extends Item {
  metadata: {
    timelineUser?: string;
    timelineCategory?: string;
    timelineStartDate?: string;
    timelineEndDate?: string;
  };
}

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
  const [isCreateBlockOpen, setIsCreateBlockOpen] = useState(false);
  const [isCreateEntryOpen, setIsCreateEntryOpen] = useState(false);
  const [isEditEntryOpen, setIsEditEntryOpen] = useState(false);
  const [isAddCategoryOpen, setIsAddCategoryOpen] = useState(false);
  const [newBlockTitle, setNewBlockTitle] = useState("");
  const [newCategoryName, setNewCategoryName] = useState("");
  const [editingEntry, setEditingEntry] = useState<TimelineEntry | null>(null);
  
  const [entryForm, setEntryForm] = useState({
    user: "",
    category: "",
    startDate: "",
    endDate: "",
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

  const addCategory = () => {
    if (!selectedBlock || !newCategoryName.trim()) return;
    
    const categories = getCategories();
    if (categories.includes(newCategoryName.trim())) {
      toast({ title: "Category already exists", variant: "destructive" });
      return;
    }
    
    const existingConfig = selectedBlock.tableConfig || {};
    const updatedBlock = {
      ...selectedBlock,
      tableConfig: {
        ...existingConfig,
        timelineCategories: [...categories, newCategoryName.trim()],
      },
      updatedAt: new Date().toISOString(),
    };
    
    const updatedBlocks = blocks.map((b) => (b.id === selectedBlock.id ? updatedBlock : b));
    saveBlocks(updatedBlocks);
    setSelectedBlock(updatedBlock);
    setNewCategoryName("");
    setIsAddCategoryOpen(false);
    toast({ title: "Category added" });
  };

  const openCreateEntry = () => {
    setEntryForm({
      user: "",
      category: getCategories()[0] || "",
      startDate: "",
      endDate: "",
    });
    setIsCreateEntryOpen(true);
  };

  const openEditEntry = (entry: TimelineEntry) => {
    setEditingEntry(entry);
    setEntryForm({
      user: entry.metadata.timelineUser || "",
      category: entry.metadata.timelineCategory || "",
      startDate: entry.metadata.timelineStartDate || "",
      endDate: entry.metadata.timelineEndDate || "",
    });
    setIsEditEntryOpen(true);
  };

  const saveEntry = (isEdit: boolean) => {
    if (!selectedBlock) return;
    if (!entryForm.user.trim() || !entryForm.category || !entryForm.startDate) {
      toast({ title: "Please fill in required fields", variant: "destructive" });
      return;
    }

    let updatedItems: Item[];
    
    if (isEdit && editingEntry) {
      updatedItems = selectedBlock.items.map((item) =>
        item.id === editingEntry.id
          ? {
              ...item,
              content: entryForm.user,
              metadata: {
                ...item.metadata,
                timelineUser: entryForm.user,
                timelineCategory: entryForm.category,
                timelineStartDate: entryForm.startDate,
                timelineEndDate: entryForm.endDate || undefined,
              },
            }
          : item
      );
    } else {
      const newEntry: Item = {
        id: generateId(),
        content: entryForm.user,
        level: 0,
        sublists: [],
        metadata: {
          timelineUser: entryForm.user,
          timelineCategory: entryForm.category,
          timelineStartDate: entryForm.startDate,
          timelineEndDate: entryForm.endDate || undefined,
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

  const formatDate = (dateStr?: string) => {
    if (!dateStr) return "-";
    try {
      return new Date(dateStr).toLocaleDateString();
    } catch {
      return dateStr;
    }
  };

  return (
    <div className="min-h-screen bg-background">
      <header className="sticky top-0 z-40 border-b bg-background/95 backdrop-blur supports-[backdrop-filter]:bg-background/60">
        <div className="flex h-14 items-center justify-between gap-4 px-4">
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
            <h1 className="font-semibold">
              {selectedBlock ? selectedBlock.title : "Lifeline"}
            </h1>
          </div>
          <div className="flex items-center gap-2">
            {selectedBlock ? (
              <>
                <Button variant="outline" size="sm" onClick={() => setIsAddCategoryOpen(true)} data-testid="button-add-category">
                  <Tag className="h-4 w-4 mr-1" />
                  Add Category
                </Button>
                <Button onClick={openCreateEntry} data-testid="button-add-entry">
                  <Plus className="h-4 w-4 mr-1" />
                  Add Entry
                </Button>
              </>
            ) : (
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
          <Card>
            <CardContent className="p-0">
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead>User</TableHead>
                    <TableHead>Category</TableHead>
                    <TableHead>Start Date</TableHead>
                    <TableHead>End Date</TableHead>
                    <TableHead className="w-20">Actions</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {selectedBlock.items.length === 0 ? (
                    <TableRow>
                      <TableCell colSpan={5} className="text-center text-muted-foreground py-8">
                        No entries yet. Click "Add Entry" to create one.
                      </TableCell>
                    </TableRow>
                  ) : (
                    selectedBlock.items.map((item) => (
                      <TableRow key={item.id} data-testid={`timeline-row-${item.id}`}>
                        <TableCell className="font-medium">
                          <div className="flex items-center gap-2">
                            <User className="h-4 w-4 text-muted-foreground" />
                            {item.metadata.timelineUser || item.content}
                          </div>
                        </TableCell>
                        <TableCell>
                          <span className="inline-flex items-center px-2 py-0.5 rounded-full text-xs font-medium bg-primary/10 text-primary">
                            {item.metadata.timelineCategory || "-"}
                          </span>
                        </TableCell>
                        <TableCell>{formatDate(item.metadata.timelineStartDate)}</TableCell>
                        <TableCell>{formatDate(item.metadata.timelineEndDate)}</TableCell>
                        <TableCell>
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
                        </TableCell>
                      </TableRow>
                    ))
                  )}
                </TableBody>
              </Table>
            </CardContent>
          </Card>
        ) : (
          <div className="space-y-4">
            {blocks.length === 0 ? (
              <Card>
                <CardContent className="py-12 text-center">
                  <Clock className="h-12 w-12 mx-auto mb-4 text-muted-foreground" />
                  <h2 className="text-lg font-medium mb-2">No Timelines Yet</h2>
                  <p className="text-muted-foreground mb-4">
                    Create a timeline to track life events like jobs, homes, and relationships.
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
                      <CardTitle className="text-lg flex items-center justify-between">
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
                        {block.items.length} {block.items.length === 1 ? "entry" : "entries"}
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
        <DialogContent>
          <DialogHeader>
            <DialogTitle>{isEditEntryOpen ? "Edit Entry" : "Add Entry"}</DialogTitle>
          </DialogHeader>
          <div className="space-y-4 py-4">
            <div className="space-y-2">
              <Label htmlFor="entry-user">User / Person</Label>
              <Input
                id="entry-user"
                value={entryForm.user}
                onChange={(e) => setEntryForm({ ...entryForm, user: e.target.value })}
                placeholder="Name"
                data-testid="input-entry-user"
              />
            </div>
            <div className="space-y-2">
              <Label htmlFor="entry-category">Category</Label>
              <Select
                value={entryForm.category}
                onValueChange={(value) => {
                  if (value === "__add_custom__") {
                    setIsAddCategoryOpen(true);
                  } else {
                    setEntryForm({ ...entryForm, category: value });
                  }
                }}
              >
                <SelectTrigger data-testid="select-entry-category">
                  <SelectValue placeholder="Select category" />
                </SelectTrigger>
                <SelectContent>
                  {getCategories().map((cat) => (
                    <SelectItem key={cat} value={cat}>
                      {cat}
                    </SelectItem>
                  ))}
                  <SelectItem value="__add_custom__">+ Add Custom Category</SelectItem>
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
                <Label htmlFor="entry-end">End Date (Optional)</Label>
                <Input
                  id="entry-end"
                  type="date"
                  value={entryForm.endDate}
                  onChange={(e) => setEntryForm({ ...entryForm, endDate: e.target.value })}
                  data-testid="input-entry-end"
                />
              </div>
            </div>
          </div>
          <DialogFooter>
            <Button onClick={() => saveEntry(isEditEntryOpen)} data-testid="button-save-entry">
              {isEditEntryOpen ? "Save Changes" : "Add Entry"}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      <Dialog open={isAddCategoryOpen} onOpenChange={setIsAddCategoryOpen}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Add Custom Category</DialogTitle>
          </DialogHeader>
          <div className="space-y-4 py-4">
            <div className="space-y-2">
              <Label htmlFor="category-name">Category Name</Label>
              <Input
                id="category-name"
                value={newCategoryName}
                onChange={(e) => setNewCategoryName(e.target.value)}
                placeholder="e.g., Education, Health"
                onKeyDown={(e) => e.key === "Enter" && addCategory()}
                data-testid="input-category-name"
              />
            </div>
          </div>
          <DialogFooter>
            <Button onClick={addCategory} disabled={!newCategoryName.trim()} data-testid="button-confirm-category">
              Add Category
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}
