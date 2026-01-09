import { Block } from "@shared/schema";
import { useLongPress } from "@/hooks/use-long-press";
import { ChevronDown, ChevronUp, List, CheckSquare, ShoppingCart, Table, BookOpen, FileText, Layers, Calendar, Package, Link } from "lucide-react";
import { cn } from "@/lib/utils";

interface BlockTileProps {
  block: Block;
  onOpen: (block: Block) => void;
  onToggleMinimize: (blockId: string) => void;
  onLongPress: (block: Block, e: React.TouchEvent | React.MouseEvent) => void;
}

const blockTypeIcons = {
  list: List,
  task: CheckSquare,
  shopping: ShoppingCart,
  table: Table,
  directory: BookOpen,
  knowledge: FileText,
  timeline: Calendar,
  inventory: Package,
  hyperlinks: Link,
};

export function BlockTile({ block, onOpen, onToggleMinimize, onLongPress }: BlockTileProps) {
  const longPressHandlers = useLongPress({
    onLongPress: (e) => onLongPress(block, e),
    onClick: () => onOpen(block),
    onDoubleClick: () => onToggleMinimize(block.id),
    delay: 500,
  });

  const Icon = blockTypeIcons[block.type];
  const itemCount = countAllItems(block.items);
  const hasSubitems = block.items.some((item) => item.sublists.length > 0);
  const completedCount = block.type === 'task' 
    ? countCompletedItems(block.items) 
    : 0;

  return (
    <div
      {...longPressHandlers}
      className={cn(
        "relative rounded-lg border-2 bg-card transition-all duration-200 cursor-pointer select-none",
        "hover-elevate active-elevate-2",
        block.isMinimized ? "h-16" : "min-h-32"
      )}
      style={{ borderColor: block.borderColor }}
      data-testid={`block-tile-${block.id}`}
    >
      <div className="p-4 h-full flex flex-col">
        <div className="flex items-center justify-between gap-2">
          <div className="flex items-center gap-2 flex-1 min-w-0">
            <div 
              className="flex-shrink-0 w-8 h-8 rounded-md flex items-center justify-center"
              style={{ backgroundColor: `${block.borderColor}20` }}
            >
              <Icon className="w-4 h-4" style={{ color: block.borderColor }} />
            </div>
            <h3 className="font-semibold text-base truncate" data-testid={`text-block-title-${block.id}`}>
              {block.title}
            </h3>
          </div>
          <button
            onClick={(e) => {
              e.stopPropagation();
              onToggleMinimize(block.id);
            }}
            className="flex-shrink-0 p-1 rounded-md hover-elevate"
            data-testid={`button-toggle-minimize-${block.id}`}
          >
            {block.isMinimized ? (
              <ChevronDown className="w-4 h-4 text-muted-foreground" />
            ) : (
              <ChevronUp className="w-4 h-4 text-muted-foreground" />
            )}
          </button>
        </div>

        {!block.isMinimized && (
          <div className="mt-3 flex-1 flex flex-col justify-between">
            <div className="space-y-1">
              {block.items.slice(0, 3).map((item) => (
                <div
                  key={item.id}
                  className="text-sm text-muted-foreground truncate flex items-center gap-2"
                >
                  {block.type === 'task' && (
                    <div
                      className={cn(
                        "w-3 h-3 rounded-sm border flex-shrink-0",
                        item.metadata.completed
                          ? "bg-primary border-primary"
                          : "border-muted-foreground/40"
                      )}
                    />
                  )}
                  {block.type === 'shopping' && item.metadata.quantity && (
                    <span className="text-xs bg-muted px-1.5 py-0.5 rounded-full flex-shrink-0">
                      {item.metadata.quantity}
                    </span>
                  )}
                  <span className={cn(item.metadata.completed && "line-through opacity-50")}>
                    {item.content}
                  </span>
                </div>
              ))}
              {block.items.length > 3 && (
                <div className="text-xs text-muted-foreground">
                  +{block.items.length - 3} more
                </div>
              )}
            </div>

            <div className="mt-3 flex items-center justify-between text-xs text-muted-foreground">
              <div className="flex items-center gap-2">
                {block.type === 'task' && itemCount > 0 ? (
                  <span data-testid={`text-progress-${block.id}`}>
                    {completedCount}/{itemCount} done
                  </span>
                ) : (
                  <span data-testid={`text-item-count-${block.id}`}>
                    {itemCount} {itemCount === 1 ? 'item' : 'items'}
                  </span>
                )}
              </div>
              <div className="flex items-center gap-1">
                {hasSubitems && (
                  <Layers className="w-3 h-3" />
                )}
                {block.isOnDashboard && (
                  <div 
                    className="w-2 h-2 rounded-full"
                    style={{ backgroundColor: block.borderColor }}
                  />
                )}
              </div>
            </div>
          </div>
        )}

        {block.isMinimized && (
          <div className="absolute right-12 top-1/2 -translate-y-1/2 text-xs text-muted-foreground">
            {itemCount} {itemCount === 1 ? 'item' : 'items'}
          </div>
        )}
      </div>
    </div>
  );
}

function countAllItems(items: Block['items']): number {
  let count = items.length;
  for (const item of items) {
    count += countAllItems(item.sublists);
  }
  return count;
}

function countCompletedItems(items: Block['items']): number {
  let count = items.filter((item) => item.metadata.completed).length;
  for (const item of items) {
    count += countCompletedItems(item.sublists);
  }
  return count;
}
