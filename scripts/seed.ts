import bcrypt from "bcryptjs";
import mongoose from "mongoose";
import { Admin } from "../src/models/Admin";
import { Product } from "../src/models/Product";

async function main() {
  const uri = process.env.MONGODB_URI;
  const email = (process.env.SEED_ADMIN_EMAIL || "").toLowerCase();
  const password = process.env.SEED_ADMIN_PASSWORD || "";
  if (!uri) throw new Error("MONGODB_URI is not set (put it in .env.local)");
  if (!email || password.length < 12) throw new Error("Set SEED_ADMIN_EMAIL and a SEED_ADMIN_PASSWORD of 12+ characters in .env.local");

  await mongoose.connect(uri);

  const passwordHash = await bcrypt.hash(password, 12);
  await Admin.findOneAndUpdate(
    { email },
    { $set: { email, name: "Store Admin", passwordHash, role: "superadmin", active: true } },
    { upsert: true },
  );
  console.log(`Admin ready: ${email}`);

  if (!(await Product.exists({ slug: "sample-trail-mountain-bike" }))) {
    await Product.create({
      slug: "sample-trail-mountain-bike",
      title: "Sample Carbon Trail Mountain Bike (Large)",
      subtitle: "SAMPLE LISTING - replace or delete from the admin dashboard",
      condition: "Used",
      conditionNote: "An item that has been used previously.",
      priceCents: 60000,
      images: ["/samples/bike-1.svg", "/samples/bike-2.svg", "/samples/bike-3.svg"],
      categoryPath: ["Sporting Goods", "Cycling", "Bicycles"],
      seller: { name: "demo-seller", feedbackCount: 892, positivePercent: 100 },
      memberBadge: "Longtime",
      watchers: 1,
      viewedPerHour: 40,
      shipping: { costCents: 0, estimate: "Estimated delivery time 2-4 business days.", location: "Springfield, IL, United States", shipsTo: "United States", deliveryDays: 5 },
      paymentsInfo: "Pay securely by card through Stripe, or apply a CBAY gift card.",
      returnsInfo: "60 days money back.",
      coverageInfo: "Eligible for CBAY Purchase Protection.",
      sellerNotes: "May have some signs of cosmetic wear, but is fully operational and functions as intended.",
      description: "Demo description. Edit this text in the admin dashboard.\n\nFull suspension carbon frame, 11-speed drivetrain, hydraulic disc brakes.",
      specifics: [
        { label: "Wheel Size", value: "27.5 in" },
        { label: "Brake Type", value: "Disc Brake - Hydraulic" },
        { label: "Frame Size", value: "Large" },
        { label: "Suspension Type", value: "Full Suspension (Front & Rear)" },
        { label: "Bike Type", value: "Mountain Bike" },
        { label: "Number of Speeds", value: "11 Speed" },
        { label: "Material", value: "Carbon Fibre" },
        { label: "Department", value: "Men" },
      ],
      stock: 1,
      available: true,
    });
    console.log("Sample product created: /item/sample-trail-mountain-bike");
  }
  await mongoose.disconnect();
}

main().catch((e) => { console.error(e instanceof Error ? e.message : e); process.exit(1); });
