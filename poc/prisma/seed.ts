import { PrismaClient } from "@prisma/client";

const prisma = new PrismaClient();

async function main() {
  // Clear existing data
  await prisma.event.deleteMany();
  await prisma.eventTag.deleteMany();
  await prisma.venue.deleteMany();

  // Create tags
  const musicTag = await prisma.eventTag.create({
    data: {
      id: "music",
      name: "Music",
      slug: "music",
      description: "Musical performances and concerts",
      color: "#8B5CF6",
    },
  });

  const jazzTag = await prisma.eventTag.create({
    data: {
      id: "jazz",
      name: "Jazz",
      slug: "jazz",
      description: "Jazz music performances",
      color: "#06B6D4",
      parentId: "music",
    },
  });

  const theaterTag = await prisma.eventTag.create({
    data: {
      id: "theater",
      name: "Theater",
      slug: "theater",
      description: "Theatrical performances and plays",
      color: "#F59E0B",
    },
  });

  const outdoorTag = await prisma.eventTag.create({
    data: {
      id: "outdoor",
      name: "Outdoor",
      slug: "outdoor",
      description: "Open-air events",
      color: "#10B981",
    },
  });

  const operaTag = await prisma.eventTag.create({
    data: {
      id: "opera",
      name: "Opera",
      slug: "opera",
      description: "Classical opera performances",
      color: "#DC2626",
      parentId: "music",
    },
  });

  const freeTag = await prisma.eventTag.create({
    data: {
      id: "free",
      name: "Free",
      slug: "free",
      description: "Free admission events",
      color: "#059669",
    },
  });

  // Create venues
  const venues = await prisma.venue.createMany({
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

  console.log(`✅ Seeded venues, tags, and events with relationships`);
}

// Check if we're running in a test environment
const isTestEnvironment =
  process.env.NODE_ENV === "test" || process.env.VITEST === "true";

void main()
  .catch((e) => {
    console.error(e);
    if (!isTestEnvironment) {
      // Only exit in non-test environments
      process.exit(1);
    } else {
      // In test environments, just throw the error instead of exiting
      throw e;
    }
  })
  .finally(() => {
    void prisma.$disconnect();
  });

// Export main function for programmatic use in tests
export { main };
