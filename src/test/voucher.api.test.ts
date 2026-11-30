import { beforeEach, describe, expect, it, vi } from "vitest"

const { postMock } = vi.hoisted(() => ({ postMock: vi.fn() }))

vi.mock("../lib/api/client", () => ({ default: { post: postMock } }))

import client from "../lib/api/client"
import { validateVoucherApi } from "../lib/api/voucher/voucher.api"

describe("validateVoucherApi", () => {
  beforeEach(() => {
    postMock.mockReset()
  })

  it("posts the voucher code and cart item ids with no subtotal query parameter", async () => {
    const response = {
      voucherCode: "SELLER20",
      discountPercent: 20,
      discountAmount: 34000,
      amountCap: 500000,
      eligibleSubtotal: 170000,
      sellerEmail: "seller@example.com",
      fundedBy: "seller",
      message: "Voucher applied!",
    }
    postMock.mockResolvedValue({ data: response })

    const result = await validateVoucherApi({
      voucherCode: "SELLER20",
      cartItemIds: [12, 15, 19],
    })

    expect(result).toEqual(response)
    expect(postMock).toHaveBeenCalledTimes(1)
    const [url, body, config] = postMock.mock.calls[0] as [string, unknown, Record<string, unknown>]
    expect(url).toBe("/api/v1/voucher/validate")
    expect(body).toEqual({ voucherCode: "SELLER20", cartItemIds: [12, 15, 19] })
    expect(config).toEqual({ skipSuccessToast: true })
    expect(config).not.toHaveProperty("params")
    expect(client.post).toBe(postMock)
  })

  it("allows cartItemIds to be omitted", async () => {
    postMock.mockResolvedValue({ data: { voucherCode: "WELCOME10" } })

    await validateVoucherApi({ voucherCode: "WELCOME10" })

    expect(postMock.mock.calls[0][1]).toEqual({ voucherCode: "WELCOME10" })
  })
})
