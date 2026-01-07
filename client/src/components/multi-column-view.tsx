import { useState, useRef } from "react";
import { Block, Item, Column, ColumnBlockInstance } from "@shared/schema";
import { ChevronDown, ChevronUp, X, Plus, GripVertical, Pencil, Check } from "lucide-react";
import { Button } from "@/components/ui/button";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { cn } from "@/lib/utils";

interface MultiColumnViewProps {
  blocks: Block[];
  columns: Column[];
  columnCount: number;
  onAddBlockToColumn: (columnId: string, blockId: string, height?: number) => void;
  onRemoveBlockFromColumn: (columnId: string, instanceId: string) => void;
  onUpdateColumnName: (columnId: string, name: string) => void;
  onUpdateBlockInstanceHeight: (columnId: string, instanceId: string, height: number) => void;
  onAddItem: (blockId: string, content: string, level?: number, parentItemId?: string) => void;
  onUpdateItem: (blockId: string, itemId: string, updates: Partial<Item>) => void;
  onDeleteItem: (blockId: string, itemId: string) => void;
  onReorderItems: (blockId: string, sourceIndex: number, destIndex: number) => void;
  onUpdateBlock: (blockId: string, updates: Partial<Block>) => void;
  onSingleTap?: (blockId: string) => void;
  onDoubleTap?: (blockId: string) => void;
}

export function MultiColumnView({
  blocks,
  columns,
  columnCount,
  onAddBlockToColumn,
  onRemoveBlockFromColumn,
  onUpdateColumnName,
  onUpdateBlockInstanceHeight,
  onAddItem,
  onUpdateItem,
  onDeleteItem,
  onReorderItems,
  onUpdateBlock,
  onSingleTap,
  onDoubleTap,
}: MultiColumnViewProps) {
  const scrollContainerRef = useRef<HTMLDivElement>(null);

  return (
    <div
      ref={scrollContainerRef}
      className={cn(
        "h-[calc(100vh-10rem)] flex overflow-x-auto",
        columnCount <= 3 && "overflow-x-hidden"
      )}
      data-testid="multi-column-view"
    >
      {columns.map((column, index) => (
        <ColumnPanel
          key={column.id}
          column={column}
          columnIndex={index}
          blocks={blocks}
          columnCount={columnCount}
          onAddBlockToColumn={onAddBlockToColumn}
          onRemoveBlockFromColumn={onRemoveBlockFromColumn}
          onUpdateColumnName={onUpdateColumnName}
          onUpdateBlockInstanceHeight={onUpdateBlockInstanceHeight}
          onAddItem={onAddItem}
          onUpdateItem={onUpdateItem}
          onDeleteItem={onDeleteItem}
          onReorderItems={onReorderItems}
          onUpdateBlock={onUpdateBlock}
          onSingleTap={onSingleTap}
          onDoubleTap={onDoubleTap}
          isLast={index === columnCount - 1}
        />
      ))}
    </div>
  );
}

interface ColumnPanelProps {
  column: Column;
  columnIndex: number;
  blocks: Block[];
  columnCount: number;
  onAddBlockToColumn: (columnId: string, blockId: string, height?: number) => void;
  onRemoveBlockFromColumn: (columnId: string, instanceId: string) => void;
  onUpdateColumnName: (columnId: string, name: string) => void;
  onUpdateBlockInstanceHeight: (columnId: string, instanceId: string, height: number) => void;
  onAddItem: (blockId: string, content: string, level?: number, parentItemId?: string) => void;
  onUpdateItem: (blockId: string, itemId: string, updates: Partial<Item>) => void;
  onDeleteItem: (blockId: string, itemId: string) => void;
  onReorderItems: (blockId: string, sourceIndex: number, destIndex: number) => void;
  onUpdateBlock: (blockId: string, updates: Partial<Block>) => void;
  onSingleTap?: (blockId: string) => void;
  onDoubleTap?: (blockId: string) => void;
  isLast: boolean;
}

function ColumnPanel({
  column,
  columnIndex,
  blocks,
  columnCount,
  onAddBlockToColumn,
  onRemoveBlockFromColumn,
  onUpdateColumnName,
  onUpdateBlockInstanceHeight,
  onAddItem,
  onUpdateItem,
  onDeleteItem,
  onReorderItems,
  onUpdateBlock,
  onSingleTap,
  onDoubleTap,
  isLast,
}: ColumnPanelProps) {
  const [isEditingName, setIsEditingName] = useState(false);
  const [editedName, setEditedName] = useState(column.name);
  const nameInputRef = useRef<HTMLInputElement>(null);

  const columnWidth = columnCount <= 3 ? `${100 / columnCount}%` : "320px";

  const handleSaveName = () => {
    onUpdateColumnName(column.id, editedName);
    setIsEditingName(false);
  };

  const handleStartEdit = () => {
    setEditedName(column.name);
    setIsEditingName(true);
    setTimeout(() => nameInputRef.current?.focus(), 0);
  };

  return (
    <div
      className={cn(
        "flex flex-col h-full flex-shrink-0",
        !isLast && "border-r"
      )}
      style={{ width: columnWidth, minWidth: columnCount > 3 ? "320px" : undefined }}
    >
      <div className="sticky top-0 z-10 bg-background border-b p-3 flex items-center justify-between gap-2">
        {isEditingName ? (
          <div className="flex items-center gap-2 flex-1">
            <input
              ref={nameInputRef}
              value={editedName}
              onChange={(e) => setEditedName(e.target.value)}
              onKeyDown={(e) => {
                if (e.key === 'Enter') handleSaveName();
                if (e.key === 'Escape') setIsEditingName(false);
              }}
              onBlur={handleSaveName}
              className="flex-1 text-sm px-2 py-1 rounded border bg-background focus:outline-none focus:ring-2 focus:ring-ring"
              data-testid={`column-${columnIndex}-name-input`}
            />
            <Button size="icon" variant="ghost" onClick={handleSaveName}>
              <Check className="w-4 h-4" />
            </Button>
          </div>
        ) : (
          <div className="flex items-center gap-2 flex-1 min-w-0">
            <h3 className="font-medium text-sm truncate flex-1">
              {column.name || `Column ${columnIndex + 1}`}
            </h3>
            <Button
              size="icon"
              variant="ghost"
              onClick={handleStartEdit}
              data-testid={`column-${columnIndex}-edit-name`}
            >
              <Pencil className="w-3 h-3" />
            </Button>
          </div>
        )}

        <DropdownMenu>
          <DropdownMenuTrigger asChild>
            <Button size="icon" variant="ghost" data-testid={`column-${columnIndex}-add-list`}>
              <Plus className="w-4 h-4" />
            </Button>
          </DropdownMenuTrigger>
          <DropdownMenuContent align="end" className="w-56">
            {blocks.length === 0 ? (
              <div className="px-2 py-1.5 text-sm text-muted-foreground">
                No lists available
              </div>
            ) : (
              blocks.map((block) => (
                <DropdownMenuItem
                  key={block.id}
                  onClick={() => onAddBlockToColumn(column.id, block.id)}
                  data-testid={`column-${columnIndex}-add-${block.id}`}
                >
                  <div
                    className="w-3 h-3 rounded-sm mr-2 flex-shrink-0"
                    style={{ backgroundColor: block.borderColor }}
                  />
                  <span className="truncate">{block.title}</span>
                </DropdownMenuItem>
              ))
            )}
          </DropdownMenuContent>
        </DropdownMenu>
      </div>

      <div className="flex-1 overflow-y-auto p-2 space-y-2">
        {column.blockInstances.length === 0 ? (
          <div className="flex items-center justify-center h-32 text-muted-foreground text-sm border border-dashed rounded-md">
            Click + to add a list
          </div>
        ) : (
          column.blockInstances.map((instance) => {
            const block = blocks.find((b) => b.id === instance.blockId);
            if (!block) return null;

            return (
              <BlockInstancePanel
                key={instance.id}
                instance={instance}
                block={block}
                columnId={column.id}
                onRemoveBlockFromColumn={onRemoveBlockFromColumn}
                onUpdateBlockInstanceHeight={onUpdateBlockInstanceHeight}
                onAddItem={onAddItem}
                onUpdateItem={onUpdateItem}
                onDeleteItem={onDeleteItem}
                onReorderItems={onReorderItems}
                onUpdateBlock={onUpdateBlock}
                onSingleTap={onSingleTap}
                onDoubleTap={onDoubleTap}
              />
            );
          })
        )}
      </div>
    </div>
  );
}

interface BlockInstancePanelProps {
  instance: ColumnBlockInstance;
  block: Block;
  columnId: string;
  onRemoveBlockFromColumn: (columnId: string, instanceId: string) => void;
  onUpdateBlockInstanceHeight: (columnId: string, instanceId: string, height: number) => void;
  onAddItem: (blockId: string, content: string, level?: number, parentItemId?: string) => void;
  onUpdateItem: (blockId: string, itemId: string, updates: Partial<Item>) => void;
  onDeleteItem: (blockId: string, itemId: string) => void;
  onReorderItems: (blockId: string, sourceIndex: number, destIndex: number) => void;
  onUpdateBlock: (blockId: string, updates: Partial<Block>) => void;
  onSingleTap?: (blockId: string) => void;
  onDoubleTap?: (blockId: string) => void;
}

function BlockInstancePanel({
  instance,
  block,
  columnId,
  onRemoveBlockFromColumn,
  onUpdateBlockInstanceHeight,
  onAddItem,
  onUpdateItem,
  onDeleteItem,
  onReorderItems,
  onUpdateBlock,
  onSingleTap,
  onDoubleTap,
}: BlockInstancePanelProps) {
  const [newItemContent, setNewItemContent] = useState("");
  const [isResizeMode, setIsResizeMode] = useState(false);
  const [currentHeight, setCurrentHeight] = useState(instance.height || 300);
  const inputRef = useRef<HTMLInputElement>(null);
  const lastTapRef = useRef<number>(0);
  const longPressTimerRef = useRef<NodeJS.Timeout | null>(null);
  const containerRef = useRef<HTMLDivElement>(null);
  const dragStartYRef = useRef<number>(0);
  const dragStartHeightRef = useRef<number>(0);
  const isDraggingRef = useRef<boolean>(false);

  const handleAddItem = () => {
    if (newItemContent.trim()) {
      onAddItem(block.id, newItemContent.trim());
      setNewItemContent("");
    }
  };

  const handleTap = () => {
    if (isResizeMode) {
      setIsResizeMode(false);
      return;
    }
    
    const now = Date.now();
    const timeDiff = now - lastTapRef.current;

    if (timeDiff < 300 && timeDiff > 0) {
      onDoubleTap?.(block.id);
      lastTapRef.current = 0;
    } else {
      lastTapRef.current = now;
      setTimeout(() => {
        if (lastTapRef.current === now) {
          onSingleTap?.(block.id);
          inputRef.current?.focus();
        }
      }, 300);
    }
  };

  const handleLongPressStart = (e: React.TouchEvent | React.MouseEvent) => {
    longPressTimerRef.current = setTimeout(() => {
      setIsResizeMode(true);
    }, 500);
  };

  const handleLongPressEnd = () => {
    if (longPressTimerRef.current) {
      clearTimeout(longPressTimerRef.current);
      longPressTimerRef.current = null;
    }
  };

  const handleDragStart = (e: React.TouchEvent | React.MouseEvent, direction: 'top' | 'bottom') => {
    e.preventDefault();
    e.stopPropagation();
    isDraggingRef.current = true;
    dragStartHeightRef.current = currentHeight;
    dragStartYRef.current = 'touches' in e ? e.touches[0].clientY : e.clientY;

    let latestHeight = currentHeight;

    const handleDragMove = (moveEvent: TouchEvent | MouseEvent) => {
      if (!isDraggingRef.current) return;
      
      const clientY = 'touches' in moveEvent ? moveEvent.touches[0].clientY : (moveEvent as MouseEvent).clientY;
      const deltaY = clientY - dragStartYRef.current;
      
      let newHeight: number;
      if (direction === 'bottom') {
        newHeight = dragStartHeightRef.current + deltaY;
      } else {
        newHeight = dragStartHeightRef.current - deltaY;
      }
      
      newHeight = Math.max(150, Math.min(800, newHeight));
      latestHeight = newHeight;
      setCurrentHeight(newHeight);
    };

    const handleDragEnd = () => {
      if (isDraggingRef.current) {
        isDraggingRef.current = false;
        onUpdateBlockInstanceHeight(columnId, instance.id, latestHeight);
      }
      document.removeEventListener('mousemove', handleDragMove);
      document.removeEventListener('mouseup', handleDragEnd);
      document.removeEventListener('touchmove', handleDragMove);
      document.removeEventListener('touchend', handleDragEnd);
    };

    document.addEventListener('mousemove', handleDragMove);
    document.addEventListener('mouseup', handleDragEnd);
    document.addEventListener('touchmove', handleDragMove);
    document.addEventListener('touchend', handleDragEnd);
  };

  return (
    <div
      ref={containerRef}
      className="rounded-md overflow-hidden flex flex-col relative"
      style={{
        borderWidth: "3px",
        borderStyle: "solid",
        borderColor: block.borderColor,
        height: currentHeight,
        minHeight: 150,
      }}
      data-testid={`block-instance-${instance.id}`}
    >
      {isResizeMode && (
        <div
          className="absolute top-0 left-0 right-0 h-6 flex items-center justify-center cursor-ns-resize z-20"
          style={{ backgroundColor: block.borderColor }}
          onMouseDown={(e) => handleDragStart(e, 'top')}
          onTouchStart={(e) => handleDragStart(e, 'top')}
          data-testid={`resize-top-${instance.id}`}
        >
          <div className="flex items-center gap-1">
            <ChevronUp className="w-4 h-4 text-white" />
            <ChevronDown className="w-4 h-4 text-white" />
          </div>
        </div>
      )}
      
      <div
        className="flex items-center justify-between gap-2 px-3 py-2 cursor-pointer"
        style={{ backgroundColor: block.borderColor }}
        onClick={handleTap}
        onMouseDown={handleLongPressStart}
        onMouseUp={handleLongPressEnd}
        onMouseLeave={handleLongPressEnd}
        onTouchStart={handleLongPressStart}
        onTouchEnd={handleLongPressEnd}
      >
        <div className="flex items-center gap-2 min-w-0 flex-1">
          <GripVertical className="w-4 h-4 text-white/70 flex-shrink-0" />
          <span className="font-medium text-sm text-white truncate">{block.title}</span>
        </div>
        <Button
          size="icon"
          variant="ghost"
          className="text-white hover:bg-white/20"
          onClick={(e) => {
            e.stopPropagation();
            onRemoveBlockFromColumn(columnId, instance.id);
          }}
          data-testid={`remove-instance-${instance.id}`}
        >
          <X className="w-4 h-4" />
        </Button>
      </div>

      <div className="flex-1 overflow-y-auto bg-card" onClick={handleTap}>
        {block.items.length === 0 ? (
          <div className="text-center text-muted-foreground text-sm py-4">
            No items yet
          </div>
        ) : (
          <div className="py-1">
            {block.items.map((item) => (
              <EmbeddedListItem
                key={item.id}
                item={item}
                blockId={block.id}
                blockType={block.type}
                onUpdateItem={onUpdateItem}
                onDeleteItem={onDeleteItem}
              />
            ))}
          </div>
        )}
      </div>

      <div className="border-t p-2 bg-card">
        <div className="flex gap-2">
          <input
            ref={inputRef}
            value={newItemContent}
            onChange={(e) => setNewItemContent(e.target.value)}
            onKeyDown={(e) => e.key === 'Enter' && handleAddItem()}
            placeholder="Add item..."
            className="flex-1 text-sm px-3 py-2 rounded-md border bg-background focus:outline-none focus:ring-2 focus:ring-ring"
            data-testid={`column-input-${block.id}-${instance.id}`}
          />
          <Button size="sm" onClick={handleAddItem}>
            Add
          </Button>
        </div>
      </div>

      {isResizeMode && (
        <div
          className="absolute bottom-0 left-0 right-0 h-6 flex items-center justify-center cursor-ns-resize z-20"
          style={{ backgroundColor: block.borderColor }}
          onMouseDown={(e) => handleDragStart(e, 'bottom')}
          onTouchStart={(e) => handleDragStart(e, 'bottom')}
          data-testid={`resize-bottom-${instance.id}`}
        >
          <div className="flex items-center gap-1">
            <ChevronUp className="w-4 h-4 text-white" />
            <ChevronDown className="w-4 h-4 text-white" />
          </div>
        </div>
      )}
    </div>
  );
}

interface EmbeddedListItemProps {
  item: Item;
  blockId: string;
  blockType: Block['type'];
  onUpdateItem: (blockId: string, itemId: string, updates: Partial<Item>) => void;
  onDeleteItem: (blockId: string, itemId: string) => void;
  level?: number;
}

function EmbeddedListItem({
  item,
  blockId,
  blockType,
  onUpdateItem,
  onDeleteItem,
  level = 0,
}: EmbeddedListItemProps) {
  const paddingLeft = 12 + level * 16;

  return (
    <>
      <div
        className="group flex items-center gap-2 py-2 px-3 border-b border-muted/50 hover-elevate"
        style={{ paddingLeft }}
      >
        {blockType === 'task' && (
          <input
            type="checkbox"
            checked={item.metadata.completed}
            onChange={() =>
              onUpdateItem(blockId, item.id, {
                metadata: { ...item.metadata, completed: !item.metadata.completed },
              })
            }
            className="rounded"
          />
        )}
        {blockType === 'shopping' && item.metadata.quantity && (
          <span className="text-xs bg-muted px-1.5 py-0.5 rounded-full">
            {item.metadata.quantity}
          </span>
        )}
        <span
          className={cn(
            "text-sm flex-1 truncate",
            item.metadata.completed && "line-through opacity-50"
          )}
        >
          {item.content}
        </span>
        <button
          onClick={() => onDeleteItem(blockId, item.id)}
          className="opacity-0 group-hover:opacity-100 p-1 rounded hover-elevate"
        >
          <X className="w-3 h-3 text-muted-foreground" />
        </button>
      </div>
      {item.sublists.map((subItem) => (
        <EmbeddedListItem
          key={subItem.id}
          item={subItem}
          blockId={blockId}
          blockType={blockType}
          onUpdateItem={onUpdateItem}
          onDeleteItem={onDeleteItem}
          level={level + 1}
        />
      ))}
    </>
  );
}
