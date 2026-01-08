import { z } from "zod";

// List item types
export type BlockType = 'list' | 'table' | 'task' | 'shopping' | 'directory' | 'knowledge' | 'timeline' | 'inventory' | 'hyperlinks';

// Formatting rule schema
export const formattingRuleSchema = z.object({
  id: z.string(),
  condition: z.string(),
  style: z.object({
    bold: z.boolean().optional(),
    italic: z.boolean().optional(),
    color: z.string().optional(),
    backgroundColor: z.string().optional(),
  }),
});

export type FormattingRule = z.infer<typeof formattingRuleSchema>;

// Item metadata schema
export const itemMetadataSchema = z.object({
  completed: z.boolean().optional(),
  dueDate: z.string().optional(),
  quantity: z.number().optional(),
  category: z.string().optional(),
  // Inventory-specific fields
  inventoryNumber: z.string().optional(),
  qrCodeValue: z.string().optional(),
  qrCodeDataUrl: z.string().optional(),
  // Hyperlinks-specific fields
  url: z.string().optional(),
  aiSummary: z.string().optional(),
  aiSummaryStatus: z.enum(['pending', 'ready', 'error']).optional(),
});

export type ItemMetadata = z.infer<typeof itemMetadataSchema>;

// List item schema
export const itemSchema: z.ZodType<Item> = z.lazy(() =>
  z.object({
    id: z.string(),
    content: z.string(),
    level: z.number().min(0).max(4),
    sublists: z.array(itemSchema),
    metadata: itemMetadataSchema,
    formattingOverrides: z.record(z.any()).optional(),
  })
);

export interface Item {
  id: string;
  content: string;
  level: number;
  sublists: Item[];
  metadata: ItemMetadata;
  formattingOverrides?: Record<string, any>;
}

// Table configuration for special block types
export const tableConfigSchema = z.object({
  nextInventoryNumber: z.number().optional(), // For inventory blocks
  qrPrefix: z.string().optional(), // Prefix for QR codes
}).optional();

export type TableConfig = z.infer<typeof tableConfigSchema>;

// Block/Tile schema
export const blockSchema = z.object({
  id: z.string(),
  title: z.string(),
  type: z.enum(['list', 'table', 'task', 'shopping', 'directory', 'knowledge', 'timeline', 'inventory', 'hyperlinks']),
  borderColor: z.string(),
  items: z.array(itemSchema),
  formattingRules: z.array(formattingRuleSchema),
  accessCount: z.number(),
  isOnDashboard: z.boolean(),
  isMinimized: z.boolean(),
  isPinned: z.boolean(),
  listFormat: z.enum(['bullet', 'numbered', 'lettered', 'outline']).optional(),
  tableConfig: tableConfigSchema,
  createdAt: z.string(),
  updatedAt: z.string(),
});

export type Block = z.infer<typeof blockSchema>;

// Column block instance - represents a block placed in a column with its height
export const columnBlockInstanceSchema = z.object({
  id: z.string(),
  blockId: z.string(),
  height: z.number().min(100).max(2000).optional(), // height in pixels, undefined means auto
});

export type ColumnBlockInstance = z.infer<typeof columnBlockInstanceSchema>;

// Column schema - represents a named column that can contain multiple block instances
export const columnSchema = z.object({
  id: z.string(),
  name: z.string(),
  blockInstances: z.array(columnBlockInstanceSchema),
});

export type Column = z.infer<typeof columnSchema>;

// Master list schema
export const masterListSchema = z.object({
  id: z.string(),
  title: z.string(),
  categoryFilter: z.enum(['task', 'shopping', 'all', 'custom']),
  sourceBlockIds: z.array(z.string()),
  displayRules: z.record(z.any()),
});

export type MasterList = z.infer<typeof masterListSchema>;

// App state schema
export const appStateSchema = z.object({
  blocks: z.array(blockSchema),
  masterLists: z.array(masterListSchema),
  dashboardBlockIds: z.array(z.string()),
  // Legacy column layout (kept for backward compatibility)
  columnLayout: z.enum(['1', '2', '3']),
  columnMode: z.enum(['custom', 'hierarchical']),
  selectedColumnBlocks: z.array(z.string().nullable()),
  // New column system
  columns: z.array(columnSchema),
  columnCount: z.number().min(1).max(10),
  currentView: z.enum(['home', 'dashboard', 'search', 'settings']),
  theme: z.enum(['light', 'dark']),
});

export type AppState = z.infer<typeof appStateSchema>;

// Insert schemas for creating new items
export const insertBlockSchema = blockSchema.omit({ id: true, createdAt: true, updatedAt: true, accessCount: true });
export type InsertBlock = z.infer<typeof insertBlockSchema>;

// InsertItem uses TypeScript's Omit since itemSchema is a lazy schema
export type InsertItem = Omit<Item, 'id'>;

// Default colors for blocks
export const defaultBlockColors = [
  '#3B82F6', // Blue
  '#10B981', // Emerald
  '#F59E0B', // Amber
  '#EF4444', // Red
  '#8B5CF6', // Violet
  '#EC4899', // Pink
  '#06B6D4', // Cyan
  '#84CC16', // Lime
  '#F97316', // Orange
  '#6366F1', // Indigo
];

// Helper to generate unique IDs
export function generateId(): string {
  return `${Date.now()}-${Math.random().toString(36).substr(2, 9)}`;
}

// Helper to create a new block
export function createBlock(title: string, type: BlockType = 'list', borderColor?: string): Block {
  const colorIndex = Math.floor(Math.random() * defaultBlockColors.length);
  
  // Set up table config for inventory blocks
  const tableConfig = type === 'inventory' ? {
    nextInventoryNumber: 1,
    qrPrefix: 'INV',
  } : undefined;
  
  return {
    id: generateId(),
    title,
    type,
    borderColor: borderColor || defaultBlockColors[colorIndex],
    items: [],
    formattingRules: [],
    accessCount: 0,
    isOnDashboard: false,
    isMinimized: false,
    isPinned: false,
    listFormat: 'bullet',
    tableConfig,
    createdAt: new Date().toISOString(),
    updatedAt: new Date().toISOString(),
  };
}

// Helper to create a new item
export function createItem(content: string, level: number = 0): Item {
  return {
    id: generateId(),
    content,
    level,
    sublists: [],
    metadata: {},
  };
}

// Helper to create a new column
export function createColumn(name: string = ''): Column {
  return {
    id: generateId(),
    name,
    blockInstances: [],
  };
}

// Helper to create a column block instance
export function createColumnBlockInstance(blockId: string, height?: number): ColumnBlockInstance {
  return {
    id: generateId(),
    blockId,
    height,
  };
}

// Users table (keeping for compatibility)
import { sql } from "drizzle-orm";
import { pgTable, text, varchar } from "drizzle-orm/pg-core";
import { createInsertSchema } from "drizzle-zod";

export const users = pgTable("users", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  username: text("username").notNull().unique(),
  password: text("password").notNull(),
});

export const insertUserSchema = createInsertSchema(users).pick({
  username: true,
  password: true,
});

export type InsertUser = z.infer<typeof insertUserSchema>;
export type User = typeof users.$inferSelect;
