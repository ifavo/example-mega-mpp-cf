import {
  createExecutionContext,
  runInDurableObject,
  waitOnExecutionContext,
} from "cloudflare:test";
import { env } from "cloudflare:workers";
import { describe, expect, it } from "vitest";
import { privateKeyToAccount } from "viem/accounts";

import type { AppConfig } from "../shared/types.js";
import worker, { type AppBindings } from "./index.js";
import { createDurableObjectStore } from "./store.js";

const TEST_PRIVATE_KEY =
  "0x59c6995e998f97a5a0044976f7d7d4f6a2b3b10f9fa9d3e0f5c5df5f4a5b7c44";
const TEST_ACCOUNT = privateKeyToAccount(TEST_PRIVATE_KEY);
const TEST_ENV = env as AppBindings;

type WorkerFetch = NonNullable<typeof worker.fetch>;
type WorkerRequest = Parameters<WorkerFetch>[0];
type WorkerExecutionContext = Parameters<WorkerFetch>[2];

function createWorkerEnv(overrides: Partial<AppBindings> = {}): AppBindings {
  return {
    ...(env as AppBindings),
    ...overrides,
  };
}

async function dispatch(
  url: string,
  overrides: Partial<AppBindings> = {},
): Promise<Response> {
  const fetchHandler = worker.fetch;
  if (!fetchHandler) {
    throw new Error(
      "Export a fetch handler before running the Worker integration tests.",
    );
  }

  const ctx = createExecutionContext();
  const response = await fetchHandler(
    new Request(url) as WorkerRequest,
    createWorkerEnv(overrides),
    ctx as WorkerExecutionContext,
  );
  await waitOnExecutionContext(ctx);
  return response;
}

describe("example Worker", () => {
  it("returns mainnet config payloads with instructive blockers", async () => {
    const response = await dispatch("https://example.test/api/config", {
      MEGAETH_RECIPIENT_ADDRESS: undefined,
      MEGAETH_SETTLEMENT_PRIVATE_KEY: undefined,
      MPP_SECRET_KEY: undefined,
    });

    expect(response.status).toBe(200);

    const body = (await response.json()) as AppConfig;
    expect(body.chainId).toBe(4326);
    expect(body.chainName).toBe("MegaETH");
    expect(body.tokenSymbol).toBe("USDm");
    expect(body.charge.ready).toBe(false);
    expect(body.charge.blockers[0]).toMatch(/MPP_SECRET_KEY/i);
  });

  it("returns a payment challenge when the Worker is configured", async () => {
    const response = await dispatch("https://example.test/api/charge", {
      MEGAETH_RECIPIENT_ADDRESS: TEST_ACCOUNT.address,
      MEGAETH_SETTLEMENT_PRIVATE_KEY: TEST_PRIVATE_KEY,
      MPP_SECRET_KEY: "test-secret",
    });

    expect(response.status).toBe(402);
    const body = (await response.json()) as {
      challengeId: string;
      detail: string;
      status: number;
      title: string;
    };
    expect(body.status).toBe(402);
    expect(body.title).toBe("Payment Required");
    expect(body.detail).toMatch(/reveal your Rabbit/i);
    expect(body.challengeId).toBeTruthy();
  });

  it("returns an instructive 503 when the recipient does not match the settlement wallet", async () => {
    const response = await dispatch("https://example.test/api/charge", {
      MEGAETH_RECIPIENT_ADDRESS: "0x1111111111111111111111111111111111111111",
      MEGAETH_SETTLEMENT_PRIVATE_KEY: TEST_PRIVATE_KEY,
      MPP_SECRET_KEY: "test-secret",
    });

    expect(response.status).toBe(503);

    const body = (await response.json()) as { detail: string };
    expect(body.detail).toMatch(/settlement wallet address/i);
  });

  it("persists replay markers through the Durable Object store", async () => {
    const challengeKey = "megaeth:charge:challenge:demo-1";
    const hashKey = "megaeth:charge:hash:0xabc";
    const firstStore = createDurableObjectStore(TEST_ENV.CHARGE_STORE);
    const secondStore = createDurableObjectStore(TEST_ENV.CHARGE_STORE);

    await firstStore.put(challengeKey, true);
    await secondStore.put(hashKey, true);

    await expect(firstStore.get(challengeKey)).resolves.toBe(true);
    await expect(secondStore.get(hashKey)).resolves.toBe(true);

    const storeId = TEST_ENV.CHARGE_STORE.idFromName("mega-mpp-charge-store");
    const stub = TEST_ENV.CHARGE_STORE.get(storeId);

    await runInDurableObject(
      stub,
      async (_instance: DurableObject, state: DurableObjectState) => {
        await expect(state.storage.get<string>(challengeKey)).resolves.toBe(
          "true",
        );
        await expect(state.storage.get<string>(hashKey)).resolves.toBe("true");
      },
    );
  });

  it("serializes verification locks through the Durable Object store", async () => {
    const firstStore = createDurableObjectStore(TEST_ENV.CHARGE_STORE);
    const secondStore = createDurableObjectStore(TEST_ENV.CHARGE_STORE);
    const key = "megaeth:charge:challenge:lock-demo";

    const releaseFirst = await firstStore.acquireLock(key);
    let secondAcquired = false;
    const secondLock = secondStore.acquireLock(key).then((release) => {
      secondAcquired = true;
      return release;
    });

    await waitForTurn();
    expect(secondAcquired).toBe(false);

    await releaseFirst();
    const releaseSecond = await secondLock;
    expect(secondAcquired).toBe(true);

    await releaseSecond();
  });
});

function waitForTurn(): Promise<void> {
  return new Promise((resolve) => {
    setTimeout(resolve, 0);
  });
}
