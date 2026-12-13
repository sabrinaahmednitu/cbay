import mongoose, { Schema, type InferSchemaType, type Model } from "mongoose";

const ProductSchema = new Schema(
  {
    slug: { type: String, required: true, unique: true, lowercase: true, trim: true },
    title: { type: String, required: true, trim: true, maxlength: 200 },
    subtitle: { type: String, trim: true, maxlength: 240, default: "" },
    condition: { type: String, trim: true, default: "Used" },
    conditionNote: { type: String, trim: true, maxlength: 600, default: "" },
    priceCents: { type: Number, required: true, min: 0 },
    currency: { type: String, default: "usd", lowercase: true },
    images: { type: [String], default: [] },
    categoryPath: { type: [String], default: [] },
    seller: {
      name: { type: String, required: true, trim: true, default: "cbay-seller" },
      feedbackCount: { type: Number, default: 0, min: 0 },
      positivePercent: { type: Number, default: 100, min: 0, max: 100 },
    },
    memberBadge: { type: String, default: "Longtime" },
    watchers: { type: Number, default: 0, min: 0 },
    viewedPerHour: { type: Number, default: 0, min: 0 },
    shipping: {
      costCents: { type: Number, default: 0, min: 0 },
      estimate: { type: String, default: "Estimated delivery time 2-4 business days." },
      location: { type: String, default: "" },
      shipsTo: { type: String, default: "United States" },
      deliveryDays: { type: Number, default: 5, min: 0 },
    },
    paymentsInfo: { type: String, default: "" },
    returnsInfo: { type: String, default: "" },
    coverageInfo: { type: String, default: "" },
    description: { type: String, default: "" },
    sellerNotes: { type: String, default: "" },
    specifics: {
      type: [{ _id: false, label: { type: String, trim: true }, value: { type: String, trim: true } }],
      default: [],
    },
    stock: { type: Number, default: 1, min: 0 },
    available: { type: Boolean, default: true },
  },
  { timestamps: true },
);

ProductSchema.index({ available: 1, createdAt: -1 });
ProductSchema.index({ title: "text", subtitle: "text" });

export type ProductDoc = InferSchemaType<typeof ProductSchema> & { _id: mongoose.Types.ObjectId };
export const Product: Model<ProductDoc> =
  (mongoose.models.Product as Model<ProductDoc>) ||
  mongoose.model<ProductDoc>("Product", ProductSchema);
