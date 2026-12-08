import { PrismaClient, PropertyType, ListingStatus, UserRole } from "@prisma/client";
import bcrypt from "bcryptjs";
const prisma = new PrismaClient();

async function main() {
  if (process.env.NODE_ENV === "production" && process.env.ALLOW_DEMO_SEED !== "true") {
    console.error("Refusing to seed demo data in production. Set ALLOW_DEMO_SEED=true to override.");
    process.exit(1);
  }
  const demoSeller = await prisma.user.upsert({
    where: { email: "demo-seller@malilink.example" },
    update: {},
    create: {
      email: "demo-seller@malilink.example",
      fullName: "MaliLink Demo Seller",
      passwordHash: await bcrypt.hash("Demo-Only-Password-Change-Me-123!", 12),
      roles: [UserRole.SELLER]
    }
  });
  await prisma.sellerProfile.upsert({
    where: { userId: demoSeller.id },
    update: {},
    create: { userId: demoSeller.id, sellerType: "DEMO", identityStatus: "DEMO_ONLY" }
  });

  const samples = [
    { reference: "ML-DEMO-001", type: PropertyType.LAND, title: "Residential plot in Ruiru", description: "Illustrative demo listing. Independent due diligence is required before any transaction.", sizeValue: "5000", sizeUnit: "sq_ft", locality: "Ruiru", county: "Kiambu", price: "2450000" },
    { reference: "ML-DEMO-002", type: PropertyType.RESIDENTIAL, title: "Contemporary family home in Kilimani", description: "Illustrative demo listing with spacious living areas and convenient urban access.", sizeValue: "2200", sizeUnit: "sq_ft", bedrooms: 4, bathrooms: 3, locality: "Kilimani", county: "Nairobi", price: "28500000" },
    { reference: "ML-DEMO-003", type: PropertyType.COMMERCIAL, title: "Commercial opportunity in Kitengela", description: "Illustrative commercial property listing for demonstration purposes.", sizeValue: "3200", sizeUnit: "sq_ft", locality: "Kitengela", county: "Kajiado", price: "12000000" }
  ];
  for (const sample of samples) {
    let location = await prisma.location.findFirst({ where: { county: sample.county, locality: sample.locality } });
    if (!location) location = await prisma.location.create({ data: { county: sample.county, locality: sample.locality } });
    const property = await prisma.property.upsert({
      where: { reference: sample.reference },
      update: {},
      create: {
        reference: sample.reference, type: sample.type, title: sample.title,
        description: sample.description, sizeValue: sample.sizeValue,
        sizeUnit: sample.sizeUnit, bedrooms: sample.bedrooms, bathrooms: sample.bathrooms,
        locationId: location.id
      }
    });
    await prisma.listing.upsert({
      where: { id: `00000000-0000-4000-8000-${sample.reference.slice(-3).padStart(12, "0")}` },
      update: {},
      create: {
        id: `00000000-0000-4000-8000-${sample.reference.slice(-3).padStart(12, "0")}`,
        propertyId: property.id, sellerId: demoSeller.id, price: sample.price,
        status: ListingStatus.PUBLISHED, publishedAt: new Date()
      }
    });
  }
  console.log("Demo listings seeded. The demo seller account is for local demonstration only; change/remove its credentials before any shared environment.");
}
main().catch(e => { console.error(e); process.exitCode = 1; }).finally(() => prisma.$disconnect());
