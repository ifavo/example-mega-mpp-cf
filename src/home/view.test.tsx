import { act, render, screen, waitFor } from "@testing-library/react";
import type { Address } from "viem";

import { HomeView } from "./view.js";
import { useApprovePermit2 } from "../useApprovePermit2.js";
import { useChargeRequest } from "../useChargeRequest.js";
import { usePayerReadiness } from "../usePayerReadiness.js";
import { usePublicConfig } from "../usePublicConfig.js";

vi.mock("../useApprovePermit2.js", () => ({
  useApprovePermit2: vi.fn(),
}));

vi.mock("../useChargeRequest.js", async (importOriginal) => {
  const actual = await importOriginal<typeof import("../useChargeRequest.js")>();

  return {
    ...actual,
    useChargeRequest: vi.fn(),
  };
});

vi.mock("../usePayerReadiness.js", () => ({
  usePayerReadiness: vi.fn(),
}));

vi.mock("../usePublicConfig.js", () => ({
  usePublicConfig: vi.fn(),
}));

describe("HomeView wallet detection", () => {
  const useApprovePermit2Mock = vi.mocked(useApprovePermit2);
  const useChargeRequestMock = vi.mocked(useChargeRequest);
  const usePayerReadinessMock = vi.mocked(usePayerReadiness);
  const usePublicConfigMock = vi.mocked(usePublicConfig);

  beforeEach(() => {
    usePublicConfigMock.mockReturnValue({
      data: createConfig(),
      error: null,
      isError: false,
      isLoading: false,
    } as unknown as ReturnType<typeof usePublicConfig>);

    usePayerReadinessMock.mockImplementation(({ account }) => ({
      data: account
        ? {
            allowance: "0",
            allowanceReady: false,
            balance: "0",
            balanceReady: false,
            blockers: [],
            formattedAllowance: "0.00",
            formattedBalance: "0.00",
            readyToUnlock: false,
          }
        : null,
      error: null,
      isLoading: false,
      refetch: vi.fn(),
    } as unknown as ReturnType<typeof usePayerReadiness>));

    useApprovePermit2Mock.mockReturnValue({
      isPending: false,
      mutateAsync: vi.fn(),
    } as unknown as ReturnType<typeof useApprovePermit2>);

    useChargeRequestMock.mockReturnValue({
      data: undefined,
      isPending: false,
      mutateAsync: vi.fn(),
      reset: vi.fn(),
    } as unknown as ReturnType<typeof useChargeRequest>);
  });

  afterEach(() => {
    delete window.ethereum;
  });

  it("updates the checklist when the wallet account changes in the provider", async () => {
    const provider = createProvider([]);
    window.ethereum = provider;

    render(<HomeView />);

    await waitFor(() => {
      expect(provider.request).toHaveBeenCalledWith({
        method: "eth_accounts",
      });
    });
    expect(screen.getByText("Connect your wallet")).toBeInTheDocument();

    act(() => {
      provider.emit("accountsChanged", [
        "0x1111111111111111111111111111111111111111",
      ]);
    });

    expect(
      screen.getByText("Your wallet: 0x1111...1111"),
    ).toBeInTheDocument();

    act(() => {
      provider.emit("accountsChanged", []);
    });

    expect(screen.getByText("Connect your wallet")).toBeInTheDocument();
  });
});

function createConfig() {
  return {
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
    submissionMode: "realtime" as const,
    tokenAddress: "0xFAfDdbb3FC7688494971a79cc65DCa3EF82079E7" as Address,
    tokenDecimals: 18,
    tokenSymbol: "USDm",
  };
}

function createProvider(initialAccounts: Address[]) {
  const listeners = new Map<string, Set<(payload: unknown) => void>>();
  let accounts = [...initialAccounts];

  return {
    emit(eventName: string, payload: unknown) {
      if (eventName === "accountsChanged" && Array.isArray(payload)) {
        accounts = payload.filter(
          (value): value is Address => typeof value === "string",
        );
      }

      for (const listener of listeners.get(eventName) ?? []) {
        listener(payload);
      }
    },
    on(eventName: string, listener: (payload: unknown) => void) {
      const scopedListeners = listeners.get(eventName) ?? new Set();
      scopedListeners.add(listener);
      listeners.set(eventName, scopedListeners);
    },
    removeListener(eventName: string, listener: (payload: unknown) => void) {
      listeners.get(eventName)?.delete(listener);
    },
    request: vi.fn(async ({ method }: { method: string }) => {
      if (method === "eth_accounts") {
        return accounts;
      }

      return null;
    }),
  };
}
