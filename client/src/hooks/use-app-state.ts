import { useState, useEffect, useCallback } from "react";
import { AppState, Block, Item, BlockType, createBlock, createItem, generateId } from "@shared/schema";
import {
  loadAppState,
  saveAppState,
  addBlock,
  updateBlock,
  deleteBlock,
  duplicateBlock,
  addToDashboard,
  removeFromDashboard,
  setColumnLayout,
  setColumnBlock,
  setCurrentView,
  setTheme,
  incrementAccessCount,
  // New column system
  setColumnCount,
  addColumn,
  removeColumn,
  updateColumnName,
  addBlockToColumn,
  removeBlockFromColumn,
  updateBlockInstanceHeight,
  reorderBlockInstances,
} from "@/lib/storage";

export function useAppState() {
  const [state, setState] = useState<AppState>(loadAppState);

  // Save to localStorage whenever state changes
  useEffect(() => {
    saveAppState(state);
  }, [state]);

  // Theme effect
  useEffect(() => {
    if (state.theme === 'dark') {
      document.documentElement.classList.add('dark');
    } else {
      document.documentElement.classList.remove('dark');
    }
  }, [state.theme]);

  // Block operations
  const handleAddBlock = useCallback((title: string, type: BlockType = 'list', borderColor?: string) => {
    const block = createBlock(title, type, borderColor);
    setState((s) => addBlock(s, block));
    return block;
  }, []);

  const handleUpdateBlock = useCallback((blockId: string, updates: Partial<Block>) => {
    setState((s) => updateBlock(s, blockId, updates));
  }, []);

  const handleDeleteBlock = useCallback((blockId: string) => {
    setState((s) => deleteBlock(s, blockId));
  }, []);

  const handleDuplicateBlock = useCallback((blockId: string) => {
    setState((s) => duplicateBlock(s, blockId));
  }, []);

  const handleIncrementAccess = useCallback((blockId: string) => {
    setState((s) => incrementAccessCount(s, blockId));
  }, []);

  // Item operations
  const handleAddItem = useCallback((blockId: string, content: string, level: number = 0, parentItemId?: string) => {
    const newItem = createItem(content, level);
    
    setState((s) => {
      const block = s.blocks.find((b) => b.id === blockId);
      if (!block) return s;

      const addItemToList = (items: Item[]): Item[] => {
        if (!parentItemId) {
          return [...items, newItem];
        }
        return items.map((item) => {
          if (item.id === parentItemId) {
            return { ...item, sublists: [...item.sublists, { ...newItem, level: item.level + 1 }] };
          }
          if (item.sublists.length > 0) {
            return { ...item, sublists: addItemToList(item.sublists) };
          }
          return item;
        });
      };

      return updateBlock(s, blockId, { items: addItemToList(block.items) });
    });

    return newItem;
  }, []);

  const handleUpdateItem = useCallback((blockId: string, itemId: string, updates: Partial<Item>) => {
    setState((s) => {
      const block = s.blocks.find((b) => b.id === blockId);
      if (!block) return s;

      const updateItemInList = (items: Item[]): Item[] => {
        return items.map((item) => {
          if (item.id === itemId) {
            return { ...item, ...updates };
          }
          if (item.sublists.length > 0) {
            return { ...item, sublists: updateItemInList(item.sublists) };
          }
          return item;
        });
      };

      return updateBlock(s, blockId, { items: updateItemInList(block.items) });
    });
  }, []);

  const handleDeleteItem = useCallback((blockId: string, itemId: string) => {
    setState((s) => {
      const block = s.blocks.find((b) => b.id === blockId);
      if (!block) return s;

      const deleteItemFromList = (items: Item[]): Item[] => {
        return items
          .filter((item) => item.id !== itemId)
          .map((item) => ({
            ...item,
            sublists: deleteItemFromList(item.sublists),
          }));
      };

      return updateBlock(s, blockId, { items: deleteItemFromList(block.items) });
    });
  }, []);

  const handleReorderItems = useCallback((blockId: string, sourceIndex: number, destIndex: number) => {
    setState((s) => {
      const block = s.blocks.find((b) => b.id === blockId);
      if (!block) return s;

      const newItems = [...block.items];
      const [removed] = newItems.splice(sourceIndex, 1);
      newItems.splice(destIndex, 0, removed);

      return updateBlock(s, blockId, { items: newItems });
    });
  }, []);

  // Dashboard operations
  const handleAddToDashboard = useCallback((blockId: string) => {
    setState((s) => addToDashboard(s, blockId));
  }, []);

  const handleRemoveFromDashboard = useCallback((blockId: string) => {
    setState((s) => removeFromDashboard(s, blockId));
  }, []);

  // Legacy column operations
  const handleSetColumnLayout = useCallback((layout: '1' | '2' | '3') => {
    setState((s) => setColumnLayout(s, layout));
  }, []);

  const handleSetColumnBlock = useCallback((columnIndex: number, blockId: string | null) => {
    setState((s) => setColumnBlock(s, columnIndex, blockId));
  }, []);

  // New column system operations
  const handleSetColumnCount = useCallback((count: number) => {
    setState((s) => setColumnCount(s, count));
  }, []);

  const handleAddColumn = useCallback((name?: string) => {
    setState((s) => addColumn(s, name));
  }, []);

  const handleRemoveColumn = useCallback((columnId: string) => {
    setState((s) => removeColumn(s, columnId));
  }, []);

  const handleUpdateColumnName = useCallback((columnId: string, name: string) => {
    setState((s) => updateColumnName(s, columnId, name));
  }, []);

  const handleAddBlockToColumn = useCallback((columnId: string, blockId: string, height?: number) => {
    setState((s) => addBlockToColumn(s, columnId, blockId, height));
  }, []);

  const handleRemoveBlockFromColumn = useCallback((columnId: string, instanceId: string) => {
    setState((s) => removeBlockFromColumn(s, columnId, instanceId));
  }, []);

  const handleUpdateBlockInstanceHeight = useCallback((columnId: string, instanceId: string, height: number) => {
    setState((s) => updateBlockInstanceHeight(s, columnId, instanceId, height));
  }, []);

  const handleReorderBlockInstances = useCallback((columnId: string, sourceIndex: number, destIndex: number) => {
    setState((s) => reorderBlockInstances(s, columnId, sourceIndex, destIndex));
  }, []);

  // View operations
  const handleSetCurrentView = useCallback((view: AppState['currentView']) => {
    setState((s) => setCurrentView(s, view));
  }, []);

  const handleSetTheme = useCallback((theme: 'light' | 'dark') => {
    setState((s) => setTheme(s, theme));
  }, []);

  const handleToggleTheme = useCallback(() => {
    setState((s) => setTheme(s, s.theme === 'light' ? 'dark' : 'light'));
  }, []);

  // Transform block type
  const handleTransformBlock = useCallback((blockId: string, newType: BlockType, createCopy: boolean = false) => {
    setState((s) => {
      const block = s.blocks.find((b) => b.id === blockId);
      if (!block) return s;

      if (createCopy) {
        const newBlock: Block = {
          ...JSON.parse(JSON.stringify(block)),
          id: generateId(),
          title: `${block.title} (${newType})`,
          type: newType,
          createdAt: new Date().toISOString(),
          updatedAt: new Date().toISOString(),
        };
        return { ...s, blocks: [...s.blocks, newBlock] };
      }

      return updateBlock(s, blockId, { type: newType });
    });
  }, []);

  return {
    state,
    // Block operations
    addBlock: handleAddBlock,
    updateBlock: handleUpdateBlock,
    deleteBlock: handleDeleteBlock,
    duplicateBlock: handleDuplicateBlock,
    incrementAccess: handleIncrementAccess,
    transformBlock: handleTransformBlock,
    // Item operations
    addItem: handleAddItem,
    updateItem: handleUpdateItem,
    deleteItem: handleDeleteItem,
    reorderItems: handleReorderItems,
    // Dashboard operations
    addToDashboard: handleAddToDashboard,
    removeFromDashboard: handleRemoveFromDashboard,
    // Legacy column operations
    setColumnLayout: handleSetColumnLayout,
    setColumnBlock: handleSetColumnBlock,
    // New column system operations
    setColumnCount: handleSetColumnCount,
    addNewColumn: handleAddColumn,
    removeColumn: handleRemoveColumn,
    updateColumnName: handleUpdateColumnName,
    addBlockToColumn: handleAddBlockToColumn,
    removeBlockFromColumn: handleRemoveBlockFromColumn,
    updateBlockInstanceHeight: handleUpdateBlockInstanceHeight,
    reorderBlockInstances: handleReorderBlockInstances,
    // View operations
    setCurrentView: handleSetCurrentView,
    setTheme: handleSetTheme,
    toggleTheme: handleToggleTheme,
  };
}
