import client from "../client"
import type { ApplyVoucherRequest, ApplyVoucherResponse } from "../types"

export async function validateVoucherApi(
  body: ApplyVoucherRequest,
): Promise<ApplyVoucherResponse> {
  const { data } = await client.post("/api/v1/voucher/validate", body, {
    skipSuccessToast: true,
  })
  return data as ApplyVoucherResponse
}
