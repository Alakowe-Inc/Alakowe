import { fireEvent, render, screen, waitFor } from "@testing-library/react"
import { MemoryRouter } from "react-router-dom"
import { beforeEach, describe, expect, it, vi } from "vitest"

const h = vi.hoisted(() => {
  const cartItems = [
    {
      id: 12,
      listingId: 101,
      title: "Atomic Habits",
      author: "James Clear",
      coverColor: "#C8A97E",
      buyerPrice: 1200,
      unitPrice: 1200,
      quantity: 1,
      sellerEmail: "seller@example.com",
      storeName: "Bookish Chioma",
      storeSlug: "bookish-chioma",
      fulfillmentOption: "Courier" as const,
    },
    {
      id: 15,
      listingId: 102,
      title: "The Alchemist",
      author: "Paulo Coelho",
      coverColor: "#2E4057",
      buyerPrice: 500,
      unitPrice: 500,
      quantity: 1,
      sellerEmail: "other@example.com",
      storeName: "Other Store",
      fulfillmentOption: "Courier" as const,
    },
  ]

  const checkout = {
    contactForm: { fullName: "Amaka Okonkwo", email: "amaka@example.com", phone: "08012345678" },
    addressMode: "saved" as const,
    selectedShippingAddressId: 1 as number | "",
    newStateId: "" as number | "",
    newAreaId: "" as number | "",
    newAddressLine: "",
    sessionId: null as string | null,
    sessionData: null,
    voucher: null,
    errorBanner: null as string | null,
    setContactForm: vi.fn(),
    setAddressMode: vi.fn(),
    setSelectedShippingAddressId: vi.fn(),
    setNewStateId: vi.fn(),
    setNewAreaId: vi.fn(),
    setNewAddressLine: vi.fn(),
    setSessionData: vi.fn(),
    setVoucher: vi.fn(),
    clearVoucher: vi.fn(),
    setErrorBanner: vi.fn(),
    resetCheckout: vi.fn(),
  }

  return {
    cartItems,
    checkout,
    validateVoucher: vi.fn(),
    startCheckout: vi.fn(),
    validateCart: vi.fn(),
    toastError: vi.fn(),
  }
})

vi.mock("react-toastify", () => ({
  toast: { error: h.toastError, success: vi.fn() },
}))
vi.mock("../lib/api/voucher/voucher.hooks", () => ({
  useValidateVoucher: () => ({ mutateAsync: h.validateVoucher, isPending: false }),
}))
vi.mock("../lib/api/checkout/checkout.hooks", () => ({
  useStartCheckout: () => ({ mutateAsync: h.startCheckout, isPending: false }),
}))
vi.mock("../lib/api/cart/cart.hooks", () => ({
  useValidateCart: () => ({ mutateAsync: h.validateCart }),
}))
vi.mock("../lib/api/shipping-addresses/shipping-addresses.hooks", () => ({
  useShippingAddresses: () => [],
  useCreateShippingAddress: () => ({ mutateAsync: vi.fn() }),
}))
vi.mock("../lib/api/location/location.hooks", () => ({
  useStates: () => [],
  useAreasByState: () => [],
}))
vi.mock("../context/CartContext", () => ({
  useCart: () => ({ items: h.cartItems, removeFromCart: vi.fn() }),
}))
vi.mock("../context/CheckoutContext", () => ({
  useCheckout: () => h.checkout,
}))
vi.mock("@/components/ui/form-controls", () => ({
  FormControl: ({ style: _style, ...props }: React.InputHTMLAttributes<HTMLInputElement>) => (
    <input {...props} />
  ),
  SelectBoxControl: () => <div />,
  RadioControl: () => <div />,
}))

import ShippingDetails from "../pages/LandingPage/Checkout/ShippingDetails"

function renderShippingDetails() {
  return render(
    <MemoryRouter>
      <ShippingDetails />
    </MemoryRouter>
  )
}

describe("ShippingDetails voucher preview", () => {
  beforeEach(() => {
    vi.clearAllMocks()
    h.checkout.voucher = null
    h.validateCart.mockResolvedValue({ isValid: true, issues: [] })
  })

  it("stores a scoped preview and shows a friendly seller name without a subtotal query", async () => {
    h.validateVoucher.mockResolvedValue({
      voucherCode: "SELLER20",
      discountPercent: 20,
      discountAmount: 34000,
      amountCap: 500000,
      eligibleSubtotal: 170000,
      sellerEmail: "seller@example.com",
      fundedBy: "seller",
      message: "Backend message that should not be displayed verbatim",
    })

    renderShippingDetails()

    fireEvent.change(screen.getByPlaceholderText("e.g. WELCOME10"), {
      target: { value: "seller20" },
    })
    fireEvent.click(screen.getByRole("button", { name: "Apply" }))

    await waitFor(() =>
      expect(h.checkout.setVoucher).toHaveBeenCalledWith({
        code: "SELLER20",
        discountAmount: 34000,
        eligibleSubtotal: 170000,
        sellerEmail: "seller@example.com",
        fundedBy: "seller",
      })
    )
    expect(h.validateVoucher).toHaveBeenCalledWith({
      voucherCode: "SELLER20",
      cartItemIds: [12, 15],
    })
    expect(screen.getByText(/20% off items from Bookish Chioma/)).toBeInTheDocument()
    expect(screen.getByText(/₦1,700 of eligible items/)).toBeInTheDocument()
  })

  it("shows the backend error inline and as a toast, then disables Apply for an ineligible scope", async () => {
    const message = "This voucher does not apply to any items in your cart."
    h.validateVoucher.mockRejectedValue(new Error(message))

    renderShippingDetails()

    fireEvent.change(screen.getByPlaceholderText("e.g. WELCOME10"), {
      target: { value: "SELLER20" },
    })
    fireEvent.click(screen.getByRole("button", { name: "Apply" }))

    await waitFor(() => expect(h.toastError).toHaveBeenCalledWith(message))
    expect(screen.getByText(message)).toBeInTheDocument()
    expect(h.checkout.clearVoucher).toHaveBeenCalled()
    expect(screen.getByRole("button", { name: "Apply" })).toBeDisabled()
  })

  it("explains that an in-scope preview with no eligible items only covers that seller", async () => {
    h.validateVoucher.mockResolvedValue({
      voucherCode: "SELLER20",
      discountPercent: 20,
      discountAmount: 0,
      eligibleSubtotal: 0,
      sellerEmail: "seller@example.com",
      fundedBy: "seller",
    })

    renderShippingDetails()

    fireEvent.change(screen.getByPlaceholderText("e.g. WELCOME10"), {
      target: { value: "SELLER20" },
    })
    fireEvent.click(screen.getByRole("button", { name: "Apply" }))

    await waitFor(() =>
      expect(
        screen.getByText("This voucher only applies to items from Bookish Chioma.")
      ).toBeInTheDocument()
    )
    expect(h.checkout.setVoucher).not.toHaveBeenCalled()
    expect(screen.getByRole("button", { name: "Apply" })).toBeDisabled()
  })
})
