import { megaethMainnet } from "@moldy/mega-mpp-sdk/chains";
import { getAddress, isAddress, type Address } from "viem";
import { privateKeyToAccount } from "viem/accounts";

import {
  CHARGE_AMOUNT,
  CHARGE_DESCRIPTION,
  CHARGE_DISPLAY_AMOUNT,
  CHARGE_ENDPOINT,
  DEFAULT_RPC_URL,
  DEFAULT_SUBMISSION_MODE,
  MAINNET_USDM,
} from "../shared/constants.js";
import type { AppConfig, SubmissionMode } from "../shared/types.js";

export type AppBindings = {
  CHARGE_STORE: DurableObjectNamespace;
  MEGAETH_RECIPIENT_ADDRESS?: string | undefined;
  MEGAETH_RPC_URL?: string | undefined;
  MEGAETH_SETTLEMENT_PRIVATE_KEY?: string | undefined;
  MEGAETH_SUBMISSION_MODE?: string | undefined;
  MPP_SECRET_KEY?: string | undefined;
};

type SettlementAccount = ReturnType<typeof privateKeyToAccount>;

export type AppEnvironment = AppConfig & {
  secretKey?: string | undefined;
  settlementAccount?: SettlementAccount | undefined;
};

export function createAppEnvironment(
  bindings: AppBindings,
  request: Request,
): AppEnvironment {
  const blockers: string[] = [];
  const secretKey = readNonEmpty(bindings.MPP_SECRET_KEY);
  if (!secretKey) {
    blockers.push(
      "Set MPP_SECRET_KEY before retrying. Charge issuance requires a stable secret key.",
    );
  }

  const settlementAccount = resolveSettlementAccount(
    bindings.MEGAETH_SETTLEMENT_PRIVATE_KEY,
    blockers,
  );
  const recipient = resolveRecipientAddress(
    bindings.MEGAETH_RECIPIENT_ADDRESS,
    blockers,
  );
  const submissionMode = resolveSubmissionMode(
    bindings.MEGAETH_SUBMISSION_MODE,
    blockers,
  );

  if (
    recipient &&
    settlementAccount &&
    getAddress(recipient) !== getAddress(settlementAccount.address)
  ) {
    blockers.push(
      "Set MEGAETH_RECIPIENT_ADDRESS to the settlement wallet address before retrying. This permit2 example uses the configured payee as the spender.",
    );
  }

  const rpcUrl = readNonEmpty(bindings.MEGAETH_RPC_URL) ?? DEFAULT_RPC_URL;

  return {
    apiOrigin: new URL(request.url).origin,
    chainId: megaethMainnet.id,
    chainName: megaethMainnet.name,
    charge: {
      amount: CHARGE_AMOUNT,
      blockers,
      description: CHARGE_DESCRIPTION,
      displayAmount: CHARGE_DISPLAY_AMOUNT,
      endpoint: CHARGE_ENDPOINT,
      ready: blockers.length === 0,
    },
    ...(recipient ? { recipient } : {}),
    rpcUrl,
    ...(secretKey ? { secretKey } : {}),
    ...(settlementAccount ? { settlementAccount } : {}),
    submissionMode,
    tokenAddress: MAINNET_USDM.address,
    tokenDecimals: MAINNET_USDM.decimals,
    tokenSymbol: MAINNET_USDM.symbol,
  };
}

export function toPublicConfig(environment: AppEnvironment): AppConfig {
  const { secretKey: _secretKey, settlementAccount: _settlementAccount, ...config } =
    environment;
  return config;
}

function readNonEmpty(value: string | undefined): string | undefined {
  const trimmed = value?.trim();
  return trimmed ? trimmed : undefined;
}

function resolveRecipientAddress(
  value: string | undefined,
  blockers: string[],
): Address | undefined {
  const address = readNonEmpty(value);
  if (!address) {
    blockers.push(
      "Set MEGAETH_RECIPIENT_ADDRESS before retrying. The Worker needs an explicit payee address and does not infer it automatically.",
    );
    return undefined;
  }

  if (!isAddress(address)) {
    blockers.push(
      "Set MEGAETH_RECIPIENT_ADDRESS to a valid EVM address before retrying the Worker.",
    );
    return undefined;
  }

  return getAddress(address);
}

function resolveSettlementAccount(
  value: string | undefined,
  blockers: string[],
): SettlementAccount | undefined {
  const privateKey = readNonEmpty(value);
  if (!privateKey) {
    blockers.push(
      "Set MEGAETH_SETTLEMENT_PRIVATE_KEY before retrying. Server-broadcast Permit2 settlement requires a funded settlement wallet.",
    );
    return undefined;
  }

  try {
    return privateKeyToAccount(privateKey as `0x${string}`);
  } catch {
    blockers.push(
      "Set MEGAETH_SETTLEMENT_PRIVATE_KEY to a valid 32-byte hex private key before retrying the Worker.",
    );
    return undefined;
  }
}

function resolveSubmissionMode(
  value: string | undefined,
  blockers: string[],
): SubmissionMode {
  const mode = readNonEmpty(value);
  if (!mode) {
    return DEFAULT_SUBMISSION_MODE;
  }

  if (
    mode === "sync" ||
    mode === "realtime" ||
    mode === "sendAndWait"
  ) {
    return mode;
  }

  blockers.push(
    "Set MEGAETH_SUBMISSION_MODE to sync, realtime, or sendAndWait before retrying the Worker.",
  );
  return DEFAULT_SUBMISSION_MODE;
}
