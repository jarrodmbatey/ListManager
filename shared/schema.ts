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
  // Timeline-specific fields
  timelineUser: z.string().optional(),
  timelineCategory: z.string().optional(),
  timelineStartDate: z.string().optional(),
  timelineEndDate: z.string().optional(),
  // General fields for timeline events
  description: z.string().optional(),
  location: z.string().optional(),
  notes: z.string().optional(),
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

// Default timeline categories (lowercase to match Category union in dateScale.ts)
export const defaultTimelineCategories = ['jobs', 'homes', 'relationships', 'lifeline'];

// Timeline types for the modular timeline system
export type TimelineType = 'general' | 'planner';

// Timeline item schema (date-based events within a timeline)
export const timelineItemSchema = z.object({
  id: z.string(),
  timelineId: z.string(),
  title: z.string(),
  startDate: z.string(), // ISO date string
  endDate: z.string().optional(), // Optional end date
  metadata: z.object({
    description: z.string().optional(),
    location: z.string().optional(),
    notes: z.string().optional(),
    progress: z.number().min(0).max(100).optional(), // For planner tasks
  }),
});

export type TimelineItem = z.infer<typeof timelineItemSchema>;

// Timeline schema (modular timeline that can be layered)
export const timelineSchema = z.object({
  id: z.string(),
  name: z.string(),
  type: z.enum(['general', 'planner']),
  color: z.string(),
  isVisible: z.boolean(),
  isBaseLifeline: z.boolean(), // True for the permanent base lifeline
  order: z.number(), // Vertical ordering
  items: z.array(timelineItemSchema),
  createdAt: z.string(),
  updatedAt: z.string(),
});

export type Timeline = z.infer<typeof timelineSchema>;

// Timelines state schema (stored in localStorage)
export const timelinesStateSchema = z.object({
  timelines: z.array(timelineSchema),
  birthDate: z.string().optional(), // User's birth date for timeline baseline
});

export type TimelinesState = z.infer<typeof timelinesStateSchema>;

// Helper to create a new timeline
export function createTimeline(
  name: string,
  type: TimelineType = 'general',
  isBaseLifeline: boolean = false,
  color?: string
): Timeline {
  const colorIndex = Math.floor(Math.random() * defaultBlockColors.length);
  return {
    id: generateId(),
    name,
    type,
    color: color || defaultBlockColors[colorIndex],
    isVisible: true,
    isBaseLifeline,
    order: 0,
    items: [],
    createdAt: new Date().toISOString(),
    updatedAt: new Date().toISOString(),
  };
}

// Helper to create a new timeline item
export function createTimelineItem(
  timelineId: string,
  title: string,
  startDate: string,
  endDate?: string
): TimelineItem {
  return {
    id: generateId(),
    timelineId,
    title,
    startDate,
    endDate,
    metadata: {},
  };
}

// Default base lifeline color
export const BASE_LIFELINE_COLOR = 'hsl(var(--foreground))';

// Table configuration for special block types
export const tableConfigSchema = z.object({
  nextInventoryNumber: z.number().optional(), // For inventory blocks
  qrPrefix: z.string().optional(), // Prefix for QR codes
  timelineCategories: z.array(z.string()).optional(), // For timeline blocks - includes custom categories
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
  currentView: z.enum(['lists', 'dashboard', 'search', 'settings']),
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
  
  // Set up table config based on block type
  let tableConfig: TableConfig = undefined;
  
  if (type === 'inventory') {
    tableConfig = {
      nextInventoryNumber: 1,
      qrPrefix: 'INV',
    };
  } else if (type === 'timeline') {
    tableConfig = {
      timelineCategories: [...defaultTimelineCategories],
    };
  }
  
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

// Database tables
import { sql } from "drizzle-orm";
import { pgTable, text, varchar, timestamp, boolean, integer, index } from "drizzle-orm/pg-core";
import { createInsertSchema } from "drizzle-zod";

// Users table
export const users = pgTable("users", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  username: text("username").notNull().unique(),
  email: text("email").unique(),
  password: text("password"), // null for OAuth-only accounts
  birthday: text("birthday").notNull(), // ISO date string for timeline baseline
  displayName: text("display_name"),
  oauthProvider: text("oauth_provider"), // 'apple', 'google', or null for email/password
  oauthSubject: text("oauth_subject"), // Provider's unique user ID
  createdAt: timestamp("created_at").defaultNow().notNull(),
});

export const insertUserSchema = createInsertSchema(users).pick({
  username: true,
  email: true,
  password: true,
  birthday: true,
  displayName: true,
  oauthProvider: true,
  oauthSubject: true,
});

export type InsertUser = z.infer<typeof insertUserSchema>;
export type User = typeof users.$inferSelect;

// Auth request schemas
export const signupRequestSchema = z.object({
  email: z.string().email("Please enter a valid email"),
  password: z.string().min(6, "Password must be at least 6 characters"),
  birthday: z.string().regex(/^\d{4}-\d{2}-\d{2}$/, "Birthday must be in YYYY-MM-DD format"),
  displayName: z.string().optional(),
});

export const loginRequestSchema = z.object({
  email: z.string().email("Please enter a valid email"),
  password: z.string().min(1, "Password is required"),
});

export const oauthCallbackSchema = z.object({
  provider: z.enum(['apple', 'google']),
  idToken: z.string(),
  birthday: z.string().regex(/^\d{4}-\d{2}-\d{2}$/, "Birthday must be in YYYY-MM-DD format"),
});

export type SignupRequest = z.infer<typeof signupRequestSchema>;
export type LoginRequest = z.infer<typeof loginRequestSchema>;
export type OAuthCallbackRequest = z.infer<typeof oauthCallbackSchema>;

// API Tokens table for GPT Action authentication
export const apiTokens = pgTable("api_tokens", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  userId: varchar("user_id").notNull().references(() => users.id, { onDelete: "cascade" }),
  name: text("name").notNull(),
  tokenHash: text("token_hash").notNull(),
  lastUsedAt: timestamp("last_used_at"),
  createdAt: timestamp("created_at").defaultNow().notNull(),
}, (table) => [
  index("api_tokens_user_id_idx").on(table.userId),
]);

export const insertApiTokenSchema = createInsertSchema(apiTokens).pick({
  userId: true,
  name: true,
  tokenHash: true,
});

export type InsertApiToken = z.infer<typeof insertApiTokenSchema>;
export type ApiToken = typeof apiTokens.$inferSelect;

// Calendar Events table
export const calendarEvents = pgTable("calendar_events", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  userId: varchar("user_id").notNull().references(() => users.id, { onDelete: "cascade" }),
  title: text("title").notNull(),
  start: timestamp("start", { withTimezone: true }).notNull(),
  end: timestamp("end_time", { withTimezone: true }),
  timezone: text("timezone").default("America/New_York").notNull(),
  notes: text("notes"),
  location: text("location"),
  allDay: boolean("all_day").default(false),
  idempotencyKey: text("idempotency_key"),
  createdAt: timestamp("created_at").defaultNow().notNull(),
  updatedAt: timestamp("updated_at").defaultNow().notNull(),
}, (table) => [
  index("calendar_events_user_id_idx").on(table.userId),
  index("calendar_events_start_idx").on(table.start),
  index("calendar_events_idempotency_idx").on(table.userId, table.idempotencyKey),
]);

export const insertCalendarEventSchema = createInsertSchema(calendarEvents).omit({
  id: true,
  createdAt: true,
  updatedAt: true,
});

export const updateCalendarEventSchema = insertCalendarEventSchema.partial().omit({
  userId: true,
  idempotencyKey: true,
});

export type InsertCalendarEvent = z.infer<typeof insertCalendarEventSchema>;
export type UpdateCalendarEvent = z.infer<typeof updateCalendarEventSchema>;
export type CalendarEvent = typeof calendarEvents.$inferSelect;

// API request/response schemas for validation
export const createEventRequestSchema = z.object({
  title: z.string().min(1, "Title is required"),
  start: z.string().datetime({ message: "Start must be ISO-8601 datetime" }),
  end: z.string().datetime({ message: "End must be ISO-8601 datetime" }).optional(),
  timezone: z.string().default("America/New_York"),
  notes: z.string().optional(),
  location: z.string().optional(),
  allDay: z.boolean().optional(),
});

export const updateEventRequestSchema = createEventRequestSchema.partial();

export type CreateEventRequest = z.infer<typeof createEventRequestSchema>;
export type UpdateEventRequest = z.infer<typeof updateEventRequestSchema>;
