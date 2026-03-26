import { useMutation } from "@tanstack/react-query";
import { maxUint256, type Address } from "viem";

import { createAppClients } from "./clients.js";
import { PERMIT2_ADDRESS } from "../shared/constants.js";
import { ERC20_ABI } from "../shared/erc20Abi.js";
import type { AppConfig } from "./types.js";

export type ApprovalResult = {
  transactionHash: `0x${string}`;
};

export function useApprovePermit2() {
  return useMutation({
    mutationFn: async (parameters: {
      account: Address;
      config: AppConfig;
    }): Promise<ApprovalResult> => {
      const { publicClient, walletClient } = createAppClients(parameters);

      const transactionHash = await walletClient.writeContract({
        abi: ERC20_ABI,
        account: parameters.account,
        address: parameters.config.tokenAddress,
        args: [PERMIT2_ADDRESS, maxUint256],
        functionName: "approve",
      });

      const receipt = await publicClient.waitForTransactionReceipt({
        hash: transactionHash,
      });

      if (receipt.status !== "success") {
        throw new Error(
          "Enable Permit2 for USDm, then try the Rabbit unlock again.",
        );
      }

      return {
        transactionHash,
      };
    },
  });
}
