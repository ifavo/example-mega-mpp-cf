import {
  createPublicClient,
  createWalletClient,
  custom,
  http,
  type Address,
} from "viem";

import type { AppConfig } from "./types.js";
import { createAppChain, type EthereumProvider } from "./wallet.js";

export function requireProvider(
  provider: EthereumProvider | undefined = window.ethereum,
): EthereumProvider {
  if (!provider) {
    throw new Error(
      "Install an EIP-1193 wallet before you try the payment.",
    );
  }

  return provider;
}

export function createAppClients(parameters: {
  account: Address;
  config: AppConfig;
  provider?: EthereumProvider | undefined;
}) {
  const provider = requireProvider(parameters.provider);
  const chain = createAppChain(parameters.config);

  return {
    chain,
    provider,
    publicClient: createPublicClientForConfig(parameters.config),
    walletClient: createWalletClient({
      account: parameters.account,
      chain,
      transport: custom(provider),
    }),
  };
}

export function createPublicClientForConfig(config: AppConfig) {
  return createPublicClient({
    chain: createAppChain(config),
    transport: http(config.rpcUrl),
  });
}
