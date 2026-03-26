import { useEffect, useEffectEvent, useState } from "react";
import { type Address } from "viem";

import { useApprovePermit2 } from "../useApprovePermit2.js";
import { CheckoutSection } from "./checkoutSection.js";
import { FooterSection } from "./footerSection.js";
import { OverviewSection } from "./overviewSection.js";
import { ResultSection } from "./resultSection.js";
import { StatusSection } from "./statusSection.js";
import { useChargeRequest } from "../useChargeRequest.js";
import { usePayerReadiness } from "../usePayerReadiness.js";
import { usePublicConfig } from "../usePublicConfig.js";
import {
  connectWalletForAppChain,
  getConnectedWalletAccount,
  observeWalletAccount,
} from "../wallet.js";
import type { ChargeProgress } from "../types.js";

export function HomeView() {
  const [account, setAccount] = useState<Address | null>(null);
  const [receipt, setReceipt] = useState<string | null>(null);
  const [progress, setProgress] = useState<ChargeProgress>({ type: "idle" });

  const configQuery = usePublicConfig();
  const chargeMutation = useChargeRequest({
    onProgress: setProgress,
    onReceipt: setReceipt,
  });
  const config = configQuery.data ?? null;
  const payerReadinessQuery = usePayerReadiness({
    account,
    config,
  });
  const approveMutation = useApprovePermit2();
  const syncDetectedWalletAccount = useEffectEvent((nextAccount: Address | null) => {
    if (account === nextAccount) {
      return;
    }

    setAccount(nextAccount);
    setReceipt(null);
    setProgress({ type: "idle" });
    chargeMutation.reset();
  });

  useEffect(() => {
    const provider = window.ethereum;
    if (!provider) {
      return;
    }

    let ignore = false;

    void getConnectedWalletAccount(provider)
      .then((nextAccount) => {
        if (!ignore) {
          syncDetectedWalletAccount(nextAccount);
        }
      })
      .catch(() => undefined);

    const cleanup = observeWalletAccount(provider, (nextAccount) => {
      if (!ignore) {
        syncDetectedWalletAccount(nextAccount);
      }
    });

    return () => {
      ignore = true;
      cleanup?.();
    };
  }, [syncDetectedWalletAccount]);

  if (configQuery.isLoading) {
    return (
      <main className="page-shell">
        <section className="panel panel-hero">
          <p className="eyebrow">Getting things ready</p>
          <h1>Just a second while we load the mainnet demo.</h1>
          <p className="hero-copy">
            We're checking the Worker so we can tell you exactly what to fix
            next.
          </p>
        </section>
      </main>
    );
  }

  if (configQuery.isError) {
    return (
      <main className="page-shell">
        <section className="panel panel-hero">
          <p className="eyebrow">Something's off</p>
          <h1>Get the Worker responding, then try again.</h1>
          <p className="hero-copy">
            {configQuery.error instanceof Error
              ? configQuery.error.message
              : "Try again once /api/config responds successfully."}
          </p>
        </section>
      </main>
    );
  }

  if (!config) {
    return (
      <main className="page-shell">
        <section className="panel panel-hero">
          <p className="eyebrow">One more thing</p>
          <h1>Get the Worker config in place, then come back.</h1>
          <p className="hero-copy">
            Come back once the Worker serves <code>/api/config</code>{" "}
            successfully.
          </p>
        </section>
      </main>
    );
  }

  const payerReadiness = payerReadinessQuery.data ?? null;
  const canApprove =
    Boolean(account) &&
    config.charge.ready &&
    !approveMutation.isPending &&
    !chargeMutation.isPending &&
    !payerReadiness?.allowanceReady;
  const canUnlock =
    Boolean(account) &&
    config.charge.ready &&
    !approveMutation.isPending &&
    !chargeMutation.isPending &&
    Boolean(payerReadiness?.readyToUnlock);
  const paidResult = chargeMutation.data?.resource ?? null;
  const connectWallet = () => {
    void connectWalletForAppChain(config, window.ethereum)
      .then((nextAccount) => {
        setAccount(nextAccount);
      })
      .catch((error) => {
        setProgress({
          detail:
            error instanceof Error
              ? error.message
              : "Connect your wallet, then try again.",
          type: "error",
        });
      });
  };
  const enablePermit2 = () => {
    if (!account) {
      setProgress({
        detail:
          `Connect your wallet before you enable Permit2 for ${config.tokenSymbol}.`,
        type: "error",
      });
      return;
    }

    void approveMutation
      .mutateAsync({
        account,
        config,
      })
      .then(() => payerReadinessQuery.refetch())
      .catch((error) => {
        setProgress({
          detail:
            error instanceof Error
              ? error.message
              : `Enable Permit2 for ${config.tokenSymbol}, then try the Rabbit unlock again.`,
          type: "error",
        });
      });
  };

  return (
    <main className="page-shell">
      <OverviewSection result={paidResult} />

      <CheckoutSection
        canUnlock={canUnlock}
        helper={resolveActionHelper({
          account,
          approvalPending: approveMutation.isPending,
          configReady: config.charge.ready,
          displayAmount: config.charge.displayAmount,
          readiness: payerReadiness,
          readinessError:
            payerReadinessQuery.error instanceof Error
              ? payerReadinessQuery.error.message
              : null,
          readinessLoading: payerReadinessQuery.isLoading,
          tokenSymbol: config.tokenSymbol,
        })}
        isUnlocking={chargeMutation.isPending}
        onUnlock={() => {
          if (!account) {
            setProgress({
              detail: "Connect your wallet before you try the payment.",
              type: "error",
            });
            return;
          }

          void chargeMutation.mutateAsync({
            account,
            config,
            endpoint: config.charge.endpoint,
          });
        }}
        payLabel={`Pay ${config.charge.displayAmount}`}
      >
        <StatusSection
          account={account}
          approvalPending={approveMutation.isPending}
          blockers={config.charge.blockers}
          canApprove={canApprove}
          config={config}
          onApprove={enablePermit2}
          onConnectWallet={connectWallet}
          paymentPending={chargeMutation.isPending}
          readiness={payerReadiness}
          readinessLoading={payerReadinessQuery.isLoading}
        />
      </CheckoutSection>

      <ResultSection
        progress={progress}
        receipt={receipt}
        result={paidResult}
      />

      <FooterSection />
    </main>
  );
}

function resolveActionHelper(parameters: {
  account: Address | null;
  approvalPending: boolean;
  configReady: boolean;
  displayAmount: string;
  readiness: ReturnType<typeof usePayerReadiness>["data"] | null;
  readinessError: string | null;
  readinessLoading: boolean;
  tokenSymbol: string;
}): string | null {
  if (!parameters.configReady) {
    return "Finish setting up the demo, then come back for the Rabbit.";
  }

  if (!parameters.account) {
    return null;
  }

  if (parameters.approvalPending) {
    return `You're enabling Permit2 for ${parameters.tokenSymbol} now. Once it lands, you can test the payment.`;
  }

  if (parameters.readinessLoading) {
    return "We're checking your wallet balance and Permit2 approval.";
  }

  if (parameters.readinessError) {
    return parameters.readinessError;
  }

  if (!parameters.readiness) {
    return "Connect your wallet to continue.";
  }

  if (!parameters.readiness.balanceReady) {
    return null;
  }

  if (!parameters.readiness.allowanceReady) {
    return `Enable Permit2 for ${parameters.tokenSymbol} once. We'll request unlimited approval so future Rabbit tests stay simple.`;
  }

  return null;
}
