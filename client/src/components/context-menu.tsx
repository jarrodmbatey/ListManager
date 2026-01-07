import { useEffect, useRef } from "react";
import { Block, BlockType } from "@shared/schema";
import {
  LayoutDashboard,
  Trash2,
  Copy,
  Palette,
  List,
  CheckSquare,
  ShoppingCart,
  Table,
  ChevronRight,
  X,
  Pin,
  PinOff,
} from "lucide-react";
import { cn } from "@/lib/utils";

interface ContextMenuProps {
  block: Block;
  position: { x: number; y: number };
  onClose: () => void;
  onAddToDashboard: (blockId: string) => void;
  onRemoveFromDashboard: (blockId: string) => void;
  onDelete: (blockId: string) => void;
  onDuplicate: (blockId: string) => void;
  onChangeColor: (blockId: string) => void;
  onTransform: (blockId: string, type: BlockType) => void;
  onTogglePin: (blockId: string) => void;
}

const transformOptions: { type: BlockType; icon: typeof List; label: string }[] = [
  { type: 'list', icon: List, label: 'Regular List' },
  { type: 'task', icon: CheckSquare, label: 'Task List' },
  { type: 'shopping', icon: ShoppingCart, label: 'Shopping List' },
  { type: 'table', icon: Table, label: 'Table' },
];

export function ContextMenu({
  block,
  position,
  onClose,
  onAddToDashboard,
  onRemoveFromDashboard,
  onDelete,
  onDuplicate,
  onChangeColor,
  onTransform,
  onTogglePin,
}: ContextMenuProps) {
  const menuRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const handleClickOutside = (e: MouseEvent | TouchEvent) => {
      if (menuRef.current && !menuRef.current.contains(e.target as Node)) {
        onClose();
      }
    };

    const handleEscape = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        onClose();
      }
    };

    document.addEventListener('mousedown', handleClickOutside);
    document.addEventListener('touchstart', handleClickOutside);
    document.addEventListener('keydown', handleEscape);

    return () => {
      document.removeEventListener('mousedown', handleClickOutside);
      document.removeEventListener('touchstart', handleClickOutside);
      document.removeEventListener('keydown', handleEscape);
    };
  }, [onClose]);

  // Adjust position to stay within viewport
  const adjustedPosition = {
    x: Math.min(position.x, window.innerWidth - 220),
    y: Math.min(position.y, window.innerHeight - 400),
  };

  return (
    <>
      <div className="fixed inset-0 bg-black/20 z-40" onClick={onClose} />
      <div
        ref={menuRef}
        className="fixed z-50 bg-popover rounded-xl shadow-2xl p-2 min-w-52 animate-in fade-in zoom-in-95 duration-200"
        style={{
          left: adjustedPosition.x,
          top: adjustedPosition.y,
        }}
        data-testid="context-menu"
      >
        <div className="flex items-center justify-between px-3 py-2 border-b mb-1">
          <span className="font-medium text-sm truncate max-w-40">{block.title}</span>
          <button
            onClick={onClose}
            className="p-1 rounded-md hover-elevate"
            data-testid="button-close-context-menu"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <MenuItem
          icon={block.isPinned ? PinOff : Pin}
          label={block.isPinned ? "Unpin" : "Pin to top"}
          onClick={() => {
            onTogglePin(block.id);
            onClose();
          }}
          testId="menu-toggle-pin"
        />

        <MenuItem
          icon={LayoutDashboard}
          label={block.isOnDashboard ? "Remove from Dashboard" : "Add to Dashboard"}
          onClick={() => {
            if (block.isOnDashboard) {
              onRemoveFromDashboard(block.id);
            } else {
              onAddToDashboard(block.id);
            }
            onClose();
          }}
          testId="menu-toggle-dashboard"
        />

        <div className="border-t my-1" />

        <div className="relative group">
          <div className="flex items-center justify-between py-3 px-3 rounded-lg hover-elevate cursor-pointer">
            <div className="flex items-center gap-3">
              <List className="w-5 h-5 text-muted-foreground" />
              <span className="text-sm">Transform to</span>
            </div>
            <ChevronRight className="w-4 h-4 text-muted-foreground" />
          </div>
          <div className="absolute left-full top-0 ml-1 bg-popover rounded-xl shadow-2xl p-2 min-w-44 invisible group-hover:visible opacity-0 group-hover:opacity-100 transition-all">
            {transformOptions
              .filter((opt) => opt.type !== block.type)
              .map(({ type, icon: Icon, label }) => (
                <MenuItem
                  key={type}
                  icon={Icon}
                  label={label}
                  onClick={() => {
                    onTransform(block.id, type);
                    onClose();
                  }}
                  testId={`menu-transform-${type}`}
                />
              ))}
          </div>
        </div>

        <MenuItem
          icon={Palette}
          label="Change color"
          onClick={() => {
            onChangeColor(block.id);
            onClose();
          }}
          testId="menu-change-color"
        />

        <div className="border-t my-1" />

        <MenuItem
          icon={Copy}
          label="Duplicate"
          onClick={() => {
            onDuplicate(block.id);
            onClose();
          }}
          testId="menu-duplicate"
        />

        <MenuItem
          icon={Trash2}
          label="Delete"
          destructive
          onClick={() => {
            onDelete(block.id);
            onClose();
          }}
          testId="menu-delete"
        />
      </div>
    </>
  );
}

interface MenuItemProps {
  icon: typeof List;
  label: string;
  onClick: () => void;
  destructive?: boolean;
  testId?: string;
}

function MenuItem({ icon: Icon, label, onClick, destructive, testId }: MenuItemProps) {
  return (
    <button
      onClick={onClick}
      className={cn(
        "flex items-center gap-3 w-full py-3 px-3 rounded-lg hover-elevate text-left",
        destructive && "text-destructive"
      )}
      data-testid={testId}
    >
      <Icon className="w-5 h-5" />
      <span className="text-sm">{label}</span>
    </button>
  );
}
