import { Block } from "@shared/schema";
import { BlockTile } from "./block-tile";
import { LayoutDashboard, Plus } from "lucide-react";

interface DashboardViewProps {
  blocks: Block[];
  dashboardBlockIds: string[];
  onOpenBlock: (block: Block) => void;
  onToggleMinimize: (blockId: string) => void;
  onLongPressBlock: (block: Block, e: React.TouchEvent | React.MouseEvent) => void;
}

export function DashboardView({
  blocks,
  dashboardBlockIds,
  onOpenBlock,
  onToggleMinimize,
  onLongPressBlock,
}: DashboardViewProps) {
  const dashboardBlocks = blocks.filter((b) => dashboardBlockIds.includes(b.id));

  if (dashboardBlocks.length === 0) {
    return (
      <div className="flex flex-col items-center justify-center py-20 px-4">
        <div className="w-16 h-16 rounded-full bg-muted flex items-center justify-center mb-4">
          <LayoutDashboard className="w-8 h-8 text-muted-foreground" />
        </div>
        <h3 className="text-lg font-semibold mb-2">Dashboard is empty</h3>
        <p className="text-sm text-muted-foreground text-center max-w-xs">
          Long-press any list and select "Add to Dashboard" to pin your favorite lists here
        </p>
      </div>
    );
  }

  return (
    <div className="p-4 pb-20">
      <div className="grid grid-cols-1 gap-4" data-testid="dashboard-grid">
        {dashboardBlocks.map((block) => (
          <BlockTile
            key={block.id}
            block={block}
            onOpen={onOpenBlock}
            onToggleMinimize={onToggleMinimize}
            onLongPress={onLongPressBlock}
          />
        ))}
      </div>
    </div>
  );
}
