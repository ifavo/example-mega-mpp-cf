export type {
  AppConfig,
  PaidChargeResponse,
  RewardGif,
  SubmissionMode,
} from "../shared/types.js";

export type ChargeProgress =
  | {
      type: "idle";
    }
  | {
      detail?: string;
      type:
        | "challenge"
        | "confirming"
        | "error"
        | "paid"
        | "paying"
        | "signed"
        | "signing";
    };

export type ChargeResult = {
  receipt: string | null;
  resource: import("../shared/types.js").PaidChargeResponse;
};
