import { Mppx, megaeth } from "@moldy/mega-mpp-sdk/server";
import { createPublicClient, createWalletClient, http } from "viem";

import { REWARD_GIF } from "../shared/constants.js";
import type { PaidChargeResponse } from "../shared/types.js";
import {
  createAppEnvironment,
  toPublicConfig,
  type AppBindings,
  type AppEnvironment,
} from "./config.js";
import { createDurableObjectStore } from "./store.js";

export async function handleApiRequest(
  request: Request,
  env: AppBindings,
): Promise<Response | null> {
  const url = new URL(request.url);
  const environment = createAppEnvironment(env, request);

  switch (url.pathname) {
    case "/api/config":
      return Response.json(toPublicConfig(environment));
    case "/api/charge":
      return handleChargeRequest({
        environment,
        request,
        storeNamespace: env.CHARGE_STORE,
      });
    default:
      return null;
  }
}

async function handleChargeRequest(parameters: {
  environment: AppEnvironment;
  request: Request;
  storeNamespace: DurableObjectNamespace;
}): Promise<Response> {
  const { environment, request, storeNamespace } = parameters;

  if (
    !environment.charge.ready ||
    !environment.secretKey ||
    !environment.recipient ||
    !environment.settlementAccount
  ) {
    return Response.json(
      {
        detail: environment.charge.blockers.join(" "),
        status: 503,
        title: "Example Not Configured",
      },
      { status: 503 },
    );
  }

  const publicClient = createPublicClient({
    chain: {
      id: environment.chainId,
      name: environment.chainName,
      nativeCurrency: {
        decimals: 18,
        name: "Ether",
        symbol: "ETH",
      },
      rpcUrls: {
        default: {
          http: [environment.rpcUrl],
        },
      },
    },
    transport: http(environment.rpcUrl),
  });

  const walletClient = createWalletClient({
    account: environment.settlementAccount,
    chain: publicClient.chain,
    transport: http(environment.rpcUrl),
  });

  const mppx = Mppx.create({
    account: environment.settlementAccount,
    chainId: environment.chainId,
    currency: environment.tokenAddress,
    publicClient,
    recipient: environment.recipient,
    realm: new URL(environment.apiOrigin).host,
    rpcUrls: {
      [environment.chainId]: environment.rpcUrl,
    },
    secretKey: environment.secretKey,
    submissionMode: environment.submissionMode,
    walletClient,
    methods: [
      megaeth.charge({
        store: createDurableObjectStore(storeNamespace),
      }),
    ],
  });

  const result = await mppx.megaeth.charge({
    amount: environment.charge.amount,
    description: environment.charge.description,
    externalId: "rabbit-charge",
  })(request);

  if (result.status === 402) {
    return result.challenge;
  }

  const body: PaidChargeResponse = {
    amount: environment.charge.amount,
    description: environment.charge.description,
    recipient: environment.recipient,
    rewardGif: REWARD_GIF,
    status: "paid",
    tokenAddress: environment.tokenAddress,
  };

  return result.withReceipt(Response.json(body));
}
