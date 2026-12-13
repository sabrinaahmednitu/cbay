import mongoose, { Schema, type InferSchemaType, type Model } from "mongoose";

const GiftCardSchema = new Schema(
  {
    // Only a SHA-256 hash of the code is stored. The raw code is shown once, at creation.
    codeHash: { type: String, required: true, unique: true, select: false },
    last4: { type: String, required: true },
    label: { type: String, trim: true, maxlength: 120 },
    initialCents: { type: Number, required: true, min: 1 },
    balanceCents: { type: Number, required: true, min: 0 },
    currency: { type: String, default: "usd" },
    active: { type: Boolean, default: true },
    expiresAt: { type: Date },
    redemptions: [
      {
        _id: false,
        order: { type: Schema.Types.ObjectId, ref: "Order" },
        orderNumber: String,
        amountCents: { type: Number, required: true },
        status: { type: String, enum: ["reserved", "redeemed", "released"], default: "reserved" },
        createdAt: { type: Date, default: Date.now },
        settledAt: { type: Date },
      },
    ],
  },
  { timestamps: true },
);

GiftCardSchema.index({ active: 1, expiresAt: 1 });

export type GiftCardDoc = InferSchemaType<typeof GiftCardSchema> & { _id: mongoose.Types.ObjectId };
export const GiftCard: Model<GiftCardDoc> =
  (mongoose.models.GiftCard as Model<GiftCardDoc>) ||
  mongoose.model<GiftCardDoc>("GiftCard", GiftCardSchema);
