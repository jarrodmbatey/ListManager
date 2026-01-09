import { Block, MasterList, AppState, Column, ColumnBlockInstance, generateId, createBlock, createColumn, createColumnBlockInstance } from "@shared/schema";

const STORAGE_KEY = "concurrent-list-manager";

// Default app state
const defaultAppState: AppState = {
  blocks: [],
  masterLists: [],
  dashboardBlockIds: [],
  columnLayout: '1',
  columnMode: 'custom',
  selectedColumnBlocks: [null, null, null],
  columns: [],
  columnCount: 1,
  currentView: 'lists',
  theme: 'light',
};

// Migration: Convert legacy selectedColumnBlocks to new column system
function migrateToNewColumnSystem(state: Partial<AppState>): AppState {
  const migrated = { ...defaultAppState, ...state };
  
  // Check if we have valid new column structure (columns with block instances)
  const hasValidNewColumns = migrated.columns && 
    migrated.columns.length > 0 && 
    migrated.columns.some(col => col.blockInstances && col.blockInstances.length > 0);
  
  if (hasValidNewColumns) {
    return migrated as AppState;
  }
  
  // Migrate from legacy selectedColumnBlocks if they exist
  if (state.selectedColumnBlocks && state.selectedColumnBlocks.some(id => id !== null)) {
    const legacyColumnCount = parseInt(state.columnLayout || '1');
    const columns: Column[] = [];
    
    for (let i = 0; i < legacyColumnCount; i++) {
      const blockId = state.selectedColumnBlocks[i];
      const column = createColumn(`Column ${i + 1}`);
      
      if (blockId) {
        column.blockInstances.push(createColumnBlockInstance(blockId));
      }
      
      columns.push(column);
    }
    
    migrated.columns = columns;
    migrated.columnCount = legacyColumnCount;
  } else if (!migrated.columns || migrated.columns.length === 0) {
    // No legacy data and no columns, create a single empty column
    migrated.columns = [createColumn('Column 1')];
    migrated.columnCount = 1;
  }
  
  return migrated as AppState;
}

// Load state from localStorage
export function loadAppState(): AppState {
  try {
    const stored = localStorage.getItem(STORAGE_KEY);
    if (stored) {
      const parsed = JSON.parse(stored);
      return migrateToNewColumnSystem(parsed);
    }
  } catch (error) {
    console.error("Failed to load app state:", error);
  }
  return migrateToNewColumnSystem({});
}

// Save state to localStorage
export function saveAppState(state: AppState): void {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
  } catch (error) {
    console.error("Failed to save app state:", error);
  }
}

// Block operations
export function addBlock(state: AppState, block: Block): AppState {
  return {
    ...state,
    blocks: [...state.blocks, block],
  };
}

export function updateBlock(state: AppState, blockId: string, updates: Partial<Block>): AppState {
  return {
    ...state,
    blocks: state.blocks.map((b) =>
      b.id === blockId ? { ...b, ...updates, updatedAt: new Date().toISOString() } : b
    ),
  };
}

export function deleteBlock(state: AppState, blockId: string): AppState {
  return {
    ...state,
    blocks: state.blocks.filter((b) => b.id !== blockId),
    dashboardBlockIds: state.dashboardBlockIds.filter((id) => id !== blockId),
    selectedColumnBlocks: state.selectedColumnBlocks.map((id) => (id === blockId ? null : id)),
    // Also remove from new column system
    columns: state.columns.map(col => ({
      ...col,
      blockInstances: col.blockInstances.filter(bi => bi.blockId !== blockId)
    })),
  };
}

export function duplicateBlock(state: AppState, blockId: string): AppState {
  const block = state.blocks.find((b) => b.id === blockId);
  if (!block) return state;
  
  const newBlock: Block = {
    ...JSON.parse(JSON.stringify(block)),
    id: generateId(),
    title: `${block.title} (Copy)`,
    createdAt: new Date().toISOString(),
    updatedAt: new Date().toISOString(),
  };
  
  return {
    ...state,
    blocks: [...state.blocks, newBlock],
  };
}

export function incrementAccessCount(state: AppState, blockId: string): AppState {
  return {
    ...state,
    blocks: state.blocks.map((b) =>
      b.id === blockId ? { ...b, accessCount: b.accessCount + 1 } : b
    ),
  };
}

// Dashboard operations
export function addToDashboard(state: AppState, blockId: string): AppState {
  if (state.dashboardBlockIds.includes(blockId)) return state;
  return {
    ...state,
    dashboardBlockIds: [...state.dashboardBlockIds, blockId],
    blocks: state.blocks.map((b) =>
      b.id === blockId ? { ...b, isOnDashboard: true } : b
    ),
  };
}

export function removeFromDashboard(state: AppState, blockId: string): AppState {
  return {
    ...state,
    dashboardBlockIds: state.dashboardBlockIds.filter((id) => id !== blockId),
    blocks: state.blocks.map((b) =>
      b.id === blockId ? { ...b, isOnDashboard: false } : b
    ),
  };
}

// Legacy column operations (kept for backward compatibility)
export function setColumnLayout(state: AppState, layout: '1' | '2' | '3'): AppState {
  return { ...state, columnLayout: layout };
}

export function setColumnBlock(state: AppState, columnIndex: number, blockId: string | null): AppState {
  const newSelectedBlocks = [...state.selectedColumnBlocks];
  newSelectedBlocks[columnIndex] = blockId;
  return { ...state, selectedColumnBlocks: newSelectedBlocks };
}

// New column system operations
export function setColumnCount(state: AppState, count: number): AppState {
  const clampedCount = Math.max(1, Math.min(10, count));
  const newColumns = [...state.columns];
  
  // Add new columns if needed
  while (newColumns.length < clampedCount) {
    newColumns.push(createColumn(`Column ${newColumns.length + 1}`));
  }
  
  // Remove excess columns if needed (from the end)
  while (newColumns.length > clampedCount) {
    newColumns.pop();
  }
  
  return { ...state, columns: newColumns, columnCount: clampedCount };
}

export function addColumn(state: AppState, name?: string): AppState {
  if (state.columnCount >= 10) return state;
  
  const newColumn = createColumn(name || `Column ${state.columns.length + 1}`);
  return {
    ...state,
    columns: [...state.columns, newColumn],
    columnCount: state.columnCount + 1,
  };
}

export function removeColumn(state: AppState, columnId: string): AppState {
  if (state.columnCount <= 1) return state;
  
  return {
    ...state,
    columns: state.columns.filter(col => col.id !== columnId),
    columnCount: state.columnCount - 1,
  };
}

export function updateColumnName(state: AppState, columnId: string, name: string): AppState {
  return {
    ...state,
    columns: state.columns.map(col =>
      col.id === columnId ? { ...col, name } : col
    ),
  };
}

export function addBlockToColumn(state: AppState, columnId: string, blockId: string, height?: number): AppState {
  const instance = createColumnBlockInstance(blockId, height);
  return {
    ...state,
    columns: state.columns.map(col =>
      col.id === columnId
        ? { ...col, blockInstances: [...col.blockInstances, instance] }
        : col
    ),
  };
}

export function removeBlockFromColumn(state: AppState, columnId: string, instanceId: string): AppState {
  return {
    ...state,
    columns: state.columns.map(col =>
      col.id === columnId
        ? { ...col, blockInstances: col.blockInstances.filter(bi => bi.id !== instanceId) }
        : col
    ),
  };
}

export function updateBlockInstanceHeight(state: AppState, columnId: string, instanceId: string, height: number): AppState {
  return {
    ...state,
    columns: state.columns.map(col =>
      col.id === columnId
        ? {
            ...col,
            blockInstances: col.blockInstances.map(bi =>
              bi.id === instanceId ? { ...bi, height } : bi
            ),
          }
        : col
    ),
  };
}

export function reorderBlockInstances(state: AppState, columnId: string, sourceIndex: number, destIndex: number): AppState {
  const column = state.columns.find(col => col.id === columnId);
  if (!column) return state;
  
  const newInstances = [...column.blockInstances];
  const [removed] = newInstances.splice(sourceIndex, 1);
  newInstances.splice(destIndex, 0, removed);
  
  return {
    ...state,
    columns: state.columns.map(col =>
      col.id === columnId ? { ...col, blockInstances: newInstances } : col
    ),
  };
}

// View operations
export function setCurrentView(state: AppState, view: AppState['currentView']): AppState {
  return { ...state, currentView: view };
}

export function setTheme(state: AppState, theme: 'light' | 'dark'): AppState {
  return { ...state, theme };
}

// Sort blocks by access count (smart sorting)
export function getSortedBlocks(blocks: Block[]): Block[] {
  return [...blocks].sort((a, b) => {
    if (a.isPinned && !b.isPinned) return -1;
    if (!a.isPinned && b.isPinned) return 1;
    return b.accessCount - a.accessCount;
  });
}

// Search blocks and items
export function searchBlocksAndItems(
  blocks: Block[],
  query: string
): { blockId: string; blockTitle: string; itemId?: string; content: string; path: string[] }[] {
  const results: { blockId: string; blockTitle: string; itemId?: string; content: string; path: string[] }[] = [];
  const lowerQuery = query.toLowerCase();
  
  for (const block of blocks) {
    if (block.title.toLowerCase().includes(lowerQuery)) {
      results.push({
        blockId: block.id,
        blockTitle: block.title,
        content: block.title,
        path: [],
      });
    }
    
    const searchItems = (items: Block['items'], path: string[]) => {
      for (const item of items) {
        if (item.content.toLowerCase().includes(lowerQuery)) {
          results.push({
            blockId: block.id,
            blockTitle: block.title,
            itemId: item.id,
            content: item.content,
            path: [...path],
          });
        }
        if (item.sublists.length > 0) {
          searchItems(item.sublists, [...path, item.content]);
        }
      }
    };
    
    searchItems(block.items, [block.title]);
  }
  
  return results;
}
