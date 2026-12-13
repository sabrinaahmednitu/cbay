import mongoose, { Schema, type InferSchemaType, type Model } from "mongoose";
import { PAYMENT_STATUSES } from "./Order";

const PaymentSchema = new Schema(
  {
    order: { type: Schema.Types.ObjectId, ref: "Order", required: true, index: true },
    stripeSessionId: { type: String, index: true, sparse: true },
    stripePaymentIntentId: { type: String, index: true, sparse: true },
    stripeChargeId: { type: String },
    amountCents: { type: Number, required: true, min: 0 },
    refundedCents: { type: Number, default: 0, min: 0 },
    currency: { type: String, default: "usd" },
    status: { type: String, enum: PAYMENT_STATUSES, default: "pending", index: true },
    failureReason: { type: String },
    refunds: [
      {
        _id: false,
        stripeRefundId: String,
        amountCents: Number,
        reason: String,
        createdAt: { type: Date, default: Date.now },
      },
    ],
    // Stripe event ids already applied, so webhook retries are idempotent.
    processedEvents: { type: [String], default: [], select: false },
    paidAt: { type: Date },
  },
  { timestamps: true },
);

export type PaymentDoc = InferSchemaType<typeof PaymentSchema> & { _id: mongoose.Types.ObjectId };
export const Payment: Model<PaymentDoc> =
  (mongoose.models.Payment as Model<PaymentDoc>) ||
  mongoose.model<PaymentDoc>("Payment", PaymentSchema);
