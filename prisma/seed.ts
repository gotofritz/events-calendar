import { PrismaClient } from "@prisma/client";

const prisma = new PrismaClient();

async function main() {
  // Clear existing data
  await prisma.event.deleteMany();
  await prisma.venue.deleteMany();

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

  // Create events
  const events = await prisma.event.createMany({
    data: [
      {
        title: "Summer Jazz Festival",
        slug: "summer-jazz-festival",
        description: "Three days of incredible jazz performances",
        venueId: "venue2",
        startTime: new Date("2025-09-15T19:00:00Z"),
        endTime: new Date("2025-09-15T23:00:00Z"),
        price: 25.0,
        websiteUrl: "https://jazzfest.example.com",
        status: "PUBLISHED",
      },
      {
        title: "Shakespeare in the Park",
        slug: "shakespeare-park",
        description: "Free outdoor performance of Hamlet",
        venueId: "venue3",
        startTime: new Date("2025-09-20T18:00:00Z"),
        endTime: new Date("2025-09-20T21:00:00Z"),
        price: 0, // Free event
        status: "PUBLISHED",
      },
      {
        title: "Opera Gala Night",
        slug: "opera-gala",
        description: "An evening of classical opera highlights",
        venueId: "venue1",
        startTime: new Date("2025-09-25T20:00:00Z"),
        endTime: new Date("2025-09-25T22:30:00Z"),
        price: 75.5,
        websiteUrl: "https://opera.example.com",
        status: "PUBLISHED",
      },
    ],
  });

  console.log(`✅ Seeded ${venues.count} venues and ${events.count} events`);
}

void main()
  .catch((e) => {
    console.error(e);
    process.exit(1);
  })
  .finally(() => {
    void prisma.$disconnect();
  });
