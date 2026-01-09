# Concurrent List Manager

A mobile-first web application for managing multiple hierarchical lists simultaneously. This productivity tool allows users to view and manage multiple unrelated lists side-by-side, with support for nested hierarchies, multiple view modes, and customizable column layouts.

## Features

- **Multi-column list management** - View up to 3 lists side-by-side
- **Hierarchical lists** - Nested sublists up to 4 levels deep
- **Multiple list types** - Task lists, shopping lists, tables, timelines, inventory, and more
- **Calendar integration** - Event management with API support
- **Dark/light themes** - Customizable cyberpunk-inspired design
- **Local-first data storage** - Uses localStorage for instant access
- **Mobile-optimized** - Touch-friendly interface with gesture support

## Tech Stack

### Frontend
- **React 18** with TypeScript
- **Vite** for build tooling
- **Wouter** for routing
- **shadcn/ui** component library (Radix UI + Tailwind CSS)
- **TanStack Query** for state management
- **Framer Motion** for animations

### Backend
- **Express.js** with TypeScript
- **PostgreSQL** with Drizzle ORM
- **Passport.js** for authentication
- **WebSocket** support via ws

## Local Development

### Prerequisites

- Node.js 20 or higher
- PostgreSQL 16 (for calendar features)
- npm (included with Node.js)

### Quick Start

1. **Clone the repository**
   ```bash
   git clone <your-repo-url>
   cd ListManager
   ```

2. **Install dependencies**
   ```bash
   npm install
   ```

3. **Set up environment variables**

   Create a `.env` file in the root directory (see `.env.example` for reference):
   ```bash
   # Database (required for calendar features)
   DATABASE_URL=postgresql://user:password@localhost:5432/listmanager

   # Session secret (auto-generated if not provided)
   SESSION_SECRET=your-secure-random-secret-here

   # Server configuration
   PORT=5000
   NODE_ENV=development
   ```

4. **Set up the database** (if using calendar features)
   ```bash
   npm run db:push
   ```

5. **Start the development server**
   ```bash
   npm run dev
   ```

6. **Open your browser**

   Navigate to `http://localhost:5000`

### Available Scripts

- `npm run dev` - Start development server with hot reload
- `npm run build` - Build for production
- `npm run start` - Run production build
- `npm run check` - Type check TypeScript files
- `npm run db:push` - Push database schema changes

## Project Structure

```
ListManager/
├── client/                 # Frontend React application
│   └── src/
│       ├── components/    # UI components
│       ├── hooks/         # Custom React hooks
│       └── pages/         # Page components
├── server/                # Backend Express application
│   ├── auth.ts           # Authentication logic
│   ├── db.ts             # Database configuration
│   ├── routes.ts         # API routes
│   └── index.ts          # Server entry point
├── shared/               # Shared types and schemas
├── script/               # Build scripts
└── package.json
```

## Database Setup

The application uses PostgreSQL for calendar events and user authentication. List data is stored in localStorage by default.

### Database Schema

- `users` - User accounts with hashed passwords
- `api_tokens` - Bearer tokens for API authentication
- `calendar_events` - Calendar events with full CRUD support

To initialize the database:

```bash
# Make sure PostgreSQL is running
npm run db:push
```

## API Documentation

### Authentication

The app uses session-based authentication for the web interface and Bearer token authentication for API access.

**Create an account:**
- Navigate to `/calendar` and sign up

**API Token:**
- Create API tokens in the calendar interface for external access
- Use Bearer authentication: `Authorization: Bearer <your-token>`

### API Endpoints

- `POST /api/auth/register` - Create new user account
- `POST /api/auth/login` - Login and get auth token
- `POST /api/tokens` - Create API token
- `GET /api/tokens` - List user's API tokens
- `DELETE /api/tokens/:id` - Revoke API token
- `POST /api/events` - Create calendar event
- `GET /api/events` - List events
- `GET /api/events/:id` - Get single event
- `PATCH /api/events/:id` - Update event
- `DELETE /api/events/:id` - Delete event

OpenAPI schema available at `/openapi.json`

## Production Deployment

### Build

```bash
npm run build
```

This creates:
- `dist/public/` - Frontend static files
- `dist/index.cjs` - Bundled server application

### Run

```bash
NODE_ENV=production npm start
```

### Environment Variables

Ensure these are set in production:
- `DATABASE_URL` - PostgreSQL connection string
- `SESSION_SECRET` - Secure random string for sessions
- `PORT` - Server port (default: 5000)
- `NODE_ENV=production`

## Design System

The application uses a cyberpunk-inspired design system with:
- Dark navy backgrounds
- Vibrant cyan/turquoise primary colors
- Purple secondary colors
- Pink/magenta accent colors

See `design_guidelines.md` for detailed design specifications.

## Contributing

This is a personal productivity tool. Feel free to fork and customize for your needs.

## License

MIT
