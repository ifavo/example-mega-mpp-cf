import { useMutation } from "@tanstack/react-query";
import { type Address } from "viem";

import { createAppClients } from "./clients.js";
import type {
  ChargeProgress,
  ChargeResult,
  AppConfig,
  PaidChargeResponse,
} from "./types.js";

export function useChargeRequest(parameters: {
  onProgress: (progress: ChargeProgress) => void;
  onReceipt: (receipt: string | null) => void;
}) {
  return useMutation({
    mutationFn: (resourceRequest: {
      account: Address;
      config: AppConfig;
      endpoint: string;
    }) =>
      executeChargeRequest({
        ...resourceRequest,
        onProgress: parameters.onProgress,
        onReceipt: parameters.onReceipt,
      }),
    onError(error) {
      parameters.onProgress(toChargeErrorProgress(error));
    },
    onMutate() {
      parameters.onProgress({ type: "idle" });
      parameters.onReceipt(null);
    },
  });
}

export async function executeChargeRequest(parameters: {
  account: Address;
  config: AppConfig;
  endpoint: string;
  onProgress: (progress: ChargeProgress) => void;
  onReceipt: (receipt: string | null) => void;
}): Promise<ChargeResult> {
  const { Mppx, megaeth } = await import("@moldy/mega-mpp-sdk/client");
  const { publicClient, walletClient } = createAppClients({
    account: parameters.account,
    config: parameters.config,
  });

  const mppx = Mppx.create({
    methods: [
      megaeth.charge({
        account: parameters.account,
        onProgress(progress) {
          parameters.onProgress(toProgressState(progress, parameters.config));
        },
        publicClient,
        rpcUrls: {
          [parameters.config.chainId]: parameters.config.rpcUrl,
        },
        submissionMode: parameters.config.submissionMode,
        walletClient,
      }),
    ],
    polyfill: false,
  });

  const response = await mppx.fetch(
    `${parameters.config.apiOrigin}${parameters.endpoint}`,
  );

  return parseChargeResponse(response, parameters.onReceipt);
}

export async function parseChargeResponse(
  response: Response,
  onReceipt: (receipt: string | null) => void,
): Promise<ChargeResult> {
  const receipt = response.headers.get("payment-receipt");
  const contentType = response.headers.get("content-type") ?? "";
  const body = contentType.includes("application/json")
    ? ((await response.json()) as unknown)
    : null;

  if (!response.ok) {
    onReceipt(null);
    throw new Error(getChargeResponseErrorMessage(response.status, body));
  }

  if (!isPaidChargeResponse(body)) {
    onReceipt(null);
    throw new Error(
      "Finish the payment successfully before you try again, because the Worker did not return your paid Rabbit payload.",
    );
  }

  onReceipt(receipt);

  return {
    receipt,
    resource: body,
  };
}

export function isPaidChargeResponse(
  value: unknown,
): value is PaidChargeResponse {
  if (typeof value !== "object" || value === null) {
    return false;
  }

  const rewardGif = Reflect.get(value, "rewardGif");
  return (
    Reflect.get(value, "status") === "paid" &&
    typeof Reflect.get(value, "amount") === "string" &&
    typeof Reflect.get(value, "description") === "string" &&
    typeof Reflect.get(value, "recipient") === "string" &&
    typeof Reflect.get(value, "tokenAddress") === "string" &&
    typeof rewardGif === "object" &&
    rewardGif !== null &&
    typeof Reflect.get(rewardGif, "pageUrl") === "string" &&
    typeof Reflect.get(rewardGif, "mediaUrl") === "string" &&
    typeof Reflect.get(rewardGif, "title") === "string" &&
    typeof Reflect.get(rewardGif, "altText") === "string" &&
    typeof Reflect.get(rewardGif, "attributionLabel") === "string" &&
    typeof Reflect.get(rewardGif, "attributionUrl") === "string"
  );
}

export function toChargeErrorProgress(error: unknown): ChargeProgress {
  return {
    detail:
      error instanceof Error
        ? error.message
        : "Fix the payment issue, then try again.",
    type: "error",
  };
}

function toProgressState(
  progress:
    | {
        amount: string;
        type: "challenge";
      }
    | {
        transactionHash?: `0x${string}` | undefined;
        type: "paid";
      }
    | {
        type: "confirming" | "paying" | "signed" | "signing";
      },
  config: AppConfig,
): ChargeProgress {
  if (progress.type === "challenge") {
    return {
      detail: `Your payment challenge is ready for ${config.charge.displayAmount}.`,
      type: "challenge",
    };
  }

  if (progress.type === "confirming") {
    return {
      detail:
        config.submissionMode === "realtime"
          ? "We're waiting for the Worker to verify your signed Permit2 credential and submit your MegaETH transaction through realtime submission."
          : "We're waiting for the Worker to verify your signed Permit2 credential and submit your MegaETH transaction.",
      type: "confirming",
    };
  }

  if (progress.type === "paid") {
    return {
      detail: progress.transactionHash
        ? config.submissionMode === "realtime"
          ? `Your MegaETH transaction ${progress.transactionHash} was confirmed through realtime submission.`
          : `Your MegaETH transaction ${progress.transactionHash} confirmed successfully.`
        : "Your signed Permit2 credential was accepted and your paid content is ready.",
      type: "paid",
    };
  }

  if (progress.type === "paying") {
    return {
      detail:
        "We're sending your signed Permit2 credential back to the Worker now.",
      type: "paying",
    };
  }

  if (progress.type === "signed") {
    return {
      detail: "You've signed the Permit2 credential. Sending it next.",
      type: "signed",
    };
  }

  return { type: progress.type };
}

function getChargeResponseErrorMessage(status: number, body: unknown): string {
  const detail = getProblemDetail(body);
  if (status === 402) {
    return detail
      ? `${detail} Request a fresh challenge or try again after you confirm the wallet finished the payment step.`
      : "You still need to pay after the retry. Request a fresh challenge or try again after you confirm the wallet finished the payment step.";
  }

  if (detail) {
    return detail;
  }

  return `Get the Worker response into a good state, then try again. The request failed with status ${status}.`;
}

function getProblemDetail(body: unknown): string | null {
  if (typeof body !== "object" || body === null) {
    return null;
  }

  const detail = Reflect.get(body, "detail");
  return typeof detail === "string" && detail.trim() ? detail : null;
}
