import { megaethMainnet } from "@moldy/mega-mpp-sdk/chains";
import { parseUnits } from "viem";

import type { RewardGif, SubmissionMode } from "./types.js";

export const APP_TITLE = "Pay a cent. Meet the Rabbit.";
export const APP_SUBTITLE =
  "Test your MPP on real MegaETH mainnet. Get ready, pay a cent, and meet your Rabbit.";

export const DEFAULT_RPC_URL = megaethMainnet.rpcUrls.default.http[0]!;
export const DEFAULT_SUBMISSION_MODE: SubmissionMode = "realtime";
export const PERMIT2_ADDRESS =
  "0x000000000022D473030F116dDEE9F6B43aC78BA3" as const;

export const MAINNET_USDM = {
  address: "0xFAfDdbb3FC7688494971a79cc65DCa3EF82079E7",
  decimals: 18,
  symbol: "USDm",
} as const;

export const CHARGE_AMOUNT = parseUnits("0.01", MAINNET_USDM.decimals).toString();
export const CHARGE_DESCRIPTION =
  "Pay a cent on mainnet and reveal your Rabbit.";
export const CHARGE_DISPLAY_AMOUNT = "0.01 USDm";
export const CHARGE_ENDPOINT = "/api/charge";
export const MEGA_MPP_SDK_GITHUB_URL =
  "https://github.com/ifavo/mega-mpp-sdk";
export const MEGA_MPP_SDK_NPM_URL =
  "https://www.npmjs.com/package/@moldy/mega-mpp-sdk";

export const REWARD_GIF: RewardGif = {
  altText: "A Rabbit GIF on GIPHY.",
  attributionLabel: "GIF on GIPHY",
  attributionUrl:
    "https://media.giphy.com/media/v1.Y2lkPWVjZjA1ZTQ3N3Z5cTNkazRwMGMwb2Y1OXh5bmh2cnZrdXBjdG0wdTF3amJ0cDNlcCZlcD12MV9naWZzX3JlbGF0ZWQmY3Q9Zw/Hv6FYaBLD4MXddOJBN/giphy.gif",
  mediaUrl:
    "https://media.giphy.com/media/v1.Y2lkPWVjZjA1ZTQ3N3Z5cTNkazRwMGMwb2Y1OXh5bmh2cnZrdXBjdG0wdTF3amJ0cDNlcCZlcD12MV9naWZzX3JlbGF0ZWQmY3Q9Zw/Hv6FYaBLD4MXddOJBN/giphy.gif",
  pageUrl:
    "https://media.giphy.com/media/v1.Y2lkPWVjZjA1ZTQ3N3Z5cTNkazRwMGMwb2Y1OXh5bmh2cnZrdXBjdG0wdTF3amJ0cDNlcCZlcD12MV9naWZzX3JlbGF0ZWQmY3Q9Zw/Hv6FYaBLD4MXddOJBN/giphy.gif",
  title: "Your Rabbit",
};
