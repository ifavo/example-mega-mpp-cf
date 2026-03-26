import type { Address } from "viem";

import {
  getConnectedWalletAccount,
  observeWalletAccount,
  type EthereumProvider,
} from "./wallet.js";

describe("wallet account helpers", () => {
  it("reads the currently connected wallet account", async () => {
    const provider = createProvider([
      "0x1111111111111111111111111111111111111111",
    ]);

    await expect(getConnectedWalletAccount(provider)).resolves.toBe(
      "0x1111111111111111111111111111111111111111",
    );
    expect(provider.request).toHaveBeenCalledWith({
      method: "eth_accounts",
    });
  });

  it("subscribes to wallet account changes and cleans up", () => {
    const provider = createProvider([]);
    const onAccountChange = vi.fn();

    const cleanup = observeWalletAccount(provider, onAccountChange);

    provider.emit("accountsChanged", [
      "0x2222222222222222222222222222222222222222",
    ]);
    provider.emit("accountsChanged", []);

    expect(onAccountChange).toHaveBeenNthCalledWith(
      1,
      "0x2222222222222222222222222222222222222222",
    );
    expect(onAccountChange).toHaveBeenNthCalledWith(2, null);

    cleanup?.();
    provider.emit("accountsChanged", [
      "0x3333333333333333333333333333333333333333",
    ]);
    expect(onAccountChange).toHaveBeenCalledTimes(2);
  });
});

function createProvider(initialAccounts: Address[]): EthereumProvider & {
  emit: (eventName: string, payload: unknown) => void;
  request: ReturnType<typeof vi.fn>;
} {
  const listeners = new Map<string, Set<(payload: unknown) => void>>();
  let accounts = [...initialAccounts];

  return {
    emit(eventName, payload) {
      if (eventName === "accountsChanged" && Array.isArray(payload)) {
        accounts = payload.filter(
          (value): value is Address => typeof value === "string",
        );
      }

      for (const listener of listeners.get(eventName) ?? []) {
        listener(payload);
      }
    },
    on(eventName, listener) {
      const scopedListeners = listeners.get(eventName) ?? new Set();
      scopedListeners.add(listener);
      listeners.set(eventName, scopedListeners);
    },
    removeListener(eventName, listener) {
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
