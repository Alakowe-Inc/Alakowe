import { act, renderHook, waitFor } from "@testing-library/react"
import { QueryClient, QueryClientProvider } from "@tanstack/react-query"
import { beforeEach, describe, expect, it, vi } from "vitest"
import type { ReactNode } from "react"

const { validateVoucherMock, withMockMock } = vi.hoisted(() => ({
  validateVoucherMock: vi.fn(),
  withMockMock: vi.fn(),
}))

vi.mock("../lib/api/voucher/voucher.api", () => ({ validateVoucherApi: validateVoucherMock }))
vi.mock("../lib/api/use-mock", () => ({ withMock: withMockMock }))

import { useValidateVoucher } from "../lib/api/voucher/voucher.hooks"

const queryClient = new QueryClient({
  defaultOptions: { mutations: { retry: false } },
})

function wrapper({ children }: { children: ReactNode }) {
  return <QueryClientProvider client={queryClient}>{children}</QueryClientProvider>
}

describe("useValidateVoucher", () => {
  beforeEach(() => {
    validateVoucherMock.mockReset()
    withMockMock.mockReset()
    withMockMock.mockImplementation((_mock, apiFn: () => Promise<unknown>) => apiFn())
  })

  it("forwards cartItemIds and preserves the scoped preview response", async () => {
    const scopedPreview = {
      voucherCode: "SELLER20",
      discountPercent: 20,
      discountAmount: 34000,
      amountCap: 500000,
      eligibleSubtotal: 170000,
      sellerEmail: "seller@example.com",
      fundedBy: "seller",
      message: "Voucher applied!",
    }
    validateVoucherMock.mockResolvedValue(scopedPreview)

    const { result } = renderHook(() => useValidateVoucher(), { wrapper })

    let data: unknown
    await act(async () => {
      data = await result.current.mutateAsync({
        voucherCode: "SELLER20",
        cartItemIds: [12, 15, 19],
      })
    })

    await waitFor(() => expect(validateVoucherMock).toHaveBeenCalledTimes(1))
    expect(validateVoucherMock).toHaveBeenCalledWith({
      voucherCode: "SELLER20",
      cartItemIds: [12, 15, 19],
    })
    expect(data).toEqual(scopedPreview)
    expect(withMockMock).toHaveBeenCalledTimes(1)
  })
})
