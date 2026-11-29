import type { CheckoutSessionResponse } from "../api/types"

export interface PaymentSummary {
  subtotal: number
  deliveryFee: number
  voucherDiscount: number
  total: number
}

/** Money arrives from the API in kobo; every summary value is converted to naira. */
export function getPaymentSummary(session: CheckoutSessionResponse): PaymentSummary {
  const subtotal =
    (session.sellerGroups ?? []).reduce((sum, group) => sum + (group.subtotal ?? 0), 0) / 100
  const deliveryFee = (session.deliveryFee ?? 0) / 100
  const voucherDiscount = (session.voucherDiscountAmount ?? 0) / 100
  const total = (session.totalAmount ?? 0) / 100

  return { subtotal, deliveryFee, voucherDiscount, total }
}

export function getVoucherBadge(session: CheckoutSessionResponse): string | null {
  if (session.voucherSellerEmail) {
    const sellerGroup = session.sellerGroups?.find(
      (group) =>
        group.sellerEmail?.trim().toLowerCase() ===
        session.voucherSellerEmail?.trim().toLowerCase()
    )
    const seller = sellerGroup?.storeName?.trim() || session.voucherSellerEmail
    return `Seller-funded discount — applies to ${seller}'s items`
  }
  if (session.voucherFundedBy === "platform" && (session.voucherCode || session.voucherDiscountAmount)) {
    return "Platform-funded discount — applies to your order"
  }
  return null
}
