import { defineChain, isAddress, numberToHex, type Address } from "viem";

import type { AppConfig } from "./types.js";

const ACCOUNTS_CHANGED_EVENT = "accountsChanged";
const UNKNOWN_CHAIN_CODE = 4902;
const USER_REJECTED_REQUEST_CODE = 4001;

export type EthereumProvider = {
  on?: ((eventName: string, listener: EthereumProviderListener) => void) | undefined;
  request: (parameters: {
    method: string;
    params?: unknown[] | undefined;
  }) => Promise<unknown>;
  removeListener?:
    | ((eventName: string, listener: EthereumProviderListener) => void)
    | undefined;
};

export async function connectWalletForAppChain(
  config: AppConfig,
  provider: EthereumProvider | undefined,
): Promise<Address | null> {
  if (!provider) {
    throw new Error(
      "Install an EIP-1193 wallet before you try the payment.",
    );
  }

  try {
    await provider.request({
      method: "wallet_switchEthereumChain",
      params: [{ chainId: numberToHex(config.chainId) }],
    });
  } catch (error) {
    if (isUserRejectedRequest(error)) {
      throw new Error(
        "Approve the MegaETH mainnet network switch before you try the payment.",
      );
    }

    if (!isUnknownChainError(error)) {
      throw new Error(getNetworkSwitchErrorMessage(error));
    }

    await provider.request({
      method: "wallet_addEthereumChain",
      params: [
        {
          chainId: numberToHex(config.chainId),
          chainName: config.chainName,
          nativeCurrency: {
            decimals: 18,
            name: "Ether",
            symbol: "ETH",
          },
          rpcUrls: [config.rpcUrl],
        },
      ],
    });
  }

  const accounts = (await provider.request({
    method: "eth_requestAccounts",
  })) as string[];
  const account = accounts[0] as Address | undefined;

  return account ?? null;
}

export async function getConnectedWalletAccount(
  provider: EthereumProvider | undefined,
): Promise<Address | null> {
  if (!provider) {
    return null;
  }

  const accounts = await provider.request({
    method: "eth_accounts",
  });

  return toPrimaryWalletAccount(accounts);
}

export function observeWalletAccount(
  provider: EthereumProvider | undefined,
  onAccountChange: (account: Address | null) => void,
): (() => void) | null {
  if (!supportsWalletAccountEvents(provider)) {
    return null;
  }

  const handleAccountsChanged: EthereumProviderListener = (accounts) => {
    onAccountChange(toPrimaryWalletAccount(accounts));
  };

  provider.on(ACCOUNTS_CHANGED_EVENT, handleAccountsChanged);

  return () => {
    provider.removeListener?.(ACCOUNTS_CHANGED_EVENT, handleAccountsChanged);
  };
}

export function createAppChain(config: AppConfig) {
  return defineChain({
    id: config.chainId,
    name: config.chainName,
    nativeCurrency: {
      decimals: 18,
      name: "Ether",
      symbol: "ETH",
    },
    rpcUrls: {
      default: {
        http: [config.rpcUrl],
      },
    },
  });
}

function getErrorCode(error: unknown): number | undefined {
  if (typeof error !== "object" || error === null) {
    return undefined;
  }

  const code = Reflect.get(error, "code");
  return typeof code === "number" ? code : undefined;
}

function getErrorMessage(error: unknown): string {
  if (error instanceof Error) {
    return error.message;
  }

  return typeof error === "string" ? error : "";
}

function getNetworkSwitchErrorMessage(error: unknown): string {
  const message = getErrorMessage(error);
  if (message) {
    return `${message} Switch to MegaETH mainnet, then try again.`;
  }

  return "Switch your wallet to MegaETH mainnet before you try the payment.";
}

function isUnknownChainError(error: unknown): boolean {
  if (getErrorCode(error) === UNKNOWN_CHAIN_CODE) {
    return true;
  }

  return /unknown chain|unrecognized chain|wallet_addEthereumChain/i.test(
    getErrorMessage(error),
  );
}

function isUserRejectedRequest(error: unknown): boolean {
  return getErrorCode(error) === USER_REJECTED_REQUEST_CODE;
}

function supportsWalletAccountEvents(
  provider: EthereumProvider | undefined,
): provider is EthereumProvider &
  Required<Pick<EthereumProvider, "on" | "removeListener">> {
  return (
    typeof provider?.on === "function" &&
    typeof provider.removeListener === "function"
  );
}

function toPrimaryWalletAccount(value: unknown): Address | null {
  if (!Array.isArray(value)) {
    return null;
  }

  const account = value[0];
  if (typeof account !== "string" || !isAddress(account)) {
    return null;
  }

  return account;
}

type EthereumProviderListener = (payload: unknown) => void;

declare global {
  interface Window {
    ethereum?: EthereumProvider;
  }
}
