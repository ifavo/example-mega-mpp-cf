import { REWARD_GIF } from "../shared/constants.js";

import {
  isPaidChargeResponse,
  parseChargeResponse,
  toChargeErrorProgress,
} from "./useChargeRequest.js";

describe("useChargeRequest helpers", () => {
  it("returns the paid Rabbit payload for successful JSON responses", async () => {
    const onReceipt = vi.fn();
    const response = Response.json(
      {
        amount: "10000000000000000",
        description: "Unlock the paid Rabbit GIF",
        recipient: "0x1111111111111111111111111111111111111111",
        rewardGif: REWARD_GIF,
        status: "paid",
        tokenAddress: "0xFAfDdbb3FC7688494971a79cc65DCa3EF82079E7",
      },
      {
        headers: {
          "payment-receipt": "receipt-header-value",
        },
        status: 200,
      },
    );

    const result = await parseChargeResponse(response, onReceipt);

    expect(isPaidChargeResponse(result.resource)).toBe(true);
    expect(result.receipt).toBe("receipt-header-value");
    expect(onReceipt).toHaveBeenCalledWith("receipt-header-value");
  });

  it("throws an instructive error when the retry still returns 402", async () => {
    const onReceipt = vi.fn();
    const response = Response.json(
      {
        detail: "Payment is required (Unlock the paid Rabbit GIF).",
        status: 402,
        title: "Payment Required",
      },
      { status: 402 },
    );

    await expect(parseChargeResponse(response, onReceipt)).rejects.toThrow(
      /Request a fresh challenge or try again after you confirm the wallet finished the payment step/i,
    );
    expect(onReceipt).toHaveBeenCalledWith(null);
  });

  it("maps charge errors into UI-safe progress state", () => {
    expect(toChargeErrorProgress(new Error("Payment retry needed"))).toEqual({
      detail: "Payment retry needed",
      type: "error",
    });
  });
});
