# Events Calendar

A modern, full-stack events calendar application built with the T3 Stack, featuring both web UI and REST API access for CLI tools.

## 🚀 Features

- **Modern Tech Stack**: Built with Next.js 15, tRPC, Prisma, TypeScript, and Tailwind CSS
- **Dual API Access**: Both type-safe tRPC procedures and REST endpoints
- **Smart Filtering**: Tag-based filtering with hierarchical support
- **Responsive Design**: Mobile-friendly UI with Tailwind CSS
- **Type Safety**: End-to-end type safety from database to frontend
- **CLI Ready**: REST API endpoints for command-line tools
- **Real-time**: Server-side rendering with instant navigation

## 📋 Tech Stack

- **Framework**: Next.js 15 with App Router
- **API Layer**: tRPC for type-safe APIs
- **Database**: SQLite with Prisma ORM
- **Styling**: Tailwind CSS
- **Language**: TypeScript
- **Package Manager**: pnpm

## 🏗️ Architecture

```
├── Frontend (Next.js)
│   ├── Server Components (RSC)
│   ├── tRPC Client
│   └── Tailwind UI
├── API Layer
│   ├── tRPC Procedures
│   └── REST Endpoints
├── Database (SQLite + Prisma)
│   ├── Events
│   ├── Venues
│   └── Tags (Many-to-Many)
```

## 🚀 Quick Start

### Prerequisites

- Node.js 18+
- pnpm (recommended) or npm

### Installation

```bash
# Clone the repository
git clone <your-repo-url>
cd events-calendar

# Install dependencies
pnpm install

# Set up the database
pnpm db:push

# Seed with sample data
pnpm db:seed

# Start development server
pnpm dev
```

Visit `http://localhost:3000` to see the application.

## 📊 Database Schema

### Core Models

- **Event**: Main event entity with title, description, timing, price
- **Venue**: Event locations with address and details
- **EventTag**: Flexible tagging system with hierarchical support

### Relationships

- Event → Venue (Many-to-One)
- Event ↔ EventTag (Many-to-Many)
- EventTag → EventTag (Self-referencing for hierarchy)

## 🔗 API Endpoints

### tRPC Procedures (Type-safe)

```typescript
// Events
api.events.getAll({ tagSlugs?: string[] })
api.events.getById({ id: string })
api.events.getUpcoming()
api.events.create({ ... })

// Venues
api.venues.getAll()
api.venues.getById({ id: string })

// Tags
api.tags.getAll()
api.tags.getBySlug({ slug: string })
```

### REST Endpoints (CLI-friendly)

```bash
# Get all events
GET /api/events

# Filter events by tags
GET /api/events?tags=music,jazz

# Get all venues
GET /api/venues

# Get all tags
GET /api/tags

# Create event
POST /api/events
```

## 🖥️ CLI Usage Examples

### Fetch all events

```bash
curl "http://localhost:3000/api/events"
```

### Filter by tags

```bash
curl "http://localhost:3000/api/events?tags=music,outdoor"
```

### Create a new event

```bash
curl -X POST "http://localhost:3000/api/events" \
  -H "Content-Type: application/json" \
  -d '{
    "title": "Jazz Night",
    "slug": "jazz-night",
    "description": "An evening of smooth jazz",
    "venueId": "venue2",
    "startTime": "2025-10-15T20:00:00Z",
    "endTime": "2025-10-15T23:00:00Z",
    "price": 25.00,
    "websiteUrl": "https://example.com"
  }'
```

## 📝 Available Scripts

```bash
# Development
pnpm dev          # Start development server
pnpm build        # Build for production
pnpm start        # Start production server

# Database
pnpm db:push      # Push schema changes
pnpm db:seed      # Seed database with sample data
pnpm db:studio    # Open Prisma Studio

# Testing
pnpm test         # Run unit tests
pnpm test:watch   # Run tests in watch mode
pnpm test:ui      # Open Vitest UI
pnpm test:coverage # Generate coverage report
pnpm test:e2e     # Run E2E tests
pnpm test:e2e:ui  # Run E2E tests with UI

# Code Quality
pnpm lint         # Run ESLint
pnpm type-check   # Run TypeScript compiler
```

## 📁 Project Structure

```
src/
├── app/                    # Next.js App Router
│   ├── events/            # Events pages
│   ├── venues/            # Venues pages
│   └── api/               # REST API routes
├── server/
│   └── api/               # tRPC procedures
│       └── routers/       # API route handlers
└── trpc/                  # tRPC client setup

prisma/
├── schema.prisma          # Database schema
└── seed.ts               # Sample data
```

## 🏷️ Tag System

The application features a flexible tagging system:

- **Hierarchical**: Tags can have parent-child relationships (Music → Jazz)
- **Multi-select**: Events can have multiple tags
- **Filterable**: Users can filter events by one or more tags
- **Colored**: Each tag can have a custom color for UI

### Example Tag Hierarchy

```
Music
├── Jazz
├── Rock
└── Opera

Theater
├── Drama
└── Comedy

Outdoor
Free
```

## 🎨 UI Features

- **Responsive Design**: Works on all device sizes
- **Tag Filtering**: Click tags to filter events
- **Clean Cards**: Event and venue information in card layouts
- **Color-coded Tags**: Visual distinction between tag types
- **Navigation**: Easy browsing between events and venues

## 🔧 Configuration

### Environment Variables

Create a `.env` file:

```env
# Database
DATABASE_URL="file:./dev.db"

# Next.js
NEXTAUTH_SECRET="your-secret-key"
NEXTAUTH_URL="http://localhost:3000"
```

### Customizing

- **Venue Types**: Edit the `VenueType` enum in `schema.prisma`
- **Event Status**: Modify `EventStatus` enum for different statuses
- **Styling**: Update Tailwind classes in components
- **API**: Add new tRPC procedures in `src/server/api/routers/`

## 🚀 Deployment

### Vercel (Recommended)

```bash
# Build and deploy
pnpm build

# Deploy to Vercel
npx vercel --prod
```

### Docker

```dockerfile
FROM node:18-alpine
WORKDIR /app
COPY package.json pnpm-lock.yaml ./
RUN npm install -g pnpm && pnpm install
COPY . .
RUN pnpm build
EXPOSE 3000
CMD ["pnpm", "start"]
```

## 🧪 Testing

### Test Framework Setup

This project uses **Vitest** for unit tests and **Playwright** for end-to-end testing.

```bash
# Install testing dependencies
pnpm add -D vitest @vitejs/plugin-react jsdom @testing-library/react @testing-library/jest-dom

# Install Playwright for E2E tests
pnpm add -D @playwright/test
npx playwright install
```

### Test Structure

```
tests/
├── unit/                  # Unit tests
│   ├── api/              # tRPC procedure tests
│   ├── components/       # React component tests
│   └── utils/           # Utility function tests
├── integration/          # Integration tests
│   └── api/             # API endpoint tests
└── e2e/                 # End-to-end tests
    ├── events.spec.ts   # Events page tests
    └── filtering.spec.ts # Tag filtering tests
```

### Running Tests

```bash
# Unit tests
pnpm test              # Run all unit tests
pnpm test:watch        # Run tests in watch mode
pnpm test:ui           # Open Vitest UI
pnpm test:coverage     # Generate coverage report

# E2E tests
pnpm test:e2e          # Run Playwright tests
pnpm test:e2e:ui       # Run with Playwright UI
```

### Example Tests

#### Unit Test (tRPC Procedure)

```typescript
// tests/unit/api/events.test.ts
import { describe, it, expect } from "vitest";
import { createCaller } from "~/server/api/root";
import { createTRPCMsw } from "msw-trpc";

describe("Events API", () => {
  it("should fetch all events", async () => {
    const caller = createCaller(mockContext);
    const events = await caller.events.getAll();

    expect(events).toHaveLength(3);
    expect(events[0]).toHaveProperty("title");
    expect(events[0]).toHaveProperty("venue");
  });

  it("should filter events by tags", async () => {
    const caller = createCaller(mockContext);
    const events = await caller.events.getAll({ tagSlugs: ["music"] });

    expect(events).toHaveLength(2);
    expect(events.every((e) => e.tags.some((t) => t.slug === "music"))).toBe(
      true,
    );
  });
});
```

#### Component Test

```typescript
// tests/unit/components/EventCard.test.tsx
import { render, screen } from '@testing-library/react'
import { describe, it, expect } from 'vitest'
import { EventCard } from '~/components/EventCard'

describe('EventCard', () => {
  const mockEvent = {
    id: '1',
    title: 'Test Event',
    price: 25.50,
    venue: { name: 'Test Venue', city: 'Berlin' },
    tags: [{ name: 'Music', color: '#8B5CF6' }]
  }

  it('renders event information correctly', () => {
    render(<EventCard event={mockEvent} />)

    expect(screen.getByText('Test Event')).toBeInTheDocument()
    expect(screen.getByText('€25.50')).toBeInTheDocument()
    expect(screen.getByText('Music')).toBeInTheDocument()
  })
})
```

#### E2E Test

```typescript
// tests/e2e/filtering.spec.ts
import { test, expect } from "@playwright/test";

test.describe("Event Filtering", () => {
  test("should filter events by tags", async ({ page }) => {
    await page.goto("/events");

    // Check initial state
    await expect(page.locator('[data-testid="event-card"]')).toHaveCount(3);

    // Click music tag
    await page.click("text=Music");
    await expect(page.locator('[data-testid="event-card"]')).toHaveCount(2);

    // URL should update
    expect(page.url()).toContain("tags=music");
  });

  test("should combine multiple tag filters", async ({ page }) => {
    await page.goto("/events");

    await page.click("text=Music");
    await page.click("text=Outdoor");

    expect(page.url()).toContain("tags=music,outdoor");
  });
});
```

#### API Integration Test

```typescript
// tests/integration/api/events.test.ts
import { describe, it, expect } from "vitest";

describe("Events REST API", () => {
  it("GET /api/events returns events", async () => {
    const response = await fetch("http://localhost:3000/api/events");
    const data = await response.json();

    expect(response.status).toBe(200);
    expect(data.success).toBe(true);
    expect(data.data).toHaveLength(3);
  });

  it("POST /api/events creates event", async () => {
    const eventData = {
      title: "Test Event",
      slug: "test-event",
      venueId: "venue1",
      startTime: "2025-12-01T20:00:00Z",
      endTime: "2025-12-01T22:00:00Z",
      price: 15.0,
    };

    const response = await fetch("http://localhost:3000/api/events", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(eventData),
    });

    expect(response.status).toBe(201);
    const data = await response.json();
    expect(data.success).toBe(true);
    expect(data.data.title).toBe("Test Event");
  });
});
```

### Test Configuration

#### vitest.config.ts

```typescript
import { defineConfig } from "vitest/config";
import react from "@vitejs/plugin-react";

export default defineConfig({
  plugins: [react()],
  test: {
    environment: "jsdom",
    setupFiles: ["./tests/setup.ts"],
    globals: true,
  },
  resolve: {
    alias: {
      "~/": new URL("./src/", import.meta.url).pathname,
    },
  },
});
```

#### playwright.config.ts

```typescript
import { defineConfig } from "@playwright/test";

export default defineConfig({
  testDir: "./tests/e2e",
  fullyParallel: true,
  forbidOnly: !!process.env.CI,
  retries: process.env.CI ? 2 : 0,
  workers: process.env.CI ? 1 : undefined,
  reporter: "html",
  use: {
    baseURL: "http://localhost:3000",
    trace: "on-first-retry",
  },
  projects: [
    {
      name: "chromium",
      use: { ...devices["Desktop Chrome"] },
    },
  ],
  webServer: {
    command: "pnpm dev",
    port: 3000,
    reuseExistingServer: !process.env.CI,
  },
});
```

### Testing Best Practices

- **Unit Tests**: Test individual functions and components in isolation
- **Integration Tests**: Test API endpoints and database interactions
- **E2E Tests**: Test complete user workflows and interactions
- **Mock External Dependencies**: Use MSW for API mocking
- **Test Database**: Use separate test database or in-memory SQLite
- **Coverage**: Aim for >80% code coverage on critical paths

### CI/CD Testing

```yaml
# .github/workflows/test.yml
name: Tests
on: [push, pull_request]

jobs:
  test:
    runs-on: ubuntu-latest
    steps:
      - uses: actions/checkout@v3
      - uses: actions/setup-node@v3
        with:
          node-version: 18
      - run: pnpm install
      - run: pnpm test
      - run: pnpm test:e2e
```

## 📊 Sample Data

The seed script creates:

- **3 Venues**: Theater, Jazz Club, Outdoor Stage
- **3 Events**: Jazz Festival, Shakespeare Play, Opera Night
- **6 Tags**: Music, Jazz, Theater, Outdoor, Opera, Free

## 🤝 Contributing

1. Fork the repository
2. Create a feature branch (`git checkout -b feature/amazing-feature`)
3. Commit changes (`git commit -m 'Add amazing feature'`)
4. Push to branch (`git push origin feature/amazing-feature`)
5. Open a Pull Request

## 📄 License

This project is licensed under the MIT License.

## 🙋‍♂️ Support

For questions or issues:

1. Check existing GitHub issues
2. Create a new issue with detailed description
3. Include steps to reproduce any bugs

---

**Built with ❤️ using the T3 Stack**
