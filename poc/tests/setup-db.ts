// tests/setup-db.ts
import { PrismaClient } from "@prisma/client";
import { afterAll, beforeAll } from "vitest";

let prisma: PrismaClient;
let isSetupComplete = false;

beforeAll(async () => {
  // Skip setup if already done
  if (isSetupComplete) {
    return;
  }

  // Use in-memory SQLite database - no file system issues
  process.env.DATABASE_URL = "file::memory:?cache=shared";
  process.env.NODE_ENV = "test";
  process.env.VITEST = "true";

  console.log("🔄 Setting up in-memory test database...");

  try {
    // Create Prisma client with in-memory database
    prisma = new PrismaClient({
      datasources: {
        db: {
          url: "file::memory:?cache=shared",
        },
      },
    });

    // Connect and create schema
    await prisma.$connect();

    // Check if tables already exist
    const tables = await prisma.$queryRaw<Array<{ name: string }>>`
      SELECT name FROM sqlite_master WHERE type='table' AND name NOT LIKE 'sqlite_%'
    `;

    if (tables.length === 0) {
      console.log("📊 Creating database schema...");

      await prisma.$executeRaw`
        CREATE TABLE "EventTag" (
          "id" TEXT NOT NULL PRIMARY KEY,
          "name" TEXT NOT NULL UNIQUE,
          "slug" TEXT NOT NULL UNIQUE,
          "description" TEXT,
          "color" TEXT,
          "parentId" TEXT,
          "createdAt" DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
          "updatedAt" DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP
        )
      `;

      await prisma.$executeRaw`
        CREATE TABLE "Venue" (
          "id" TEXT NOT NULL PRIMARY KEY,
          "name" TEXT NOT NULL,
          "slug" TEXT NOT NULL UNIQUE,
          "address" TEXT NOT NULL,
          "city" TEXT NOT NULL,
          "postalCode" TEXT,
          "coordinates" TEXT,
          "capacity" INTEGER,
          "venueType" TEXT NOT NULL DEFAULT 'OTHER',
          "description" TEXT,
          "phone" TEXT,
          "email" TEXT,
          "website" TEXT,
          "createdAt" DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
          "updatedAt" DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP
        )
      `;

      await prisma.$executeRaw`
        CREATE TABLE "Event" (
          "id" TEXT NOT NULL PRIMARY KEY,
          "title" TEXT NOT NULL,
          "description" TEXT,
          "slug" TEXT NOT NULL UNIQUE,
          "venueId" TEXT NOT NULL,
          "startTime" DATETIME NOT NULL,
          "endTime" DATETIME NOT NULL,
          "price" REAL NOT NULL DEFAULT 0,
          "websiteUrl" TEXT,
          "status" TEXT NOT NULL DEFAULT 'PUBLISHED',
          "createdAt" DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
          "updatedAt" DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
          FOREIGN KEY ("venueId") REFERENCES "Venue" ("id") ON DELETE RESTRICT ON UPDATE CASCADE
        )
      `;

      await prisma.$executeRaw`
        CREATE TABLE "_EventToEventTag" (
          "A" TEXT NOT NULL,
          "B" TEXT NOT NULL,
          PRIMARY KEY ("A", "B"),
          FOREIGN KEY ("A") REFERENCES "Event" ("id") ON DELETE CASCADE ON UPDATE CASCADE,
          FOREIGN KEY ("B") REFERENCES "EventTag" ("id") ON DELETE CASCADE ON UPDATE CASCADE
        )
      `;

      // Add indexes
      await prisma.$executeRaw`CREATE INDEX "EventTag_parentId_idx" ON "EventTag"("parentId")`;
      await prisma.$executeRaw`CREATE INDEX "Event_startTime_idx" ON "Event"("startTime")`;
      await prisma.$executeRaw`CREATE INDEX "Event_venueId_idx" ON "Event"("venueId")`;
      await prisma.$executeRaw`CREATE INDEX "Event_slug_idx" ON "Event"("slug")`;
      await prisma.$executeRaw`CREATE INDEX "Venue_city_idx" ON "Venue"("city")`;

      console.log("🌱 Seeding database...");
      await seedDatabase();
    } else {
      console.log("📊 Database schema already exists, skipping creation");
    }

    isSetupComplete = true;
    console.log("✅ In-memory test database setup complete");
  } catch (error) {
    console.error("❌ Database setup failed:", error);
    throw error;
  }
});

async function seedDatabase() {
  // Check if data already exists
  const existingTags = await prisma.eventTag.findMany();
  if (existingTags.length > 0) {
    console.log("🌱 Database already seeded, skipping");
    return;
  }

  // Create tags
  await prisma.eventTag.create({
    data: {
      id: "music",
      name: "Music",
      slug: "music",
      description: "Musical performances and concerts",
      color: "#8B5CF6",
    },
  });

  await prisma.eventTag.create({
    data: {
      id: "jazz",
      name: "Jazz",
      slug: "jazz",
      description: "Jazz music performances",
      color: "#06B6D4",
      parentId: "music",
    },
  });

  await prisma.eventTag.create({
    data: {
      id: "theater",
      name: "Theater",
      slug: "theater",
      description: "Theatrical performances and plays",
      color: "#F59E0B",
    },
  });

  await prisma.eventTag.create({
    data: {
      id: "outdoor",
      name: "Outdoor",
      slug: "outdoor",
      description: "Open-air events",
      color: "#10B981",
    },
  });

  await prisma.eventTag.create({
    data: {
      id: "opera",
      name: "Opera",
      slug: "opera",
      description: "Classical opera performances",
      color: "#DC2626",
      parentId: "music",
    },
  });

  await prisma.eventTag.create({
    data: {
      id: "free",
      name: "Free",
      slug: "free",
      description: "Free admission events",
      color: "#059669",
    },
  });

  // Create venues
  await prisma.venue.createMany({
    data: [
      {
        id: "venue1",
        name: "The Grand Theater",
        slug: "grand-theater",
        address: "123 Main Street",
        city: "Berlin",
        postalCode: "10115",
        venueType: "THEATER",
        capacity: 500,
        description: "Historic theater in the heart of Berlin",
        website: "https://grandtheater.example.com",
      },
      {
        id: "venue2",
        name: "Jazz Corner",
        slug: "jazz-corner",
        address: "456 Music Ave",
        city: "Berlin",
        postalCode: "10117",
        venueType: "CLUB",
        capacity: 150,
        description: "Intimate jazz club with great acoustics",
      },
      {
        id: "venue3",
        name: "Outdoor Park Stage",
        slug: "park-stage",
        address: "Tiergarten Park",
        city: "Berlin",
        postalCode: "10119",
        venueType: "OUTDOOR",
        capacity: 2000,
        description: "Open-air stage in beautiful park setting",
      },
    ],
  });

  // Create events with tags
  await prisma.event.create({
    data: {
      title: "Summer Jazz Festival",
      slug: "summer-jazz-festival",
      description: "Three days of incredible jazz performances",
      venueId: "venue2",
      startTime: new Date("2025-09-15T19:00:00Z"),
      endTime: new Date("2025-09-15T23:00:00Z"),
      price: 25.0,
      websiteUrl: "https://jazzfest.example.com",
      status: "PUBLISHED",
      tags: {
        connect: [{ id: "music" }, { id: "jazz" }],
      },
    },
  });

  await prisma.event.create({
    data: {
      title: "Shakespeare in the Park",
      slug: "shakespeare-park",
      description: "Free outdoor performance of Hamlet",
      venueId: "venue3",
      startTime: new Date("2025-09-20T18:00:00Z"),
      endTime: new Date("2025-09-20T21:00:00Z"),
      price: 0,
      status: "PUBLISHED",
      tags: {
        connect: [{ id: "theater" }, { id: "outdoor" }, { id: "free" }],
      },
    },
  });

  await prisma.event.create({
    data: {
      title: "Opera Gala Night",
      slug: "opera-gala",
      description: "An evening of classical opera highlights",
      venueId: "venue1",
      startTime: new Date("2025-09-25T20:00:00Z"),
      endTime: new Date("2025-09-25T22:30:00Z"),
      price: 75.5,
      websiteUrl: "https://opera.example.com",
      status: "PUBLISHED",
      tags: {
        connect: [{ id: "music" }, { id: "opera" }],
      },
    },
  });
}

afterAll(async () => {
  try {
    if (prisma) {
      await prisma.$disconnect();
    }
    console.log("🧹 In-memory database cleaned up automatically");
  } catch (error) {
    console.warn("⚠️  Failed to disconnect from database:", error);
  }
});
