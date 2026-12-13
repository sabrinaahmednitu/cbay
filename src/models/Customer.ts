import mongoose, { Schema, type InferSchemaType, type Model } from "mongoose";

const CustomerSchema = new Schema(
  {
    email: { type: String, required: true, unique: true, lowercase: true, trim: true },
    firstName: { type: String, required: true, trim: true, maxlength: 80 },
    lastName: { type: String, required: true, trim: true, maxlength: 80 },
    phone: { type: String, required: true, trim: true, maxlength: 30 },
    shipping: {
      country: { type: String, trim: true },
      state: { type: String, trim: true },
      address: { type: String, trim: true },
      zip: { type: String, trim: true },
    },
    orders: [{ type: Schema.Types.ObjectId, ref: "Order" }],
    totalSpentCents: { type: Number, default: 0, min: 0 },
    orderCount: { type: Number, default: 0, min: 0 },
  },
  { timestamps: true },
);

CustomerSchema.index({ lastName: 1, firstName: 1 });

export type CustomerDoc = InferSchemaType<typeof CustomerSchema> & { _id: mongoose.Types.ObjectId };
export const Customer: Model<CustomerDoc> =
  (mongoose.models.Customer as Model<CustomerDoc>) ||
  mongoose.model<CustomerDoc>("Customer", CustomerSchema);
