import type { Address } from "viem";

import type { PayerReadiness } from "../usePayerReadiness.js";
import type { AppConfig } from "../types.js";
import { formatAddress } from "./helpers.js";

export function StatusSection(properties: {
  account: Address | null;
  approvalPending: boolean;
  blockers: string[];
  canApprove: boolean;
  config: AppConfig;
  onApprove: () => void;
  onConnectWallet: () => void;
  paymentPending: boolean;
  readiness: PayerReadiness | null;
  readinessLoading: boolean;
}) {
  return (
    <>
      <ol className="checklist" aria-label="Payment readiness checklist">
        <ChecklistItem
          affordance={resolveWalletAffordance(properties)}
          detail={resolveWalletDetail(properties.account)}
          state={properties.account ? "done" : "todo"}
          title={resolveWalletTitle(properties.account)}
        />
        <ChecklistItem
          affordance={resolveBalanceAffordance(properties)}
          detail={resolveBalanceDetail(properties)}
          state={resolveBalanceState(properties)}
          title={resolveBalanceTitle(properties)}
        />
        <ChecklistItem
          affordance={resolveApprovalAffordance(properties)}
          detail={resolveApprovalDetail(properties)}
          state={resolveApprovalState(properties)}
          title={resolveApprovalTitle(properties)}
        />
      </ol>

      <WorkerSetupNotice blockers={properties.blockers} />
    </>
  );
}

function resolveWalletTitle(account: Address | null): string {
  if (!account) {
    return "Connect your wallet";
  }

  return `Your wallet: ${formatAddress(account)}`;
}

function resolveWalletDetail(account: Address | null): string {
  if (!account) {
    return "Connect once and we'll check the rest for you.";
  }

  return "Stay on this wallet for the approval and payment.";
}

function resolveBalanceState(properties: {
  account: Address | null;
  readiness: PayerReadiness | null;
  readinessLoading: boolean;
}): ChecklistState {
  if (!properties.account) {
    return "todo";
  }

  if (properties.readinessLoading) {
    return "pending";
  }

  return properties.readiness?.balanceReady ? "done" : "todo";
}

function resolveBalanceDetail(properties: {
  account: Address | null;
  config: AppConfig;
  readiness: PayerReadiness | null;
  readinessLoading: boolean;
}): string {
  if (!properties.account) {
    return `Connect first, then we'll check your ${properties.config.tokenSymbol}.`;
  }

  if (properties.readinessLoading) {
    return `We're checking your ${properties.config.tokenSymbol} on ${properties.config.chainName}.`;
  }

  if (properties.readiness?.balanceReady) {
    return `${properties.readiness.formattedBalance} ${properties.config.tokenSymbol} is ready to spend.`;
  }

  return `Add at least ${properties.config.charge.displayAmount} before you test the payment.`;
}

function resolveBalanceTitle(properties: {
  account: Address | null;
  config: AppConfig;
  readiness: PayerReadiness | null;
  readinessLoading: boolean;
}): string {
  if (!properties.account) {
    return `Get ${properties.config.charge.displayAmount}`;
  }

  if (properties.readinessLoading) {
    return `Checking your ${properties.config.tokenSymbol}`;
  }

  if (properties.readiness?.balanceReady) {
    return `You've got enough ${properties.config.tokenSymbol}`;
  }

  return `Get ${properties.config.charge.displayAmount}`;
}

function resolveApprovalState(properties: {
  account: Address | null;
  approvalPending: boolean;
  readiness: PayerReadiness | null;
  readinessLoading: boolean;
}): ChecklistState {
  if (!properties.account) {
    return "todo";
  }

  if (properties.approvalPending || properties.readinessLoading) {
    return "pending";
  }

  return properties.readiness?.allowanceReady ? "done" : "todo";
}

function resolveApprovalDetail(properties: {
  account: Address | null;
  approvalPending: boolean;
  config: AppConfig;
  readiness: PayerReadiness | null;
  readinessLoading: boolean;
}): string {
  if (!properties.account) {
    return `Connect first, then enable Permit2 for ${properties.config.tokenSymbol}.`;
  }

  if (properties.approvalPending) {
    return `Your Permit2 enable transaction for ${properties.config.tokenSymbol} is on the way.`;
  }

  if (properties.readinessLoading) {
    return `We're checking whether Permit2 is already enabled for ${properties.config.tokenSymbol}.`;
  }

  if (properties.readiness?.allowanceReady) {
    return `Permit2 can already spend your ${properties.config.tokenSymbol}.`;
  }

  return `Enable Permit2 once and we'll ask for unlimited ${properties.config.tokenSymbol} approval.`;
}

function resolveApprovalTitle(properties: {
  account: Address | null;
  approvalPending: boolean;
  config: AppConfig;
  readiness: PayerReadiness | null;
  readinessLoading: boolean;
}): string {
  if (!properties.account) {
    return `Enable Permit2 for ${properties.config.tokenSymbol}`;
  }

  if (properties.approvalPending || properties.readinessLoading) {
    return `Enable Permit2 for ${properties.config.tokenSymbol}`;
  }

  if (properties.readiness?.allowanceReady) {
    return "Permit2 enabled";
  }

  return `Enable Permit2 for ${properties.config.tokenSymbol}`;
}

function resolveWalletAffordance(properties: {
  account: Address | null;
  onConnectWallet: () => void;
  paymentPending: boolean;
}): ChecklistAffordance {
  if (properties.account) {
    return {
      kind: "status",
      label: "Connected",
      tone: "done",
    };
  }

  return {
    disabled: properties.paymentPending,
    kind: "button",
    label: "Connect",
    onClick: properties.onConnectWallet,
  };
}

function resolveBalanceAffordance(properties: {
  account: Address | null;
  readiness: PayerReadiness | null;
  readinessLoading: boolean;
}): ChecklistAffordance {
  if (!properties.account) {
    return {
      kind: "status",
      label: "Next",
      tone: "muted",
    };
  }

  if (properties.readinessLoading) {
    return {
      kind: "status",
      label: "Checking",
      spinning: true,
      tone: "pending",
    };
  }

  if (properties.readiness?.balanceReady) {
    return {
      kind: "status",
      label: "Ready",
      tone: "done",
    };
  }

  return {
    kind: "status",
    label: "Waiting",
    spinning: true,
    tone: "pending",
  };
}

function resolveApprovalAffordance(properties: {
  account: Address | null;
  approvalPending: boolean;
  canApprove: boolean;
  onApprove: () => void;
  paymentPending: boolean;
  readiness: PayerReadiness | null;
  readinessLoading: boolean;
}): ChecklistAffordance {
  if (!properties.account) {
    return {
      kind: "status",
      label: "Next",
      tone: "muted",
    };
  }

  if (properties.approvalPending) {
    return {
      kind: "status",
      label: "Enabling",
      spinning: true,
      tone: "pending",
    };
  }

  if (properties.readinessLoading) {
    return {
      kind: "status",
      label: "Checking",
      spinning: true,
      tone: "pending",
    };
  }

  if (properties.readiness?.allowanceReady) {
    return {
      kind: "status",
      label: "Enabled",
      tone: "done",
    };
  }

  return {
    disabled: !properties.canApprove || properties.paymentPending,
    kind: "button",
    label: "Enable",
    onClick: properties.onApprove,
  };
}

function ChecklistItem(properties: {
  affordance: ChecklistAffordance;
  detail: string;
  state: ChecklistState;
  title: string;
}) {
  return (
    <li className={`checklist-item is-${properties.state}`}>
      <span className="checklist-icon" aria-hidden="true">
        {properties.state === "done"
          ? "✓"
          : properties.state === "pending"
            ? "…"
            : "○"}
      </span>
      <div className="checklist-copy">
        <strong>{properties.title}</strong>
        <p>{properties.detail}</p>
      </div>
      <ChecklistAffordanceView affordance={properties.affordance} />
    </li>
  );
}

function ChecklistAffordanceView(properties: {
  affordance: ChecklistAffordance;
}) {
  if (properties.affordance.kind === "button") {
    return (
      <button
        className="checklist-affordance-button"
        disabled={properties.affordance.disabled}
        onClick={properties.affordance.onClick}
        type="button"
      >
        {properties.affordance.label}
      </button>
    );
  }

  return (
    <span
      className={`checklist-affordance-status is-${properties.affordance.tone}`}
    >
      {properties.affordance.spinning ? (
        <span className="checklist-spinner" aria-hidden="true" />
      ) : null}
      <span>{properties.affordance.label}</span>
    </span>
  );
}

function WorkerSetupNotice(properties: {
  blockers: string[];
}) {
  if (properties.blockers.length === 0) {
    return null;
  }

  return (
    <details className="setup-details">
      <summary>Finish setting up the demo</summary>
      <ul className="callout-list" aria-label="Configuration blockers">
        {properties.blockers.map((blocker) => (
          <li key={blocker}>{blocker}</li>
        ))}
      </ul>
    </details>
  );
}

type ChecklistState = "done" | "pending" | "todo";

type ChecklistAffordance =
  | {
      disabled?: boolean;
      kind: "button";
      label: string;
      onClick: () => void;
    }
  | {
      kind: "status";
      label: string;
      spinning?: boolean;
      tone: "done" | "muted" | "pending";
    };
