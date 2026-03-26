import type { Address } from "viem";

export type SubmissionMode = "sync" | "realtime" | "sendAndWait";

export type RewardGif = {
  altText: string;
  attributionLabel: string;
  attributionUrl: string;
  mediaUrl: string;
  pageUrl: string;
  title: string;
};

export type ChargeConfig = {
  amount: string;
  blockers: string[];
  description: string;
  displayAmount: string;
  endpoint: string;
  ready: boolean;
};

export type AppConfig = {
  apiOrigin: string;
  chainId: number;
  chainName: string;
  charge: ChargeConfig;
  recipient?: Address | undefined;
  rpcUrl: string;
  submissionMode: SubmissionMode;
  tokenAddress: Address;
  tokenDecimals: number;
  tokenSymbol: string;
};

export type PaidChargeResponse = {
  amount: string;
  description: string;
  recipient: Address;
  rewardGif: RewardGif;
  status: "paid";
  tokenAddress: Address;
};
