import mongoose, { Schema, type InferSchemaType, type Model } from "mongoose";

export const PAYMENT_STATUSES = ["pending", "paid", "failed", "refunded", "cancelled"] as const;
export const FULFILLMENT_STATUSES = ["unfulfilled", "processing", "shipped", "delivered", "cancelled"] as const;

const OrderSchema = new Schema(
  {
    orderNumber: { type: String, required: true, unique: true },
    customer: { type: Schema.Types.ObjectId, ref: "Customer", required: true, index: true },
    items: {
      type: [
        {
          _id: false,
          product: { type: Schema.Types.ObjectId, ref: "Product", required: true },
          title: { type: String, required: true },
          image: { type: String },
          priceCents: { type: Number, required: true, min: 0 },
          quantity: { type: Number, required: true, min: 1, default: 1 },
        },
      ],
      validate: [(v: unknown[]) => v.length > 0, "Order needs at least one item"],
    },
    shippingAddress: {
      firstName: { type: String, required: true },
      lastName: { type: String, required: true },
      email: { type: String, required: true },
      phone: { type: String, required: true },
      country: { type: String, required: true },
      state: { type: String, required: true },
      address: { type: String, required: true },
      zip: { type: String, required: true },
    },
    subtotalCents: { type: Number, required: true, min: 0 },
    shippingCents: { type: Number, required: true, min: 0 },
    giftCardCents: { type: Number, default: 0, min: 0 },
    giftCard: { type: Schema.Types.ObjectId, ref: "GiftCard" },
    totalCents: { type: Number, required: true, min: 0 }, // amount charged through Stripe
    currency: { type: String, default: "usd" },
    paymentStatus: { type: String, enum: PAYMENT_STATUSES, default: "pending", index: true },
    fulfillmentStatus: { type: String, enum: FULFILLMENT_STATUSES, default: "unfulfilled", index: true },
    payment: { type: Schema.Types.ObjectId, ref: "Payment" },
    trackingNumber: { type: String, trim: true },
    notes: { type: String, trim: true, maxlength: 1000 },
  },
  { timestamps: true },
);

OrderSchema.index({ createdAt: -1 });
OrderSchema.index({ "shippingAddress.email": 1 });

export type OrderDoc = InferSchemaType<typeof OrderSchema> & { _id: mongoose.Types.ObjectId };
export const Order: Model<OrderDoc> =
  (mongoose.models.Order as Model<OrderDoc>) || mongoose.model<OrderDoc>("Order", OrderSchema);
