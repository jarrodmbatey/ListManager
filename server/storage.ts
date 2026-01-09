import { 
  type User, type InsertUser, 
  type ApiToken, type InsertApiToken,
  type CalendarEvent, type InsertCalendarEvent, type UpdateCalendarEvent,
  users, apiTokens, calendarEvents 
} from "@shared/schema";
import { db } from "./db";
import { eq, and, gte, lte, desc } from "drizzle-orm";
import { randomUUID } from "crypto";

export interface IStorage {
  // User methods
  getUser(id: string): Promise<User | undefined>;
  getUserByUsername(username: string): Promise<User | undefined>;
  getUserByEmail(email: string): Promise<User | undefined>;
  createUser(user: InsertUser): Promise<User>;
  
  // API Token methods
  createApiToken(token: InsertApiToken): Promise<ApiToken>;
  getApiTokensByUserId(userId: string): Promise<ApiToken[]>;
  getApiTokenByHash(tokenHash: string): Promise<ApiToken | undefined>;
  deleteApiToken(id: string, userId: string): Promise<boolean>;
  updateApiTokenLastUsed(id: string): Promise<void>;
  
  // Calendar Event methods
  createCalendarEvent(event: InsertCalendarEvent): Promise<CalendarEvent>;
  getCalendarEventById(id: string, userId: string): Promise<CalendarEvent | undefined>;
  getCalendarEventsByUserId(userId: string, start?: Date, end?: Date, limit?: number): Promise<CalendarEvent[]>;
  getCalendarEventByIdempotencyKey(userId: string, idempotencyKey: string): Promise<CalendarEvent | undefined>;
  updateCalendarEvent(id: string, userId: string, updates: UpdateCalendarEvent): Promise<CalendarEvent | undefined>;
  deleteCalendarEvent(id: string, userId: string): Promise<boolean>;
}

export class DatabaseStorage implements IStorage {
  // User methods
  async getUser(id: string): Promise<User | undefined> {
    const [user] = await db.select().from(users).where(eq(users.id, id));
    return user;
  }

  async getUserByUsername(username: string): Promise<User | undefined> {
    const [user] = await db.select().from(users).where(eq(users.username, username));
    return user;
  }

  async getUserByEmail(email: string): Promise<User | undefined> {
    const [user] = await db.select().from(users).where(eq(users.email, email));
    return user;
  }

  async createUser(insertUser: InsertUser): Promise<User> {
    const [user] = await db.insert(users).values(insertUser).returning();
    return user;
  }

  // API Token methods
  async createApiToken(token: InsertApiToken): Promise<ApiToken> {
    const [apiToken] = await db.insert(apiTokens).values(token).returning();
    return apiToken;
  }

  async getApiTokensByUserId(userId: string): Promise<ApiToken[]> {
    return db.select().from(apiTokens).where(eq(apiTokens.userId, userId)).orderBy(desc(apiTokens.createdAt));
  }

  async getApiTokenByHash(tokenHash: string): Promise<ApiToken | undefined> {
    const [token] = await db.select().from(apiTokens).where(eq(apiTokens.tokenHash, tokenHash));
    return token;
  }

  async deleteApiToken(id: string, userId: string): Promise<boolean> {
    const result = await db.delete(apiTokens).where(and(eq(apiTokens.id, id), eq(apiTokens.userId, userId))).returning();
    return result.length > 0;
  }

  async updateApiTokenLastUsed(id: string): Promise<void> {
    await db.update(apiTokens).set({ lastUsedAt: new Date() }).where(eq(apiTokens.id, id));
  }

  // Calendar Event methods
  async createCalendarEvent(event: InsertCalendarEvent): Promise<CalendarEvent> {
    const [calendarEvent] = await db.insert(calendarEvents).values(event).returning();
    return calendarEvent;
  }

  async getCalendarEventById(id: string, userId: string): Promise<CalendarEvent | undefined> {
    const [event] = await db.select().from(calendarEvents).where(
      and(eq(calendarEvents.id, id), eq(calendarEvents.userId, userId))
    );
    return event;
  }

  async getCalendarEventsByUserId(userId: string, start?: Date, end?: Date, limit: number = 100): Promise<CalendarEvent[]> {
    let conditions = [eq(calendarEvents.userId, userId)];
    
    if (start) {
      conditions.push(gte(calendarEvents.start, start));
    }
    if (end) {
      conditions.push(lte(calendarEvents.start, end));
    }

    return db.select()
      .from(calendarEvents)
      .where(and(...conditions))
      .orderBy(calendarEvents.start)
      .limit(limit);
  }

  async getCalendarEventByIdempotencyKey(userId: string, idempotencyKey: string): Promise<CalendarEvent | undefined> {
    const [event] = await db.select().from(calendarEvents).where(
      and(eq(calendarEvents.userId, userId), eq(calendarEvents.idempotencyKey, idempotencyKey))
    );
    return event;
  }

  async updateCalendarEvent(id: string, userId: string, updates: UpdateCalendarEvent): Promise<CalendarEvent | undefined> {
    const updateData: any = { ...updates, updatedAt: new Date() };
    
    if (updates.start) {
      updateData.start = new Date(updates.start);
    }
    if (updates.end) {
      updateData.end = new Date(updates.end);
    }

    const [event] = await db.update(calendarEvents)
      .set(updateData)
      .where(and(eq(calendarEvents.id, id), eq(calendarEvents.userId, userId)))
      .returning();
    
    return event;
  }

  async deleteCalendarEvent(id: string, userId: string): Promise<boolean> {
    const result = await db.delete(calendarEvents).where(
      and(eq(calendarEvents.id, id), eq(calendarEvents.userId, userId))
    ).returning();
    return result.length > 0;
  }
}

export const storage = new DatabaseStorage();
