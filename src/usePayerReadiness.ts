import { useQuery } from "@tanstack/react-query";
import { type Address } from "viem";

import { createPublicClientForConfig } from "./clients.js";
import { PERMIT2_ADDRESS } from "../shared/constants.js";
import { ERC20_ABI } from "../shared/erc20Abi.js";
import type { AppConfig } from "./types.js";

export type PayerReadiness = {
  allowance: string;
  allowanceReady: boolean;
  balance: string;
  balanceReady: boolean;
  blockers: string[];
  formattedAllowance: string;
  formattedBalance: string;
  readyToUnlock: boolean;
};

export function usePayerReadiness(parameters: {
  account: Address | null;
  config: AppConfig | null;
}) {
  return useQuery({
    enabled: Boolean(parameters.account && parameters.config),
    queryFn: async () => {
      const account = parameters.account;
      if (!account) {
        throw new Error(
          "Connect your wallet so we can inspect your USDm allowance and balance.",
        );
      }

      const config = parameters.config;
      if (!config) {
        throw new Error(
          "Get the demo configuration loading before we inspect your wallet readiness.",
        );
      }

      const publicClient = createPublicClientForConfig(config);
      const [allowance, balance] = await Promise.all([
        publicClient.readContract({
          abi: ERC20_ABI,
          address: config.tokenAddress,
          args: [account, PERMIT2_ADDRESS],
          functionName: "allowance",
        }),
        publicClient.readContract({
          abi: ERC20_ABI,
          address: config.tokenAddress,
          args: [account],
          functionName: "balanceOf",
        }),
      ]);

      return createPayerReadiness({
        allowance,
        balance,
        config,
      });
    },
    queryKey: [
      "payer-readiness",
      parameters.account,
      parameters.config?.rpcUrl ?? null,
      parameters.config?.tokenAddress ?? null,
      parameters.config?.charge.amount ?? null,
    ],
  });
}

export function createPayerReadiness(parameters: {
  allowance: bigint;
  balance: bigint;
  config: AppConfig;
}): PayerReadiness {
  const requiredAmount = BigInt(parameters.config.charge.amount);
  const allowanceReady = parameters.allowance >= requiredAmount;
  const balanceReady = parameters.balance >= requiredAmount;
  const blockers: string[] = [];

  if (!balanceReady) {
    blockers.push(
      `Add at least ${parameters.config.charge.displayAmount} to your wallet before you try the Rabbit unlock.`,
    );
  }

  if (!allowanceReady) {
    blockers.push(
      `Enable Permit2 (${PERMIT2_ADDRESS}) for your ${parameters.config.tokenSymbol} before you unlock the Rabbit.`,
    );
  }

  return {
    allowance: parameters.allowance.toString(),
    allowanceReady,
    balance: parameters.balance.toString(),
    balanceReady,
    blockers,
    formattedAllowance: formatTokenAmount(
      parameters.allowance,
      parameters.config.tokenDecimals,
    ),
    formattedBalance: formatTokenAmount(
      parameters.balance,
      parameters.config.tokenDecimals,
    ),
    readyToUnlock: allowanceReady && balanceReady,
  };
}

function formatTokenAmount(amount: bigint, decimals: number): string {
  const fractionDigits = 2n;
  const negative = amount < 0n;
  const absoluteAmount = negative ? -amount : amount;
  const base = 10n ** BigInt(decimals);
  const scale = 10n ** fractionDigits;
  const roundedAmount = (absoluteAmount * scale + base / 2n) / base;
  const whole = roundedAmount / scale;
  const fraction = roundedAmount % scale;
  const groupedWhole = whole
    .toString()
    .replace(/\B(?=(\d{3})+(?!\d))/g, ",");
  const prefix = negative ? "-" : "";

  return `${prefix}${groupedWhole}.${fraction.toString().padStart(2, "0")}`;
}
