import { useState, useRef, useEffect } from "react";
import { Block, Item, BlockType } from "@shared/schema";
import { 
  ArrowLeft, 
  Plus, 
  Trash2, 
  GripVertical, 
  ChevronRight,
  ChevronDown,
  Check,
  Minus,
  MoreVertical,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Checkbox } from "@/components/ui/checkbox";
import { cn } from "@/lib/utils";
import { useLongPress } from "@/hooks/use-long-press";

interface ListViewProps {
  block: Block;
  onBack: () => void;
  onAddItem: (blockId: string, content: string, level?: number, parentItemId?: string) => void;
  onUpdateItem: (blockId: string, itemId: string, updates: Partial<Item>) => void;
  onDeleteItem: (blockId: string, itemId: string) => void;
  onReorderItems: (blockId: string, sourceIndex: number, destIndex: number) => void;
  onUpdateBlock: (blockId: string, updates: Partial<Block>) => void;
}

export function ListView({
  block,
  onBack,
  onAddItem,
  onUpdateItem,
  onDeleteItem,
  onReorderItems,
  onUpdateBlock,
}: ListViewProps) {
  const [newItemContent, setNewItemContent] = useState("");
  const [editingItemId, setEditingItemId] = useState<string | null>(null);
  const [editContent, setEditContent] = useState("");
  const [expandedItems, setExpandedItems] = useState<Set<string>>(new Set());
  const inputRef = useRef<HTMLInputElement>(null);

  const handleAddItem = () => {
    if (newItemContent.trim()) {
      onAddItem(block.id, newItemContent.trim());
      setNewItemContent("");
      inputRef.current?.focus();
    }
  };

  const handleKeyDown = (e: React.KeyboardEvent) => {
    if (e.key === 'Enter') {
      handleAddItem();
    }
  };

  const handleEditSubmit = (itemId: string) => {
    if (editContent.trim()) {
      onUpdateItem(block.id, itemId, { content: editContent.trim() });
    }
    setEditingItemId(null);
    setEditContent("");
  };

  const toggleExpanded = (itemId: string) => {
    setExpandedItems((prev) => {
      const next = new Set(prev);
      if (next.has(itemId)) {
        next.delete(itemId);
      } else {
        next.add(itemId);
      }
      return next;
    });
  };

  const renderItems = (items: Item[], level: number = 0) => {
    return items.map((item, index) => (
      <ListItem
        key={item.id}
        item={item}
        index={index}
        level={level}
        blockType={block.type}
        blockId={block.id}
        isExpanded={expandedItems.has(item.id)}
        isEditing={editingItemId === item.id}
        editContent={editContent}
        onToggleExpanded={() => toggleExpanded(item.id)}
        onStartEdit={() => {
          setEditingItemId(item.id);
          setEditContent(item.content);
        }}
        onEditChange={setEditContent}
        onEditSubmit={() => handleEditSubmit(item.id)}
        onUpdateItem={onUpdateItem}
        onDeleteItem={onDeleteItem}
        onAddSubItem={(content) => onAddItem(block.id, content, level + 1, item.id)}
        expandedItems={expandedItems}
        setEditingItemId={setEditingItemId}
        setEditContent={setEditContent}
        handleEditSubmit={handleEditSubmit}
      />
    ));
  };

  return (
    <div className="h-full flex flex-col bg-background">
      <header className="sticky top-0 z-10 bg-background border-b px-4 py-3 flex items-center gap-3">
        <button
          onClick={onBack}
          className="p-2 -ml-2 rounded-md hover-elevate"
          data-testid="button-back"
        >
          <ArrowLeft className="w-5 h-5" />
        </button>
        <div className="flex-1 min-w-0">
          <h1 className="font-semibold text-lg truncate" data-testid="text-list-title">
            {block.title}
          </h1>
          <p className="text-xs text-muted-foreground capitalize">
            {block.type} list
          </p>
        </div>
        <div
          className="w-3 h-3 rounded-full flex-shrink-0"
          style={{ backgroundColor: block.borderColor }}
        />
      </header>

      <div className="flex-1 overflow-y-auto pb-32">
        {block.items.length === 0 ? (
          <div className="flex flex-col items-center justify-center py-16 px-4 text-center">
            <div className="w-12 h-12 rounded-full bg-muted flex items-center justify-center mb-4">
              <Plus className="w-6 h-6 text-muted-foreground" />
            </div>
            <p className="text-sm text-muted-foreground">
              No items yet. Add your first item below.
            </p>
          </div>
        ) : (
          <div className="py-2" data-testid="list-items">
            {renderItems(block.items)}
          </div>
        )}
      </div>

      <div className="fixed bottom-16 left-0 right-0 bg-background border-t p-4">
        <div className="flex gap-2 max-w-screen-2xl mx-auto">
          <Input
            ref={inputRef}
            value={newItemContent}
            onChange={(e) => setNewItemContent(e.target.value)}
            onKeyDown={handleKeyDown}
            placeholder={`Add ${block.type === 'task' ? 'task' : block.type === 'shopping' ? 'item' : 'item'}...`}
            className="flex-1"
            data-testid="input-new-item"
          />
          <Button onClick={handleAddItem} size="icon" data-testid="button-add-item">
            <Plus className="w-5 h-5" />
          </Button>
        </div>
      </div>
    </div>
  );
}

interface ListItemProps {
  item: Item;
  index: number;
  level: number;
  blockType: BlockType;
  blockId: string;
  isExpanded: boolean;
  isEditing: boolean;
  editContent: string;
  onToggleExpanded: () => void;
  onStartEdit: () => void;
  onEditChange: (content: string) => void;
  onEditSubmit: () => void;
  onUpdateItem: (blockId: string, itemId: string, updates: Partial<Item>) => void;
  onDeleteItem: (blockId: string, itemId: string) => void;
  onAddSubItem: (content: string) => void;
  expandedItems: Set<string>;
  setEditingItemId: (id: string | null) => void;
  setEditContent: (content: string) => void;
  handleEditSubmit: (itemId: string) => void;
}

function ListItem({
  item,
  level,
  blockType,
  blockId,
  isExpanded,
  isEditing,
  editContent,
  onToggleExpanded,
  onStartEdit,
  onEditChange,
  onEditSubmit,
  onUpdateItem,
  onDeleteItem,
  onAddSubItem,
  expandedItems,
  setEditingItemId,
  setEditContent,
  handleEditSubmit,
}: ListItemProps) {
  const [showActions, setShowActions] = useState(false);
  const [showAddSub, setShowAddSub] = useState(false);
  const [subItemContent, setSubItemContent] = useState("");
  const inputRef = useRef<HTMLInputElement>(null);

  const paddingLeft = 16 + level * 24;
  const hasChildren = item.sublists.length > 0;
  const canNest = level < 4;

  const longPressHandlers = useLongPress({
    onLongPress: () => setShowActions(true),
    onClick: onStartEdit,
    delay: 500,
  });

  const handleAddSubItem = () => {
    if (subItemContent.trim()) {
      onAddSubItem(subItemContent.trim());
      setSubItemContent("");
      setShowAddSub(false);
    }
  };

  const handleToggleComplete = () => {
    onUpdateItem(blockId, item.id, {
      metadata: { ...item.metadata, completed: !item.metadata.completed },
    });
  };

  const handleQuantityChange = (delta: number) => {
    const currentQty = item.metadata.quantity || 1;
    const newQty = Math.max(1, currentQty + delta);
    onUpdateItem(blockId, item.id, {
      metadata: { ...item.metadata, quantity: newQty },
    });
  };

  useEffect(() => {
    if (showAddSub && inputRef.current) {
      inputRef.current.focus();
    }
  }, [showAddSub]);

  return (
    <>
      <div
        className={cn(
          "group flex items-start gap-2 py-3 px-4 border-b border-muted/50 transition-colors",
          "hover-elevate",
          item.metadata.completed && "opacity-50"
        )}
        style={{ paddingLeft }}
        data-testid={`list-item-${item.id}`}
      >
        {hasChildren && (
          <button
            onClick={onToggleExpanded}
            className="p-1 -ml-1 mt-0.5 rounded hover-elevate flex-shrink-0"
            data-testid={`button-expand-${item.id}`}
          >
            {isExpanded ? (
              <ChevronDown className="w-4 h-4 text-muted-foreground" />
            ) : (
              <ChevronRight className="w-4 h-4 text-muted-foreground" />
            )}
          </button>
        )}

        {!hasChildren && level > 0 && (
          <div className="w-6 flex-shrink-0" />
        )}

        {blockType === 'task' && (
          <Checkbox
            checked={item.metadata.completed}
            onCheckedChange={handleToggleComplete}
            className="mt-0.5 flex-shrink-0"
            data-testid={`checkbox-${item.id}`}
          />
        )}

        {blockType === 'shopping' && (
          <div className="flex items-center gap-1 mr-1 flex-shrink-0">
            <button
              onClick={() => handleQuantityChange(-1)}
              className="p-1 rounded hover-elevate"
              data-testid={`button-qty-minus-${item.id}`}
            >
              <Minus className="w-3 h-3" />
            </button>
            <span className="text-xs bg-muted px-2 py-1 rounded-full min-w-6 text-center">
              {item.metadata.quantity || 1}
            </span>
            <button
              onClick={() => handleQuantityChange(1)}
              className="p-1 rounded hover-elevate"
              data-testid={`button-qty-plus-${item.id}`}
            >
              <Plus className="w-3 h-3" />
            </button>
          </div>
        )}

        <div className="flex-1 min-w-0" {...longPressHandlers}>
          {isEditing ? (
            <Input
              value={editContent}
              onChange={(e) => onEditChange(e.target.value)}
              onKeyDown={(e) => {
                if (e.key === 'Enter') onEditSubmit();
                if (e.key === 'Escape') setEditingItemId(null);
              }}
              onBlur={onEditSubmit}
              autoFocus
              className="h-8"
              data-testid={`input-edit-${item.id}`}
            />
          ) : (
            <span
              className={cn(
                "text-sm break-words",
                item.metadata.completed && "line-through"
              )}
              data-testid={`text-item-${item.id}`}
            >
              {item.content}
            </span>
          )}
        </div>

        <div className="flex items-center gap-1 opacity-0 group-hover:opacity-100 transition-opacity flex-shrink-0">
          {canNest && (
            <button
              onClick={() => setShowAddSub(true)}
              className="p-1.5 rounded hover-elevate"
              data-testid={`button-add-sub-${item.id}`}
            >
              <Plus className="w-4 h-4 text-muted-foreground" />
            </button>
          )}
          <button
            onClick={() => setShowActions(!showActions)}
            className="p-1.5 rounded hover-elevate"
            data-testid={`button-actions-${item.id}`}
          >
            <MoreVertical className="w-4 h-4 text-muted-foreground" />
          </button>
        </div>
      </div>

      {showActions && (
        <div className="flex items-center gap-2 px-4 py-2 bg-muted/50" style={{ paddingLeft }}>
          <Button
            variant="ghost"
            size="sm"
            onClick={() => {
              onDeleteItem(blockId, item.id);
              setShowActions(false);
            }}
            className="text-destructive"
            data-testid={`button-delete-${item.id}`}
          >
            <Trash2 className="w-4 h-4 mr-1" />
            Delete
          </Button>
          <Button
            variant="ghost"
            size="sm"
            onClick={() => setShowActions(false)}
          >
            Cancel
          </Button>
        </div>
      )}

      {showAddSub && (
        <div className="flex items-center gap-2 px-4 py-2 bg-muted/30" style={{ paddingLeft: paddingLeft + 24 }}>
          <Input
            ref={inputRef}
            value={subItemContent}
            onChange={(e) => setSubItemContent(e.target.value)}
            onKeyDown={(e) => {
              if (e.key === 'Enter') handleAddSubItem();
              if (e.key === 'Escape') setShowAddSub(false);
            }}
            placeholder="Add sub-item..."
            className="flex-1 h-8"
            data-testid={`input-sub-item-${item.id}`}
          />
          <Button size="sm" onClick={handleAddSubItem} data-testid={`button-add-sub-confirm-${item.id}`}>
            Add
          </Button>
          <Button
            variant="ghost"
            size="sm"
            onClick={() => setShowAddSub(false)}
          >
            Cancel
          </Button>
        </div>
      )}

      {hasChildren && isExpanded && (
        <div>
          {item.sublists.map((subItem, index) => (
            <ListItem
              key={subItem.id}
              item={subItem}
              index={index}
              level={level + 1}
              blockType={blockType}
              blockId={blockId}
              isExpanded={expandedItems.has(subItem.id)}
              isEditing={false}
              editContent=""
              onToggleExpanded={() => {
                const next = new Set(expandedItems);
                if (next.has(subItem.id)) {
                  next.delete(subItem.id);
                } else {
                  next.add(subItem.id);
                }
              }}
              onStartEdit={() => {
                setEditingItemId(subItem.id);
                setEditContent(subItem.content);
              }}
              onEditChange={setEditContent}
              onEditSubmit={() => handleEditSubmit(subItem.id)}
              onUpdateItem={onUpdateItem}
              onDeleteItem={onDeleteItem}
              onAddSubItem={(content) => {}}
              expandedItems={expandedItems}
              setEditingItemId={setEditingItemId}
              setEditContent={setEditContent}
              handleEditSubmit={handleEditSubmit}
            />
          ))}
        </div>
      )}
    </>
  );
}
