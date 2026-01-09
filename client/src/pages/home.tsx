import { useState, useMemo } from "react";
import { Block, BlockType } from "@shared/schema";
import { useAppState } from "@/hooks/use-app-state";
import { getSortedBlocks, saveAppState } from "@/lib/storage";
import { Header } from "@/components/header";
import { BottomNav } from "@/components/bottom-nav";
import { BlockGrid } from "@/components/block-grid";
import { ListView } from "@/components/list-view";
import { InventoryTableView } from "@/components/inventory-table-view";
import { HyperlinksTableView } from "@/components/hyperlinks-table-view";
import { MultiColumnView } from "@/components/multi-column-view";
import { DashboardView } from "@/components/dashboard-view";
import { SearchView } from "@/components/search-view";
import { SettingsView } from "@/components/settings-view";
import { ContextMenu } from "@/components/context-menu";
import { ColorPicker } from "@/components/color-picker";
import { CreateBlockDialog } from "@/components/create-block-dialog";
import { ConfirmDialog } from "@/components/confirm-dialog";
import { useToast } from "@/hooks/use-toast";

export default function Home() {
  const {
    state,
    addBlock,
    updateBlock,
    deleteBlock,
    duplicateBlock,
    incrementAccess,
    transformBlock,
    addItem,
    updateItem,
    deleteItem,
    reorderItems,
    addToDashboard,
    removeFromDashboard,
    setColumnLayout,
    setColumnBlock,
    setCurrentView,
    toggleTheme,
    setColumnCount,
    addNewColumn,
    removeColumn,
    updateColumnName,
    addBlockToColumn,
    removeBlockFromColumn,
    updateBlockInstanceHeight,
    reorderBlockInstances,
  } = useAppState();

  const { toast } = useToast();

  // UI State
  const [openBlockId, setOpenBlockId] = useState<string | null>(null);
  const [contextMenuBlock, setContextMenuBlock] = useState<Block | null>(null);
  const [contextMenuPosition, setContextMenuPosition] = useState({ x: 0, y: 0 });
  const [colorPickerBlockId, setColorPickerBlockId] = useState<string | null>(null);
  const [showCreateDialog, setShowCreateDialog] = useState(false);
  const [confirmDelete, setConfirmDelete] = useState<string | null>(null);
  const [confirmClearData, setConfirmClearData] = useState(false);
  const [isMultiColumnMode, setIsMultiColumnMode] = useState(false);
  const [fullscreenBlockId, setFullscreenBlockId] = useState<string | null>(null);

  // Sorted blocks
  const sortedBlocks = useMemo(() => getSortedBlocks(state.blocks), [state.blocks]);

  // Get current open block
  const openBlock = state.blocks.find((b) => b.id === openBlockId);

  // Count all items across blocks
  const totalItemCount = useMemo(() => {
    const countItems = (items: Block['items']): number => {
      let count = items.length;
      for (const item of items) {
        count += countItems(item.sublists);
      }
      return count;
    };
    return state.blocks.reduce((acc, block) => acc + countItems(block.items), 0);
  }, [state.blocks]);

  // Handlers
  const handleOpenBlock = (block: Block) => {
    incrementAccess(block.id);
    if (parseInt(state.columnLayout) > 1) {
      setIsMultiColumnMode(true);
    } else {
      setOpenBlockId(block.id);
    }
  };

  const handleLongPressBlock = (block: Block, e: React.TouchEvent | React.MouseEvent) => {
    const rect = (e.target as HTMLElement).getBoundingClientRect();
    setContextMenuPosition({
      x: 'touches' in e ? e.touches[0].clientX : (e as React.MouseEvent).clientX,
      y: 'touches' in e ? e.touches[0].clientY : (e as React.MouseEvent).clientY,
    });
    setContextMenuBlock(block);
  };

  const handleToggleMinimize = (blockId: string) => {
    const block = state.blocks.find((b) => b.id === blockId);
    if (block) {
      updateBlock(blockId, { isMinimized: !block.isMinimized });
    }
  };

  const handleTogglePin = (blockId: string) => {
    const block = state.blocks.find((b) => b.id === blockId);
    if (block) {
      updateBlock(blockId, { isPinned: !block.isPinned });
      toast({
        title: block.isPinned ? "Unpinned" : "Pinned to top",
        description: block.isPinned 
          ? `${block.title} will now use smart sorting` 
          : `${block.title} will stay at the top`,
      });
    }
  };

  const handleCreateBlock = (title: string, type: BlockType, color: string) => {
    const block = addBlock(title, type, color);
    toast({
      title: "List created",
      description: `${title} has been created`,
    });
  };

  const handleDeleteBlock = (blockId: string) => {
    const block = state.blocks.find((b) => b.id === blockId);
    deleteBlock(blockId);
    setConfirmDelete(null);
    toast({
      title: "List deleted",
      description: `${block?.title} has been deleted`,
    });
  };

  const handleDuplicateBlock = (blockId: string) => {
    const block = state.blocks.find((b) => b.id === blockId);
    duplicateBlock(blockId);
    toast({
      title: "List duplicated",
      description: `A copy of ${block?.title} has been created`,
    });
  };

  const handleTransformBlock = (blockId: string, type: BlockType) => {
    const block = state.blocks.find((b) => b.id === blockId);
    transformBlock(blockId, type);
    toast({
      title: "List transformed",
      description: `${block?.title} is now a ${type} list`,
    });
  };

  const handleChangeColor = (color: string) => {
    if (colorPickerBlockId) {
      updateBlock(colorPickerBlockId, { borderColor: color });
    }
  };

  const handleExportData = () => {
    const dataStr = JSON.stringify(state, null, 2);
    const blob = new Blob([dataStr], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `list-manager-export-${new Date().toISOString().split('T')[0]}.json`;
    a.click();
    URL.revokeObjectURL(url);
    toast({
      title: "Data exported",
      description: "Your data has been downloaded as a JSON file",
    });
  };

  const handleImportData = () => {
    const input = document.createElement('input');
    input.type = 'file';
    input.accept = '.json';
    input.onchange = (e) => {
      const file = (e.target as HTMLInputElement).files?.[0];
      if (file) {
        const reader = new FileReader();
        reader.onload = (event) => {
          try {
            const data = JSON.parse(event.target?.result as string);
            saveAppState(data);
            window.location.reload();
          } catch (err) {
            toast({
              title: "Import failed",
              description: "The file could not be parsed as valid data",
              variant: "destructive",
            });
          }
        };
        reader.readAsText(file);
      }
    };
    input.click();
  };

  const handleClearData = () => {
    localStorage.clear();
    window.location.reload();
  };

  const handleNavigateToItem = (blockId: string, itemId: string) => {
    setOpenBlockId(blockId);
    setCurrentView('lists');
  };

  // Render based on current view
  const renderContent = () => {
    // If a block is open in single column mode, show the appropriate view
    if (openBlock && !isMultiColumnMode) {
      // Render special views for inventory and hyperlinks
      if (openBlock.type === 'inventory') {
        return (
          <InventoryTableView
            block={openBlock}
            onBack={() => setOpenBlockId(null)}
            onAddItem={addItem}
            onUpdateItem={updateItem}
            onDeleteItem={deleteItem}
            onUpdateBlock={updateBlock}
          />
        );
      }
      
      if (openBlock.type === 'hyperlinks') {
        return (
          <HyperlinksTableView
            block={openBlock}
            onBack={() => setOpenBlockId(null)}
            onAddItem={addItem}
            onUpdateItem={updateItem}
            onDeleteItem={deleteItem}
            onUpdateBlock={updateBlock}
          />
        );
      }
      
      // Default list view for other block types
      return (
        <ListView
          block={openBlock}
          onBack={() => setOpenBlockId(null)}
          onAddItem={addItem}
          onUpdateItem={updateItem}
          onDeleteItem={deleteItem}
          onReorderItems={reorderItems}
          onUpdateBlock={updateBlock}
        />
      );
    }

    // Multi-column mode
    if (isMultiColumnMode && state.columnCount > 1) {
      return (
        <>
          <Header
            currentView={state.currentView}
            columnLayout={state.columnLayout}
            columnCount={state.columnCount}
            theme={state.theme}
            onLayoutChange={(layout) => {
              setColumnLayout(layout);
              if (layout === '1') {
                setIsMultiColumnMode(false);
              }
            }}
            onColumnCountChange={(count) => {
              setColumnCount(count);
              if (count <= 1) {
                setIsMultiColumnMode(false);
              }
            }}
            onToggleTheme={toggleTheme}
            isMultiColumnMode={true}
          />
          <button
            onClick={() => setIsMultiColumnMode(false)}
            className="fixed top-16 left-4 z-10 px-3 py-1.5 text-sm bg-muted rounded-full hover-elevate"
            data-testid="button-exit-multicolumn"
          >
            Exit Multi-Column
          </button>
          <MultiColumnView
            blocks={state.blocks}
            columns={state.columns}
            columnCount={state.columnCount}
            onAddBlockToColumn={addBlockToColumn}
            onRemoveBlockFromColumn={removeBlockFromColumn}
            onUpdateColumnName={updateColumnName}
            onUpdateBlockInstanceHeight={updateBlockInstanceHeight}
            onAddItem={addItem}
            onUpdateItem={updateItem}
            onDeleteItem={deleteItem}
            onReorderItems={reorderItems}
            onUpdateBlock={updateBlock}
            onSingleTap={(blockId) => {
              // Focus handled internally in the component
            }}
            onDoubleTap={(blockId) => {
              setFullscreenBlockId(blockId);
            }}
          />
        </>
      );
    }

    switch (state.currentView) {
      case 'lists':
        return (
          <>
            <Header
              currentView={state.currentView}
              columnLayout={state.columnLayout}
              columnCount={state.columnCount}
              theme={state.theme}
              onLayoutChange={(layout) => {
                setColumnLayout(layout);
                if (parseInt(layout) > 1 && state.blocks.length > 0) {
                  setColumnCount(parseInt(layout));
                  setIsMultiColumnMode(true);
                }
              }}
              onToggleTheme={toggleTheme}
            />
            <main className="pb-20">
              <BlockGrid
                blocks={sortedBlocks}
                columnLayout={state.columnLayout}
                onOpenBlock={handleOpenBlock}
                onToggleMinimize={handleToggleMinimize}
                onLongPressBlock={handleLongPressBlock}
                onAddBlock={() => setShowCreateDialog(true)}
              />
            </main>
          </>
        );

      case 'dashboard':
        return (
          <>
            <Header
              currentView={state.currentView}
              columnLayout={state.columnLayout}
              columnCount={state.columnCount}
              theme={state.theme}
              onLayoutChange={setColumnLayout}
              onToggleTheme={toggleTheme}
            />
            <main>
              <DashboardView
                blocks={state.blocks}
                dashboardBlockIds={state.dashboardBlockIds}
                onOpenBlock={handleOpenBlock}
                onToggleMinimize={handleToggleMinimize}
                onLongPressBlock={handleLongPressBlock}
              />
            </main>
          </>
        );

      case 'search':
        return (
          <SearchView
            blocks={state.blocks}
            onOpenBlock={handleOpenBlock}
            onNavigateToItem={handleNavigateToItem}
          />
        );

      case 'settings':
        return (
          <>
            <Header
              currentView={state.currentView}
              columnLayout={state.columnLayout}
              columnCount={state.columnCount}
              theme={state.theme}
              onLayoutChange={setColumnLayout}
              onToggleTheme={toggleTheme}
            />
            <SettingsView
              theme={state.theme}
              onToggleTheme={toggleTheme}
              onExportData={handleExportData}
              onImportData={handleImportData}
              onClearData={() => setConfirmClearData(true)}
              blockCount={state.blocks.length}
              itemCount={totalItemCount}
            />
          </>
        );

      default:
        return null;
    }
  };

  return (
    <div className="min-h-screen bg-background">
      {renderContent()}

      {/* Bottom navigation - hide when block is open or in multi-column */}
      {!openBlock && !isMultiColumnMode && (
        <BottomNav currentView={state.currentView} onNavigate={setCurrentView} />
      )}

      {/* Context Menu */}
      {contextMenuBlock && (
        <ContextMenu
          block={contextMenuBlock}
          position={contextMenuPosition}
          onClose={() => setContextMenuBlock(null)}
          onAddToDashboard={addToDashboard}
          onRemoveFromDashboard={removeFromDashboard}
          onDelete={(id) => setConfirmDelete(id)}
          onDuplicate={handleDuplicateBlock}
          onChangeColor={(id) => {
            setColorPickerBlockId(id);
            setContextMenuBlock(null);
          }}
          onTransform={handleTransformBlock}
          onTogglePin={handleTogglePin}
        />
      )}

      {/* Color Picker */}
      {colorPickerBlockId && (
        <ColorPicker
          currentColor={state.blocks.find((b) => b.id === colorPickerBlockId)?.borderColor || '#3B82F6'}
          onSelectColor={handleChangeColor}
          onClose={() => setColorPickerBlockId(null)}
        />
      )}

      {/* Create Block Dialog */}
      {showCreateDialog && (
        <CreateBlockDialog
          onClose={() => setShowCreateDialog(false)}
          onCreate={handleCreateBlock}
        />
      )}

      {/* Confirm Delete Dialog */}
      {confirmDelete && (
        <ConfirmDialog
          title="Delete List"
          message={`Are you sure you want to delete "${state.blocks.find((b) => b.id === confirmDelete)?.title}"? This action cannot be undone.`}
          confirmLabel="Delete"
          destructive
          onConfirm={() => handleDeleteBlock(confirmDelete)}
          onCancel={() => setConfirmDelete(null)}
        />
      )}

      {/* Confirm Clear Data Dialog */}
      {confirmClearData && (
        <ConfirmDialog
          title="Clear All Data"
          message="Are you sure you want to delete all your lists and items? This action cannot be undone."
          confirmLabel="Clear All"
          destructive
          onConfirm={handleClearData}
          onCancel={() => setConfirmClearData(false)}
        />
      )}

      {/* Fullscreen Block Overlay (triggered by double-tap) */}
      {fullscreenBlockId && (() => {
        const fullscreenBlock = state.blocks.find((b) => b.id === fullscreenBlockId);
        if (!fullscreenBlock) return null;
        
        const renderFullscreenView = () => {
          if (fullscreenBlock.type === 'inventory') {
            return (
              <InventoryTableView
                block={fullscreenBlock}
                onBack={() => setFullscreenBlockId(null)}
                onAddItem={addItem}
                onUpdateItem={updateItem}
                onDeleteItem={deleteItem}
                onUpdateBlock={updateBlock}
              />
            );
          }
          
          if (fullscreenBlock.type === 'hyperlinks') {
            return (
              <HyperlinksTableView
                block={fullscreenBlock}
                onBack={() => setFullscreenBlockId(null)}
                onAddItem={addItem}
                onUpdateItem={updateItem}
                onDeleteItem={deleteItem}
                onUpdateBlock={updateBlock}
              />
            );
          }
          
          return (
            <ListView
              block={fullscreenBlock}
              onBack={() => setFullscreenBlockId(null)}
              onAddItem={addItem}
              onUpdateItem={updateItem}
              onDeleteItem={deleteItem}
              onReorderItems={reorderItems}
              onUpdateBlock={updateBlock}
            />
          );
        };
        
        return (
          <div className="fixed inset-0 z-50 bg-background">
            {renderFullscreenView()}
          </div>
        );
      })()}
    </div>
  );
}
