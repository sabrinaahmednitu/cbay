import type { ProductInput } from "./validation";

/** Maps the flat admin form payload onto the nested Product document shape. */
export function productDocFromInput(d: ProductInput) {
  return {
    title: d.title,
    subtitle: d.subtitle,
    condition: d.condition,
    conditionNote: d.conditionNote,
    priceCents: d.price,
    images: d.images,
    categoryPath: d.categoryPath,
    seller: { name: d.sellerName, feedbackCount: d.sellerFeedbackCount, positivePercent: d.sellerPositivePercent },
    memberBadge: d.memberBadge,
    watchers: d.watchers,
    viewedPerHour: d.viewedPerHour,
    shipping: {
      costCents: d.shippingPrice,
      estimate: d.shippingEstimate,
      location: d.shippingLocation,
      shipsTo: d.shipsTo,
      deliveryDays: d.deliveryDays,
    },
    paymentsInfo: d.paymentsInfo,
    returnsInfo: d.returnsInfo,
    coverageInfo: d.coverageInfo,
    description: d.description,
    sellerNotes: d.sellerNotes,
    specifics: d.specifics,
    stock: d.stock,
    available: d.available,
  };
}
