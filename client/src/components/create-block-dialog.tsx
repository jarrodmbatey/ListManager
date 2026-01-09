import { useState } from "react";
import { BlockType, defaultBlockColors } from "@shared/schema";
import { 
  List, 
  CheckSquare, 
  ShoppingCart, 
  Table, 
  BookOpen, 
  FileText,
  X,
  Check,
  QrCode,
  Link2,
  Clock,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { cn } from "@/lib/utils";

interface CreateBlockDialogProps {
  onClose: () => void;
  onCreate: (title: string, type: BlockType, color: string) => void;
}

const blockTypes: { type: BlockType; icon: typeof List; label: string; description: string }[] = [
  { type: 'list', icon: List, label: 'List', description: 'Simple bullet or numbered list' },
  { type: 'task', icon: CheckSquare, label: 'Tasks', description: 'Checkable tasks with completion tracking' },
  { type: 'shopping', icon: ShoppingCart, label: 'Shopping', description: 'Items with quantities' },
  { type: 'table', icon: Table, label: 'Table', description: 'Rows and columns for data' },
  { type: 'directory', icon: BookOpen, label: 'Directory', description: 'Linked list of sublists' },
  { type: 'knowledge', icon: FileText, label: 'Notes', description: 'Formatted text blocks' },
  { type: 'inventory', icon: QrCode, label: 'Inventory', description: 'Items with QR codes and auto-generated IDs' },
  { type: 'hyperlinks', icon: Link2, label: 'Hyperlinks', description: 'Links with AI-generated summaries' },
  { type: 'timeline', icon: Clock, label: 'Timeline', description: 'Life events with visual timeline view' },
];

export function CreateBlockDialog({ onClose, onCreate }: CreateBlockDialogProps) {
  const [title, setTitle] = useState("");
  const [selectedType, setSelectedType] = useState<BlockType>('list');
  const [selectedColor, setSelectedColor] = useState(defaultBlockColors[0]);

  const handleCreate = () => {
    if (title.trim()) {
      onCreate(title.trim(), selectedType, selectedColor);
      onClose();
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-end sm:items-center justify-center">
      <div className="absolute inset-0 bg-black/40" onClick={onClose} />
      <div className="relative bg-background rounded-t-2xl sm:rounded-2xl w-full sm:max-w-md max-h-[90vh] overflow-y-auto animate-in slide-in-from-bottom sm:slide-in-from-bottom-0 sm:zoom-in-95 duration-300">
        <div className="sticky top-0 bg-background z-10 flex items-center justify-between p-4 border-b">
          <h2 className="text-lg font-semibold">Create New List</h2>
          <button
            onClick={onClose}
            className="p-2 rounded-md hover-elevate"
            data-testid="button-close-create-dialog"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <div className="p-4 space-y-6">
          <div className="space-y-2">
            <label className="text-sm font-medium">Title</label>
            <Input
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              placeholder="Enter list title..."
              autoFocus
              onKeyDown={(e) => e.key === 'Enter' && handleCreate()}
              data-testid="input-block-title"
            />
          </div>

          <div className="space-y-2">
            <label className="text-sm font-medium">Type</label>
            <div className="grid grid-cols-2 gap-2">
              {blockTypes.map(({ type, icon: Icon, label, description }) => (
                <button
                  key={type}
                  onClick={() => setSelectedType(type)}
                  className={cn(
                    "flex flex-col items-start p-3 rounded-lg border-2 text-left transition-all",
                    "hover-elevate",
                    selectedType === type
                      ? "border-primary bg-primary/5"
                      : "border-muted"
                  )}
                  data-testid={`select-type-${type}`}
                >
                  <div className="flex items-center gap-2 mb-1">
                    <Icon className={cn(
                      "w-4 h-4",
                      selectedType === type ? "text-primary" : "text-muted-foreground"
                    )} />
                    <span className="font-medium text-sm">{label}</span>
                  </div>
                  <span className="text-xs text-muted-foreground">{description}</span>
                </button>
              ))}
            </div>
          </div>

          <div className="space-y-2">
            <label className="text-sm font-medium">Color</label>
            <div className="flex flex-wrap gap-2">
              {defaultBlockColors.map((color) => (
                <button
                  key={color}
                  onClick={() => setSelectedColor(color)}
                  className={cn(
                    "w-10 h-10 rounded-lg flex items-center justify-center transition-transform",
                    "hover:scale-110 focus:scale-110 focus:outline-none"
                  )}
                  style={{ backgroundColor: color }}
                  data-testid={`select-color-${color}`}
                >
                  {selectedColor === color && (
                    <Check className="w-5 h-5 text-white drop-shadow-md" />
                  )}
                </button>
              ))}
            </div>
          </div>

          <div className="pt-2 flex gap-3">
            <Button variant="secondary" className="flex-1" onClick={onClose}>
              Cancel
            </Button>
            <Button 
              className="flex-1" 
              onClick={handleCreate}
              disabled={!title.trim()}
              data-testid="button-create-block"
            >
              Create
            </Button>
          </div>
        </div>
      </div>
    </div>
  );
}
