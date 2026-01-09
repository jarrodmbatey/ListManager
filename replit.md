# Concurrent List Manager

## Overview

A mobile-first web application for managing multiple hierarchical lists simultaneously. This productivity tool allows users to view and manage multiple unrelated lists side-by-side, with support for nested hierarchies, multiple view modes, and customizable column layouts. The app functions as a tile-based list management system where each "block" represents a distinct list that can contain nested sublists up to 4 levels deep.

## User Preferences

Preferred communication style: Simple, everyday language.

## System Architecture

### Frontend Architecture

**Framework**: React with TypeScript, using Vite as the build tool and dev server.

**Routing**: Uses `wouter` for lightweight client-side routing with a simple Switch/Route pattern.

**State Management**: 
- Local state via React hooks (`useState`, `useEffect`, `useCallback`)
- Custom `useAppState` hook centralizes all application state and operations
- React Query (`@tanstack/react-query`) configured but primarily used for future API integration

**UI Component Library**: shadcn/ui components built on Radix UI primitives with Tailwind CSS styling. Components follow the "new-york" style variant with CSS variables for theming.

**Styling Approach**:
- Tailwind CSS with custom design tokens defined in CSS variables
- Dark/light theme support via CSS class toggling on document root
- Material Design 3 inspired design system with Inter font family
- Custom utility classes for elevation effects (`hover-elevate`, `active-elevate-2`)

**Key UI Patterns**:
- Block/tile grid system for displaying lists as visual cards
- Multi-column view (1, 2, or 3 columns) with independent scrolling
- Long-press gesture detection for context menus
- Bottom navigation for primary app navigation
- Modal dialogs for create/edit operations

### Backend Architecture

**Framework**: Express.js with TypeScript running on Node.js.

**API Pattern**: REST endpoints prefixed with `/api` (routes defined in `server/routes.ts`).

**Development Setup**: 
- Vite middleware integration for HMR during development
- Static file serving from compiled frontend in production
- Build script uses esbuild for server bundling and Vite for client

### Data Storage

**Current Implementation**: 
- Client-side localStorage for data persistence
- In-memory storage (`MemStorage` class) on server for user data

**Schema Design** (in `shared/schema.ts`):
- `Block`: Top-level list container with title, type, color, items, tableConfig, and metadata
- `Item`: Nested list items with content, level (0-4), sublists, and metadata (including inventory/hyperlinks fields)
- `AppState`: Global application state including blocks, columns (up to 10), dashboard pins, layout preferences
- Block types: list, table, task, shopping, directory, knowledge, timeline, inventory, hyperlinks
- `Column`: Named column containers that can hold multiple block instances with individual heights

**Special Block Types**:
- **Inventory**: Table-based with auto-generated inventory numbers (INV-000001 format), QR code generation using `qrcode` library, and print functionality for QR codes
- **Hyperlinks**: Table-based with URL input column and AI summary placeholder (pending AI integration)

**PostgreSQL Database** (Active):
- `users`: User accounts with hashed passwords
- `api_tokens`: Bearer tokens for API authentication (hashed storage)
- `calendar_events`: Calendar events with full CRUD support

**Database Ready**: Drizzle ORM configured with PostgreSQL dialect. List data uses localStorage while calendar data uses PostgreSQL.

## Calendar & API Integration

**Calendar Page** (`/calendar`):
- Month view and agenda view for events
- Create, edit, and delete calendar events
- User authentication with username/password
- API token management for Custom GPT integration

**API Endpoints** (Bearer token authentication):
- `POST /api/auth/register` - Create new user account
- `POST /api/auth/login` - Login and get auth token
- `POST /api/tokens` - Create API token for GPT Actions
- `GET /api/tokens` - List user's API tokens
- `DELETE /api/tokens/:id` - Revoke API token
- `POST /api/events` - Create calendar event
- `GET /api/events` - List events (supports date range filtering)
- `GET /api/events/:id` - Get single event
- `PATCH /api/events/:id` - Update event
- `DELETE /api/events/:id` - Delete event

**OpenAPI Schema**: Available at `/openapi.json` for Custom GPT Action configuration

**Custom GPT Setup**:
1. Navigate to `/calendar` and sign in
2. Click the key icon to manage API tokens
3. Create a new token and copy it
4. In ChatGPT, create a Custom GPT with Action
5. Import the OpenAPI schema from `https://[your-replit-url]/openapi.json`
6. Configure Bearer authentication with your API token

## Recent Changes

- **Navigation Rename (Jan 2026)**: "Home" tab renamed to "Lists", "Lifeline" renamed to "Timelines"
- **Navigation Order**: Dashboard (leftmost), Lists, Search, Timelines, Calendar, Settings (rightmost)
- **Route Updates**: `/lifeline` changed to `/timelines`
- **File Rename**: `lifeline.tsx` renamed to `timelines.tsx`
- **State Schema**: `currentView` enum changed from 'home' to 'lists'

### Key Design Decisions

1. **Client-first data storage**: Using localStorage allows offline functionality and eliminates network latency for a snappy user experience. Server-side sync can be added later.

2. **Hierarchical item structure**: Items contain sublists recursively, allowing nested hierarchies while keeping the data model simple.

3. **Block type system**: Different block types (task, shopping, etc.) share the same underlying data structure but render with type-specific UI and behaviors.

4. **Flexible column layouts**: Users can view 1-3 lists simultaneously in columns, with each column independently selectable and scrollable.

5. **Long-press interactions**: Mobile-optimized gesture detection for context menus, avoiding right-click dependency.

## External Dependencies

### UI/Component Libraries
- **Radix UI**: Headless UI primitives for accessible components (dialog, dropdown, checkbox, etc.)
- **shadcn/ui**: Pre-styled component collection using Radix primitives
- **Lucide React**: Icon library
- **class-variance-authority**: Variant-based component styling
- **embla-carousel-react**: Carousel component
- **cmdk**: Command palette component
- **vaul**: Drawer component
- **react-day-picker**: Calendar/date picker

### Form & Validation
- **react-hook-form**: Form state management
- **@hookform/resolvers**: Form validation resolvers
- **zod**: Schema validation
- **drizzle-zod**: Zod schema generation from Drizzle schemas

### Data & State
- **@tanstack/react-query**: Server state management (configured for future API use)
- **drizzle-orm**: SQL ORM for database operations (PostgreSQL ready)

### Routing
- **wouter**: Lightweight React router

### Backend
- **express**: Web server framework
- **express-session**: Session management
- **connect-pg-simple**: PostgreSQL session store

### Build Tools
- **Vite**: Frontend build tool and dev server
- **esbuild**: Server-side bundling
- **tsx**: TypeScript execution for Node.js
- **drizzle-kit**: Database migration tooling

### Fonts
- Google Fonts CDN: Inter, DM Sans, Fira Code, Geist Mono, Architects Daughter