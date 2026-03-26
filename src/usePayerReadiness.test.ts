import { createPayerReadiness } from "./usePayerReadiness.js";
import { PERMIT2_ADDRESS } from "../shared/constants.js";
import type { AppConfig } from "./types.js";

const config: AppConfig = {
  apiOrigin: "https://example.test",
  chainId: 4326,
  chainName: "MegaETH",
  charge: {
    amount: "10000000000000000",
    blockers: [],
    description: "Unlock the paid Rabbit GIF",
    displayAmount: "0.01 USDm",
    endpoint: "/api/charge",
    ready: true,
  },
  recipient: "0x1111111111111111111111111111111111111111",
  rpcUrl: "https://mainnet.megaeth.com/rpc",
  submissionMode: "realtime",
  tokenAddress: "0xFAfDdbb3FC7688494971a79cc65DCa3EF82079E7",
  tokenDecimals: 18,
  tokenSymbol: "USDm",
};

describe("createPayerReadiness", () => {
  it("marks the wallet ready when balance and allowance cover the charge", () => {
    const result = createPayerReadiness({
      allowance: 10_000_000_000_000_000n,
      balance: 10_000_000_000_000_000n,
      config,
    });

    expect(result.allowanceReady).toBe(true);
    expect(result.balanceReady).toBe(true);
    expect(result.readyToUnlock).toBe(true);
    expect(result.blockers).toHaveLength(0);
    expect(result.formattedAllowance).toBe("0.01");
    expect(result.formattedBalance).toBe("0.01");
  });

  it("returns instructive blockers when approval and funding are missing", () => {
    const result = createPayerReadiness({
      allowance: 0n,
      balance: 0n,
      config,
    });

    expect(result.readyToUnlock).toBe(false);
    expect(result.blockers.join(" ")).toMatch(/0\.01 USDm/);
    expect(result.blockers.join(" ")).toMatch(PERMIT2_ADDRESS);
    expect(result.blockers.join(" ")).toMatch(/Enable Permit2/i);
  });

  it("formats USDm amounts with two decimal places", () => {
    const result = createPayerReadiness({
      allowance: 1_234_567_890_000_000_000_000n,
      balance: 2_001_232_132_130_000_000n,
      config,
    });

    expect(result.formattedAllowance).toBe("1,234.57");
    expect(result.formattedBalance).toBe("2.00");
  });
});
