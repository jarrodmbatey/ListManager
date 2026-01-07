import { Block } from "@shared/schema";
import { BlockTile } from "./block-tile";
import { Plus, LayoutGrid } from "lucide-react";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";

interface BlockGridProps {
  blocks: Block[];
  columnLayout: '1' | '2' | '3';
  onOpenBlock: (block: Block) => void;
  onToggleMinimize: (blockId: string) => void;
  onLongPressBlock: (block: Block, e: React.TouchEvent | React.MouseEvent) => void;
  onAddBlock: () => void;
}

export function BlockGrid({
  blocks,
  columnLayout,
  onOpenBlock,
  onToggleMinimize,
  onLongPressBlock,
  onAddBlock,
}: BlockGridProps) {
  if (blocks.length === 0) {
    return (
      <div className="flex flex-col items-center justify-center py-20 px-4">
        <div className="w-16 h-16 rounded-full bg-muted flex items-center justify-center mb-4">
          <LayoutGrid className="w-8 h-8 text-muted-foreground" />
        </div>
        <h3 className="text-lg font-semibold mb-2">No lists yet</h3>
        <p className="text-sm text-muted-foreground text-center mb-6 max-w-xs">
          Create your first list to start organizing your tasks and projects
        </p>
        <Button onClick={onAddBlock} data-testid="button-create-first-block">
          <Plus className="w-4 h-4 mr-2" />
          Create List
        </Button>
      </div>
    );
  }

  return (
    <div
      className={cn(
        "grid gap-3 p-4",
        columnLayout === '1' && "grid-cols-1",
        columnLayout === '2' && "grid-cols-2",
        columnLayout === '3' && "grid-cols-3"
      )}
      data-testid="block-grid"
    >
      {blocks.map((block) => (
        <BlockTile
          key={block.id}
          block={block}
          onOpen={onOpenBlock}
          onToggleMinimize={onToggleMinimize}
          onLongPress={onLongPressBlock}
        />
      ))}
      <button
        onClick={onAddBlock}
        className={cn(
          "border-2 border-dashed border-muted-foreground/30 rounded-lg",
          "flex items-center justify-center gap-2 text-muted-foreground",
          "hover-elevate transition-colors min-h-32 cursor-pointer"
        )}
        data-testid="button-add-block"
      >
        <Plus className="w-5 h-5" />
        <span className="text-sm font-medium">Add List</span>
      </button>
    </div>
  );
}
