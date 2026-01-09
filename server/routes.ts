import type { Express, Request, Response } from "express";
import { createServer, type Server } from "http";
import { storage } from "./storage";
import { authenticateApiToken, requireSessionAuth, hashPassword, comparePasswords, generateApiToken, hashApiToken } from "./auth";
import { createEventRequestSchema, updateEventRequestSchema, signupRequestSchema, loginRequestSchema } from "@shared/schema";
import { z } from "zod";

async function seedAdminAccount() {
  try {
    const existingAdmin = await storage.getUserByEmail("admin@admin.com");
    if (!existingAdmin) {
      const hashedPassword = await hashPassword("admin");
      await storage.createUser({
        username: "admin",
        email: "admin@admin.com",
        password: hashedPassword,
        birthday: "1988-09-22",
        displayName: "Admin",
      });
      console.log("Admin account created: admin@admin.com");
    }
  } catch (error) {
    console.error("Failed to seed admin account:", error);
  }
}

export async function registerRoutes(
  httpServer: Server,
  app: Express
): Promise<Server> {
  
  await seedAdminAccount();
  
  // ============================================
  // Session-based UI Authentication
  // ============================================
  
  app.post("/api/ui/auth/signup", async (req: Request, res: Response) => {
    try {
      const parsed = signupRequestSchema.safeParse(req.body);
      if (!parsed.success) {
        return res.status(400).json({ error: "Validation failed", details: parsed.error.issues });
      }
      
      const { email, password, birthday, displayName } = parsed.data;
      
      const existingUser = await storage.getUserByEmail(email);
      if (existingUser) {
        return res.status(400).json({ error: "Email already registered" });
      }
      
      const hashedPassword = await hashPassword(password);
      const username = email.split("@")[0] + "_" + Date.now().toString(36);
      
      const user = await storage.createUser({ 
        username, 
        email,
        password: hashedPassword,
        birthday,
        displayName: displayName || email.split("@")[0],
      });
      
      await new Promise<void>((resolve, reject) => {
        req.session.regenerate((err) => {
          if (err) reject(err);
          else resolve();
        });
      });
      
      req.session.userId = user.id;
      req.session.username = user.username;
      
      await new Promise<void>((resolve, reject) => {
        req.session.save((err) => {
          if (err) reject(err);
          else resolve();
        });
      });
      
      res.status(201).json({ 
        user: { 
          id: user.id, 
          email: user.email, 
          displayName: user.displayName,
          birthday: user.birthday 
        } 
      });
    } catch (error) {
      console.error("Signup error:", error);
      res.status(500).json({ error: "Signup failed" });
    }
  });

  app.post("/api/ui/auth/login", async (req: Request, res: Response) => {
    try {
      const parsed = loginRequestSchema.safeParse(req.body);
      if (!parsed.success) {
        return res.status(400).json({ error: "Validation failed", details: parsed.error.issues });
      }
      
      const { email, password } = parsed.data;
      
      const user = await storage.getUserByEmail(email);
      if (!user || !user.password) {
        return res.status(401).json({ error: "Invalid credentials" });
      }
      
      const validPassword = await comparePasswords(password, user.password);
      if (!validPassword) {
        return res.status(401).json({ error: "Invalid credentials" });
      }
      
      await new Promise<void>((resolve, reject) => {
        req.session.regenerate((err) => {
          if (err) reject(err);
          else resolve();
        });
      });
      
      req.session.userId = user.id;
      req.session.username = user.username;
      
      await new Promise<void>((resolve, reject) => {
        req.session.save((err) => {
          if (err) reject(err);
          else resolve();
        });
      });
      
      res.json({ 
        user: { 
          id: user.id, 
          email: user.email, 
          displayName: user.displayName,
          birthday: user.birthday 
        } 
      });
    } catch (error) {
      console.error("Login error:", error);
      res.status(500).json({ error: "Login failed" });
    }
  });

  app.post("/api/ui/auth/logout", (req: Request, res: Response) => {
    req.session.destroy((err) => {
      if (err) {
        return res.status(500).json({ error: "Logout failed" });
      }
      res.json({ success: true });
    });
  });

  app.get("/api/ui/auth/me", async (req: Request, res: Response) => {
    if (!req.session.userId) {
      return res.json({ user: null });
    }
    
    try {
      const user = await storage.getUser(req.session.userId);
      if (!user) {
        req.session.destroy(() => {});
        return res.json({ user: null });
      }
      res.json({ 
        user: { 
          id: user.id, 
          email: user.email,
          displayName: user.displayName,
          birthday: user.birthday 
        } 
      });
    } catch (error) {
      res.json({ user: null });
    }
  });

  // ============================================
  // UI Calendar Events (Session-authenticated)
  // ============================================
  
  app.get("/api/ui/events", requireSessionAuth, async (req: Request, res: Response) => {
    try {
      const { start, end, limit } = req.query;
      
      const startDate = start ? new Date(start as string) : undefined;
      const endDate = end ? new Date(end as string) : undefined;
      const limitNum = limit ? parseInt(limit as string, 10) : 100;
      
      if (startDate && isNaN(startDate.getTime())) {
        return res.status(400).json({ error: "Invalid start date format" });
      }
      if (endDate && isNaN(endDate.getTime())) {
        return res.status(400).json({ error: "Invalid end date format" });
      }
      
      const events = await storage.getCalendarEventsByUserId(req.user!.id, startDate, endDate, limitNum);
      
      res.json(events.map(formatEventResponse));
    } catch (error) {
      console.error("Event listing error:", error);
      res.status(500).json({ error: "Failed to list events" });
    }
  });

  app.post("/api/ui/events", requireSessionAuth, async (req: Request, res: Response) => {
    try {
      const parsed = createEventRequestSchema.safeParse(req.body);
      if (!parsed.success) {
        return res.status(400).json({ error: "Validation failed", details: parsed.error.issues });
      }
      
      const { title, start, end, timezone, notes, location, allDay } = parsed.data;
      
      if (end) {
        const startDate = new Date(start);
        const endDate = new Date(end);
        if (endDate <= startDate) {
          return res.status(400).json({ error: "End time must be after start time" });
        }
      }
      
      const event = await storage.createCalendarEvent({
        userId: req.user!.id,
        title,
        start: new Date(start),
        end: end ? new Date(end) : null,
        timezone: timezone || "America/New_York",
        notes: notes || null,
        location: location || null,
        allDay: allDay || false,
        idempotencyKey: null,
      });
      
      res.status(201).json(formatEventResponse(event));
    } catch (error) {
      console.error("Event creation error:", error);
      res.status(500).json({ error: "Failed to create event" });
    }
  });

  app.patch("/api/ui/events/:id", requireSessionAuth, async (req: Request, res: Response) => {
    try {
      const parsed = updateEventRequestSchema.safeParse(req.body);
      if (!parsed.success) {
        return res.status(400).json({ error: "Validation failed", details: parsed.error.issues });
      }
      
      const existingEvent = await storage.getCalendarEventById(req.params.id, req.user!.id);
      if (!existingEvent) {
        return res.status(404).json({ error: "Event not found" });
      }
      
      const updateData = {
        ...parsed.data,
        start: parsed.data.start ? new Date(parsed.data.start) : undefined,
        end: parsed.data.end ? new Date(parsed.data.end) : parsed.data.end === null ? null : undefined,
        notes: parsed.data.notes !== undefined ? parsed.data.notes : undefined,
        location: parsed.data.location !== undefined ? parsed.data.location : undefined,
      };
      
      const event = await storage.updateCalendarEvent(req.params.id, req.user!.id, updateData);
      
      if (!event) {
        return res.status(404).json({ error: "Event not found" });
      }
      
      res.json(formatEventResponse(event));
    } catch (error) {
      console.error("Event update error:", error);
      res.status(500).json({ error: "Failed to update event" });
    }
  });

  app.delete("/api/ui/events/:id", requireSessionAuth, async (req: Request, res: Response) => {
    try {
      const deleted = await storage.deleteCalendarEvent(req.params.id, req.user!.id);
      
      if (!deleted) {
        return res.status(404).json({ error: "Event not found" });
      }
      
      res.status(204).send();
    } catch (error) {
      console.error("Event deletion error:", error);
      res.status(500).json({ error: "Failed to delete event" });
    }
  });

  // ============================================
  // UI API Token Management (Session-authenticated)
  // ============================================
  
  app.get("/api/ui/tokens", requireSessionAuth, async (req: Request, res: Response) => {
    try {
      const tokens = await storage.getApiTokensByUserId(req.user!.id);
      
      res.json(tokens.map(t => ({
        id: t.id,
        name: t.name,
        lastUsedAt: t.lastUsedAt,
        createdAt: t.createdAt,
      })));
    } catch (error) {
      console.error("Token listing error:", error);
      res.status(500).json({ error: "Failed to list tokens" });
    }
  });

  app.post("/api/ui/tokens", requireSessionAuth, async (req: Request, res: Response) => {
    try {
      const { name } = req.body;
      
      if (!name) {
        return res.status(400).json({ error: "Token name is required" });
      }
      
      const token = generateApiToken();
      const tokenHash = hashApiToken(token);
      
      const apiToken = await storage.createApiToken({
        userId: req.user!.id,
        name,
        tokenHash,
      });
      
      res.status(201).json({ 
        id: apiToken.id, 
        name: apiToken.name, 
        token,
        createdAt: apiToken.createdAt 
      });
    } catch (error) {
      console.error("Token creation error:", error);
      res.status(500).json({ error: "Failed to create token" });
    }
  });

  app.delete("/api/ui/tokens/:id", requireSessionAuth, async (req: Request, res: Response) => {
    try {
      const deleted = await storage.deleteApiToken(req.params.id, req.user!.id);
      
      if (!deleted) {
        return res.status(404).json({ error: "Token not found" });
      }
      
      res.status(204).send();
    } catch (error) {
      console.error("Token deletion error:", error);
      res.status(500).json({ error: "Failed to delete token" });
    }
  });

  // ============================================
  // Legacy User Registration & Login (for API token auth flow)
  // ============================================
  
  app.post("/api/auth/register", async (req: Request, res: Response) => {
    try {
      const { username, password, birthday, email } = req.body;
      
      if (!username || !password) {
        return res.status(400).json({ error: "Username and password are required" });
      }
      
      const existingUser = await storage.getUserByUsername(username);
      if (existingUser) {
        return res.status(400).json({ error: "Username already exists" });
      }
      
      const hashedPassword = await hashPassword(password);
      const user = await storage.createUser({ 
        username, 
        email: email || null,
        password: hashedPassword,
        birthday: birthday || "1990-01-01",
        displayName: username,
      });
      
      res.status(201).json({ id: user.id, username: user.username });
    } catch (error) {
      console.error("Registration error:", error);
      res.status(500).json({ error: "Registration failed" });
    }
  });

  app.post("/api/auth/login", async (req: Request, res: Response) => {
    try {
      const { username, password } = req.body;
      
      if (!username || !password) {
        return res.status(400).json({ error: "Username and password are required" });
      }
      
      const user = await storage.getUserByUsername(username);
      if (!user || !user.password) {
        return res.status(401).json({ error: "Invalid credentials" });
      }
      
      const validPassword = await comparePasswords(password, user.password);
      if (!validPassword) {
        return res.status(401).json({ error: "Invalid credentials" });
      }
      
      const token = generateApiToken();
      const tokenHash = hashApiToken(token);
      
      await storage.createApiToken({
        userId: user.id,
        name: "Login Token",
        tokenHash,
      });
      
      res.json({ token, user: { id: user.id, username: user.username } });
    } catch (error) {
      console.error("Login error:", error);
      res.status(500).json({ error: "Login failed" });
    }
  });

  // ============================================
  // API Token Management (authenticated)
  // ============================================
  
  app.post("/api/tokens", authenticateApiToken, async (req: Request, res: Response) => {
    try {
      const { name } = req.body;
      
      if (!name) {
        return res.status(400).json({ error: "Token name is required" });
      }
      
      const token = generateApiToken();
      const tokenHash = hashApiToken(token);
      
      const apiToken = await storage.createApiToken({
        userId: req.user!.id,
        name,
        tokenHash,
      });
      
      res.status(201).json({ 
        id: apiToken.id, 
        name: apiToken.name, 
        token,
        createdAt: apiToken.createdAt 
      });
    } catch (error) {
      console.error("Token creation error:", error);
      res.status(500).json({ error: "Failed to create token" });
    }
  });

  app.get("/api/tokens", authenticateApiToken, async (req: Request, res: Response) => {
    try {
      const tokens = await storage.getApiTokensByUserId(req.user!.id);
      
      res.json(tokens.map(t => ({
        id: t.id,
        name: t.name,
        lastUsedAt: t.lastUsedAt,
        createdAt: t.createdAt,
      })));
    } catch (error) {
      console.error("Token listing error:", error);
      res.status(500).json({ error: "Failed to list tokens" });
    }
  });

  app.delete("/api/tokens/:id", authenticateApiToken, async (req: Request, res: Response) => {
    try {
      const deleted = await storage.deleteApiToken(req.params.id, req.user!.id);
      
      if (!deleted) {
        return res.status(404).json({ error: "Token not found" });
      }
      
      res.status(204).send();
    } catch (error) {
      console.error("Token deletion error:", error);
      res.status(500).json({ error: "Failed to delete token" });
    }
  });

  // ============================================
  // Calendar Events API (for Custom GPT Actions)
  // ============================================
  
  app.post("/api/events", authenticateApiToken, async (req: Request, res: Response) => {
    try {
      const idempotencyKey = req.headers["idempotency-key"] as string | undefined;
      
      if (idempotencyKey) {
        const existingEvent = await storage.getCalendarEventByIdempotencyKey(req.user!.id, idempotencyKey);
        if (existingEvent) {
          return res.status(200).json(formatEventResponse(existingEvent));
        }
      }
      
      const parsed = createEventRequestSchema.safeParse(req.body);
      if (!parsed.success) {
        return res.status(400).json({ error: "Validation failed", details: parsed.error.issues });
      }
      
      const { title, start, end, timezone, notes, location, allDay } = parsed.data;
      
      if (end) {
        const startDate = new Date(start);
        const endDate = new Date(end);
        if (endDate <= startDate) {
          return res.status(400).json({ error: "End time must be after start time" });
        }
        const durationMs = endDate.getTime() - startDate.getTime();
        const maxDurationMs = 7 * 24 * 60 * 60 * 1000;
        if (!allDay && durationMs > maxDurationMs) {
          return res.status(400).json({ error: "Event duration cannot exceed 7 days (unless all-day)" });
        }
      }
      
      const event = await storage.createCalendarEvent({
        userId: req.user!.id,
        title,
        start: new Date(start),
        end: end ? new Date(end) : null,
        timezone: timezone || "America/New_York",
        notes: notes || null,
        location: location || null,
        allDay: allDay || false,
        idempotencyKey: idempotencyKey || null,
      });
      
      res.status(201).json(formatEventResponse(event));
    } catch (error) {
      console.error("Event creation error:", error);
      res.status(500).json({ error: "Failed to create event" });
    }
  });

  app.get("/api/events", authenticateApiToken, async (req: Request, res: Response) => {
    try {
      const { start, end, limit } = req.query;
      
      const startDate = start ? new Date(start as string) : undefined;
      const endDate = end ? new Date(end as string) : undefined;
      const limitNum = limit ? parseInt(limit as string, 10) : 100;
      
      if (startDate && isNaN(startDate.getTime())) {
        return res.status(400).json({ error: "Invalid start date format" });
      }
      if (endDate && isNaN(endDate.getTime())) {
        return res.status(400).json({ error: "Invalid end date format" });
      }
      
      const events = await storage.getCalendarEventsByUserId(req.user!.id, startDate, endDate, limitNum);
      
      res.json(events.map(formatEventResponse));
    } catch (error) {
      console.error("Event listing error:", error);
      res.status(500).json({ error: "Failed to list events" });
    }
  });

  app.get("/api/events/:id", authenticateApiToken, async (req: Request, res: Response) => {
    try {
      const event = await storage.getCalendarEventById(req.params.id, req.user!.id);
      
      if (!event) {
        return res.status(404).json({ error: "Event not found" });
      }
      
      res.json(formatEventResponse(event));
    } catch (error) {
      console.error("Event fetch error:", error);
      res.status(500).json({ error: "Failed to fetch event" });
    }
  });

  app.patch("/api/events/:id", authenticateApiToken, async (req: Request, res: Response) => {
    try {
      const parsed = updateEventRequestSchema.safeParse(req.body);
      if (!parsed.success) {
        return res.status(400).json({ error: "Validation failed", details: parsed.error.issues });
      }
      
      const existingEvent = await storage.getCalendarEventById(req.params.id, req.user!.id);
      if (!existingEvent) {
        return res.status(404).json({ error: "Event not found" });
      }
      
      const { start, end, allDay } = parsed.data;
      const effectiveStart = start ? new Date(start) : existingEvent.start;
      const effectiveEnd = end ? new Date(end) : existingEvent.end;
      const effectiveAllDay = allDay !== undefined ? allDay : existingEvent.allDay;
      
      if (effectiveEnd) {
        if (effectiveEnd <= effectiveStart) {
          return res.status(400).json({ error: "End time must be after start time" });
        }
        const durationMs = effectiveEnd.getTime() - effectiveStart.getTime();
        const maxDurationMs = 7 * 24 * 60 * 60 * 1000;
        if (!effectiveAllDay && durationMs > maxDurationMs) {
          return res.status(400).json({ error: "Event duration cannot exceed 7 days (unless all-day)" });
        }
      }
      
      const updateData = {
        ...parsed.data,
        start: parsed.data.start ? new Date(parsed.data.start) : undefined,
        end: parsed.data.end ? new Date(parsed.data.end) : parsed.data.end === null ? null : undefined,
        notes: parsed.data.notes !== undefined ? parsed.data.notes : undefined,
        location: parsed.data.location !== undefined ? parsed.data.location : undefined,
      };
      
      const event = await storage.updateCalendarEvent(req.params.id, req.user!.id, updateData);
      
      if (!event) {
        return res.status(404).json({ error: "Event not found" });
      }
      
      res.json(formatEventResponse(event));
    } catch (error) {
      console.error("Event update error:", error);
      res.status(500).json({ error: "Failed to update event" });
    }
  });

  app.delete("/api/events/:id", authenticateApiToken, async (req: Request, res: Response) => {
    try {
      const deleted = await storage.deleteCalendarEvent(req.params.id, req.user!.id);
      
      if (!deleted) {
        return res.status(404).json({ error: "Event not found" });
      }
      
      res.status(204).send();
    } catch (error) {
      console.error("Event deletion error:", error);
      res.status(500).json({ error: "Failed to delete event" });
    }
  });

  // ============================================
  // OpenAPI Schema Endpoint
  // ============================================
  
  app.get("/openapi.json", (req: Request, res: Response) => {
    const baseUrl = `${req.protocol}://${req.get("host")}`;
    res.json(generateOpenAPISchema(baseUrl));
  });

  return httpServer;
}

function formatEventResponse(event: any) {
  return {
    id: event.id,
    title: event.title,
    start: event.start.toISOString(),
    end: event.end?.toISOString() || null,
    timezone: event.timezone,
    notes: event.notes,
    location: event.location,
    allDay: event.allDay,
    createdAt: event.createdAt.toISOString(),
    updatedAt: event.updatedAt.toISOString(),
  };
}

function generateOpenAPISchema(baseUrl: string) {
  return {
    openapi: "3.0.3",
    info: {
      title: "Concurrent List Manager - Calendar API",
      description: "Calendar Events API for Custom GPT Actions integration",
      version: "1.0.0",
    },
    servers: [{ url: baseUrl }],
    security: [{ bearerAuth: [] }],
    paths: {
      "/api/events": {
        post: {
          operationId: "createEvent",
          summary: "Create a new calendar event",
          tags: ["Events"],
          requestBody: {
            required: true,
            content: {
              "application/json": {
                schema: { $ref: "#/components/schemas/CreateEventRequest" },
                example: {
                  title: "Team Meeting",
                  start: "2025-01-15T10:00:00Z",
                  end: "2025-01-15T11:00:00Z",
                  timezone: "America/New_York",
                  notes: "Discuss Q1 goals",
                  location: "Conference Room A",
                },
              },
            },
          },
          parameters: [
            {
              name: "Idempotency-Key",
              in: "header",
              required: false,
              schema: { type: "string" },
              description: "Optional key to prevent duplicate event creation",
            },
          ],
          responses: {
            "201": {
              description: "Event created successfully",
              content: { "application/json": { schema: { $ref: "#/components/schemas/Event" } } },
            },
            "400": {
              description: "Validation error",
              content: { "application/json": { schema: { $ref: "#/components/schemas/Error" } } },
            },
            "401": { description: "Unauthorized" },
          },
        },
        get: {
          operationId: "listEvents",
          summary: "List calendar events",
          tags: ["Events"],
          parameters: [
            { name: "start", in: "query", schema: { type: "string", format: "date-time" }, description: "Filter events starting from this date (ISO-8601)" },
            { name: "end", in: "query", schema: { type: "string", format: "date-time" }, description: "Filter events up to this date (ISO-8601)" },
            { name: "limit", in: "query", schema: { type: "integer", default: 100 }, description: "Maximum number of events to return" },
          ],
          responses: {
            "200": {
              description: "List of events",
              content: { "application/json": { schema: { type: "array", items: { $ref: "#/components/schemas/Event" } } } },
            },
            "401": { description: "Unauthorized" },
          },
        },
      },
      "/api/events/{id}": {
        get: {
          operationId: "getEvent",
          summary: "Get a single event by ID",
          tags: ["Events"],
          parameters: [{ name: "id", in: "path", required: true, schema: { type: "string" } }],
          responses: {
            "200": { content: { "application/json": { schema: { $ref: "#/components/schemas/Event" } } } },
            "404": { description: "Event not found" },
            "401": { description: "Unauthorized" },
          },
        },
        patch: {
          operationId: "updateEvent",
          summary: "Update an event",
          tags: ["Events"],
          parameters: [{ name: "id", in: "path", required: true, schema: { type: "string" } }],
          requestBody: {
            required: true,
            content: { "application/json": { schema: { $ref: "#/components/schemas/UpdateEventRequest" } } },
          },
          responses: {
            "200": { content: { "application/json": { schema: { $ref: "#/components/schemas/Event" } } } },
            "404": { description: "Event not found" },
            "401": { description: "Unauthorized" },
          },
        },
        delete: {
          operationId: "deleteEvent",
          summary: "Delete an event",
          tags: ["Events"],
          parameters: [{ name: "id", in: "path", required: true, schema: { type: "string" } }],
          responses: {
            "204": { description: "Event deleted successfully" },
            "404": { description: "Event not found" },
            "401": { description: "Unauthorized" },
          },
        },
      },
    },
    components: {
      securitySchemes: {
        bearerAuth: {
          type: "http",
          scheme: "bearer",
          description: "API token generated from the app",
        },
      },
      schemas: {
        CreateEventRequest: {
          type: "object",
          required: ["title", "start"],
          properties: {
            title: { type: "string", description: "Event title" },
            start: { type: "string", format: "date-time", description: "Start datetime (ISO-8601)" },
            end: { type: "string", format: "date-time", description: "End datetime (ISO-8601)" },
            timezone: { type: "string", default: "America/New_York", description: "Timezone" },
            notes: { type: "string", description: "Event notes" },
            location: { type: "string", description: "Event location" },
            allDay: { type: "boolean", default: false, description: "All-day event" },
          },
        },
        UpdateEventRequest: {
          type: "object",
          properties: {
            title: { type: "string" },
            start: { type: "string", format: "date-time" },
            end: { type: "string", format: "date-time" },
            timezone: { type: "string" },
            notes: { type: "string" },
            location: { type: "string" },
            allDay: { type: "boolean" },
          },
        },
        Event: {
          type: "object",
          properties: {
            id: { type: "string" },
            title: { type: "string" },
            start: { type: "string", format: "date-time" },
            end: { type: "string", format: "date-time", nullable: true },
            timezone: { type: "string" },
            notes: { type: "string", nullable: true },
            location: { type: "string", nullable: true },
            allDay: { type: "boolean" },
            createdAt: { type: "string", format: "date-time" },
            updatedAt: { type: "string", format: "date-time" },
          },
        },
        Error: {
          type: "object",
          properties: {
            error: { type: "string" },
            details: { type: "array", items: { type: "object" } },
          },
        },
      },
    },
  };
}
