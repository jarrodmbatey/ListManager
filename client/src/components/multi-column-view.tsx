import { useState } from "react";
import { Block, Item } from "@shared/schema";
import { ListView } from "./list-view";
import { ChevronDown, X } from "lucide-react";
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
  columnLayout: '1' | '2' | '3';
  selectedColumnBlocks: (string | null)[];
  onSetColumnBlock: (columnIndex: number, blockId: string | null) => void;
  onAddItem: (blockId: string, content: string, level?: number, parentItemId?: string) => void;
  onUpdateItem: (blockId: string, itemId: string, updates: Partial<Item>) => void;
  onDeleteItem: (blockId: string, itemId: string) => void;
  onReorderItems: (blockId: string, sourceIndex: number, destIndex: number) => void;
  onUpdateBlock: (blockId: string, updates: Partial<Block>) => void;
}

export function MultiColumnView({
  blocks,
  columnLayout,
  selectedColumnBlocks,
  onSetColumnBlock,
  onAddItem,
  onUpdateItem,
  onDeleteItem,
  onReorderItems,
  onUpdateBlock,
}: MultiColumnViewProps) {
  const columnCount = parseInt(columnLayout);
  const columns = Array.from({ length: columnCount }, (_, i) => i);

  return (
    <div
      className={cn(
        "h-[calc(100vh-10rem)] grid",
        columnLayout === '1' && "grid-cols-1",
        columnLayout === '2' && "grid-cols-2",
        columnLayout === '3' && "grid-cols-3"
      )}
      data-testid="multi-column-view"
    >
      {columns.map((columnIndex) => (
        <ColumnPanel
          key={columnIndex}
          columnIndex={columnIndex}
          blocks={blocks}
          selectedBlockId={selectedColumnBlocks[columnIndex]}
          onSetColumnBlock={onSetColumnBlock}
          onAddItem={onAddItem}
          onUpdateItem={onUpdateItem}
          onDeleteItem={onDeleteItem}
          onReorderItems={onReorderItems}
          onUpdateBlock={onUpdateBlock}
          isLast={columnIndex === columnCount - 1}
        />
      ))}
    </div>
  );
}

interface ColumnPanelProps {
  columnIndex: number;
  blocks: Block[];
  selectedBlockId: string | null;
  onSetColumnBlock: (columnIndex: number, blockId: string | null) => void;
  onAddItem: (blockId: string, content: string, level?: number, parentItemId?: string) => void;
  onUpdateItem: (blockId: string, itemId: string, updates: Partial<Item>) => void;
  onDeleteItem: (blockId: string, itemId: string) => void;
  onReorderItems: (blockId: string, sourceIndex: number, destIndex: number) => void;
  onUpdateBlock: (blockId: string, updates: Partial<Block>) => void;
  isLast: boolean;
}

function ColumnPanel({
  columnIndex,
  blocks,
  selectedBlockId,
  onSetColumnBlock,
  onAddItem,
  onUpdateItem,
  onDeleteItem,
  onReorderItems,
  onUpdateBlock,
  isLast,
}: ColumnPanelProps) {
  const selectedBlock = blocks.find((b) => b.id === selectedBlockId);

  return (
    <div
      className={cn(
        "flex flex-col h-full overflow-hidden",
        !isLast && "border-r"
      )}
    >
      <div className="sticky top-0 z-10 bg-background border-b p-3 flex items-center justify-between gap-2">
        <DropdownMenu>
          <DropdownMenuTrigger asChild>
            <Button variant="ghost" className="flex-1 justify-between h-auto py-2">
              {selectedBlock ? (
                <div className="flex items-center gap-2 min-w-0">
                  <div
                    className="w-3 h-3 rounded-sm flex-shrink-0"
                    style={{ backgroundColor: selectedBlock.borderColor }}
                  />
                  <span className="truncate">{selectedBlock.title}</span>
                </div>
              ) : (
                <span className="text-muted-foreground">Select a list</span>
              )}
              <ChevronDown className="w-4 h-4 ml-2 flex-shrink-0" />
            </Button>
          </DropdownMenuTrigger>
          <DropdownMenuContent align="start" className="w-56">
            {blocks.map((block) => (
              <DropdownMenuItem
                key={block.id}
                onClick={() => onSetColumnBlock(columnIndex, block.id)}
                data-testid={`column-${columnIndex}-select-${block.id}`}
              >
                <div
                  className="w-3 h-3 rounded-sm mr-2 flex-shrink-0"
                  style={{ backgroundColor: block.borderColor }}
                />
                <span className="truncate">{block.title}</span>
              </DropdownMenuItem>
            ))}
          </DropdownMenuContent>
        </DropdownMenu>
        {selectedBlock && (
          <Button
            variant="ghost"
            size="icon"
            onClick={() => onSetColumnBlock(columnIndex, null)}
            data-testid={`column-${columnIndex}-clear`}
          >
            <X className="w-4 h-4" />
          </Button>
        )}
      </div>

      <div className="flex-1 overflow-y-auto">
        {selectedBlock ? (
          <EmbeddedListView
            block={selectedBlock}
            onAddItem={onAddItem}
            onUpdateItem={onUpdateItem}
            onDeleteItem={onDeleteItem}
            onReorderItems={onReorderItems}
            onUpdateBlock={onUpdateBlock}
          />
        ) : (
          <div className="flex items-center justify-center h-full text-muted-foreground text-sm">
            Select a list to view
          </div>
        )}
      </div>
    </div>
  );
}

interface EmbeddedListViewProps {
  block: Block;
  onAddItem: (blockId: string, content: string, level?: number, parentItemId?: string) => void;
  onUpdateItem: (blockId: string, itemId: string, updates: Partial<Item>) => void;
  onDeleteItem: (blockId: string, itemId: string) => void;
  onReorderItems: (blockId: string, sourceIndex: number, destIndex: number) => void;
  onUpdateBlock: (blockId: string, updates: Partial<Block>) => void;
}

function EmbeddedListView({
  block,
  onAddItem,
  onUpdateItem,
  onDeleteItem,
  onReorderItems,
  onUpdateBlock,
}: EmbeddedListViewProps) {
  const [newItemContent, setNewItemContent] = useState("");

  const handleAddItem = () => {
    if (newItemContent.trim()) {
      onAddItem(block.id, newItemContent.trim());
      setNewItemContent("");
    }
  };

  return (
    <div className="flex flex-col h-full">
      <div className="flex-1 overflow-y-auto">
        {block.items.length === 0 ? (
          <div className="text-center text-muted-foreground text-sm py-8">
            No items yet
          </div>
        ) : (
          <div className="py-2">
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
      <div className="border-t p-2">
        <div className="flex gap-2">
          <input
            value={newItemContent}
            onChange={(e) => setNewItemContent(e.target.value)}
            onKeyDown={(e) => e.key === 'Enter' && handleAddItem()}
            placeholder="Add item..."
            className="flex-1 text-sm px-3 py-2 rounded-md border bg-background focus:outline-none focus:ring-2 focus:ring-ring"
            data-testid={`column-input-${block.id}`}
          />
          <Button size="sm" onClick={handleAddItem}>
            Add
          </Button>
        </div>
      </div>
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
