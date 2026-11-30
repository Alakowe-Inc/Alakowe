import { render, screen } from "@testing-library/react"
import { MemoryRouter } from "react-router-dom"
import { beforeEach, describe, expect, it, vi } from "vitest"
import type { CheckoutSessionResponse } from "../lib/api/types"

const h = vi.hoisted(() => ({
  session: {
    sessionId: "session-1",
    status: "Pending",
    deliveryFee: 15000,
    totalAmount: 241000,
    voucherCode: "SELLER20",
    voucherDiscountPercent: 20,
    voucherDiscountAmount: 34000,
    voucherSellerEmail: "seller@example.com",
    voucherFundedBy: "seller",
    sellerGroups: [
      {
        sellerEmail: "seller@example.com",
        storeName: "Bookish Chioma",
        subtotal: 170000,
        voucherDiscountAmount: 34000,
        selectedFulfillmentType: "Courier",
        items: [
          {
            listingId: 101,
            title: "Atomic Habits",
            author: "James Clear",
            buyerPrice: 120000,
            quantity: 1,
          },
        ],
      },
      {
        sellerEmail: "other@example.com",
        storeName: "Other Store",
        subtotal: 90000,
        voucherDiscountAmount: 0,
        selectedFulfillmentType: "Courier",
        items: [
          {
            listingId: 102,
            title: "The Alchemist",
            author: "Paulo Coelho",
            buyerPrice: 90000,
            quantity: 1,
          },
        ],
      },
    ],
  } satisfies CheckoutSessionResponse,
  pay: vi.fn(),
  cancel: vi.fn(),
  getSession: vi.fn(),
}))

vi.mock("../context/CheckoutContext", () => ({
  useCheckout: () => ({
    sessionId: h.session.sessionId,
    sessionData: h.session,
    errorBanner: null,
    setErrorBanner: vi.fn(),
  }),
}))
vi.mock("../lib/api/checkout/checkout.hooks", () => ({
  usePayCheckout: () => ({ mutateAsync: h.pay }),
  useCancelCheckout: () => ({ mutate: h.cancel }),
}))
vi.mock("../lib/api/checkout/checkout.api", () => ({
  getCheckoutSessionApi: h.getSession,
}))
vi.mock("@paystack/inline-js", () => ({
  default: class {
    resumeTransaction() {}
  },
}))

import CheckoutSummary from "../pages/LandingPage/Checkout/CheckoutSummary"
import { getPaymentSummary, getVoucherBadge } from "../lib/checkout/summary"

describe("CheckoutSummary with a seller-scoped session", () => {
  beforeEach(() => {
    vi.clearAllMocks()
  })

  it("uses server subtotals, fee, discount and total without subtracting the voucher twice", () => {
    expect(getPaymentSummary(h.session)).toEqual({
      subtotal: 2600,
      deliveryFee: 150,
      voucherDiscount: 340,
      total: 2410,
    })
  })

  it("renders the gross subtotal, separate voucher line and seller-funded badge", () => {
    render(
      <MemoryRouter>
        <CheckoutSummary />
      </MemoryRouter>
    )

    expect(screen.getByText("₦2,600")).toBeInTheDocument()
    expect(screen.getByText("−₦340")).toBeInTheDocument()
    expect(screen.getByText("₦150")).toBeInTheDocument()
    expect(screen.getAllByText("₦2,410").length).toBeGreaterThan(0)
    expect(
      screen.getByText("Seller-funded discount — applies to Bookish Chioma's items")
    ).toBeInTheDocument()
    expect(screen.queryByText("₦2,260")).not.toBeInTheDocument()
  })

  it("labels a global voucher as platform-funded", () => {
    const globalSession: CheckoutSessionResponse = {
      ...h.session,
      voucherCode: "WELCOME10",
      voucherSellerEmail: null,
      voucherFundedBy: "platform",
      voucherDiscountAmount: 26000,
    }

    expect(getVoucherBadge(globalSession)).toBe(
      "Platform-funded discount — applies to your order"
    )
  })
})
