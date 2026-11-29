import { useMutation } from "@tanstack/react-query"
import { withMock } from "../use-mock"
import { validateVoucherApi } from "./voucher.api"
import type { ApplyVoucherResponse } from "../types"

const mockValidate: ApplyVoucherResponse = {
  voucherCode: "WELCOME10",
  discountPercent: 10,
  discountAmount: 150000,
  amountCap: 200000,
  eligibleSubtotal: 1500000,
  sellerEmail: "seller@example.com",
  fundedBy: "seller",
  message: "Voucher applied! You save ₦1,500.00 on items from seller@example.com.",
}

export interface ValidateVoucherArgs {
  voucherCode: string
  cartItemIds?: number[]
}

export function useValidateVoucher() {
  return useMutation({
    mutationFn: (args: ValidateVoucherArgs): Promise<ApplyVoucherResponse> =>
      withMock(
        mockValidate,
        () =>
          validateVoucherApi({
            voucherCode: args.voucherCode,
            cartItemIds: args.cartItemIds,
          }),
      ),
  })
}
