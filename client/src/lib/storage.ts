import { Block, MasterList, AppState, generateId, createBlock } from "@shared/schema";

const STORAGE_KEY = "concurrent-list-manager";

// Default app state
const defaultAppState: AppState = {
  blocks: [],
  masterLists: [],
  dashboardBlockIds: [],
  columnLayout: '1',
  columnMode: 'custom',
  selectedColumnBlocks: [null, null, null],
  currentView: 'home',
  theme: 'light',
};

// Load state from localStorage
export function loadAppState(): AppState {
  try {
    const stored = localStorage.getItem(STORAGE_KEY);
    if (stored) {
      const parsed = JSON.parse(stored);
      return { ...defaultAppState, ...parsed };
    }
  } catch (error) {
    console.error("Failed to load app state:", error);
  }
  return defaultAppState;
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

// Column operations
export function setColumnLayout(state: AppState, layout: '1' | '2' | '3'): AppState {
  return { ...state, columnLayout: layout };
}

export function setColumnBlock(state: AppState, columnIndex: number, blockId: string | null): AppState {
  const newSelectedBlocks = [...state.selectedColumnBlocks];
  newSelectedBlocks[columnIndex] = blockId;
  return { ...state, selectedColumnBlocks: newSelectedBlocks };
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
