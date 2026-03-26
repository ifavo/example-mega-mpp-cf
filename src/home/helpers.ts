import type { Address } from "viem";

export function formatAddress(address: Address | null | undefined): string {
  if (!address) {
    return "Connect your wallet";
  }

  return `${address.slice(0, 6)}...${address.slice(-4)}`;
}
