import { fireEvent, render, screen } from "@testing-library/react";

import { StatusSection } from "./statusSection.js";
import type { AppConfig } from "../types.js";
import type { PayerReadiness } from "../usePayerReadiness.js";

function createConfig(overrides: Partial<AppConfig> = {}): AppConfig {
  return {
    apiOrigin: "https://example.test",
    chainId: 4326,
    chainName: "MegaETH",
    charge: {
      amount: "10000000000000000",
      blockers: [
        "Set MPP_SECRET_KEY before retrying. Charge issuance requires a stable secret key.",
      ],
      description: "Unlock the paid Rabbit GIF",
      displayAmount: "0.01 USDm",
      endpoint: "/api/charge",
      ready: false,
    },
    recipient: "0x1111111111111111111111111111111111111111",
    rpcUrl: "https://mainnet.megaeth.com/rpc",
    submissionMode: "realtime",
    tokenAddress: "0xFAfDdbb3FC7688494971a79cc65DCa3EF82079E7",
    tokenDecimals: 18,
    tokenSymbol: "USDm",
    ...overrides,
  };
}

describe("StatusSection", () => {
  it("renders the checklist and setup notice when the Worker is not ready", () => {
    const onConnectWallet = vi.fn();

    render(
      <StatusSection
        account={null}
        approvalPending={false}
        blockers={createConfig().charge.blockers}
        canApprove={false}
        config={createConfig()}
        onApprove={() => undefined}
        onConnectWallet={onConnectWallet}
        paymentPending={false}
        readiness={null}
        readinessLoading={false}
      />,
    );

    expect(
      screen.getByRole("list", { name: /payment readiness checklist/i }),
    ).toBeInTheDocument();
    expect(screen.getByText("Connect your wallet")).toBeInTheDocument();
    fireEvent.click(screen.getByRole("button", { name: "Connect" }));
    expect(onConnectWallet).toHaveBeenCalledTimes(1);
    expect(screen.getAllByText("Next")).toHaveLength(2);
    expect(
      screen.getByText(/Set MPP_SECRET_KEY before retrying/i),
    ).toBeInTheDocument();
  });

  it("renders a green checklist when the wallet is ready", () => {
    const readiness: PayerReadiness = {
      allowance: "10000000000000000",
      allowanceReady: true,
      balance: "30000000000000000",
      balanceReady: true,
      blockers: [],
      formattedAllowance: "0.01",
      formattedBalance: "0.03",
      readyToUnlock: true,
    };
    const onApprove = vi.fn();

    render(
      <StatusSection
        account={"0x1111111111111111111111111111111111111111"}
        approvalPending={false}
        blockers={[]}
        canApprove={false}
        config={createConfig({
          charge: {
            ...createConfig().charge,
            blockers: [],
            ready: true,
          },
        })}
        onApprove={onApprove}
        onConnectWallet={() => undefined}
        paymentPending={false}
        readiness={readiness}
        readinessLoading={false}
      />,
    );

    expect(screen.getByText("Connected")).toBeInTheDocument();
    expect(screen.getByText("Ready")).toBeInTheDocument();
    expect(screen.getByText("Enabled")).toBeInTheDocument();
    expect(screen.getByText(/0\.03 USDm is ready to spend/i)).toBeInTheDocument();
    expect(screen.getByText("Permit2 enabled")).toBeInTheDocument();
    expect(
      screen.getByText(/Permit2 can already spend your USDm/i),
    ).toBeInTheDocument();
    expect(onApprove).not.toHaveBeenCalled();
  });

  it("shows waiting balance and enable action when a wallet is connected but not ready", () => {
    const onApprove = vi.fn();

    render(
      <StatusSection
        account={"0x1111111111111111111111111111111111111111"}
        approvalPending={false}
        blockers={[]}
        canApprove
        config={createConfig({
          charge: {
            ...createConfig().charge,
            blockers: [],
            ready: true,
          },
        })}
        onApprove={onApprove}
        onConnectWallet={() => undefined}
        paymentPending={false}
        readiness={{
          allowance: "0",
          allowanceReady: false,
          balance: "0",
          balanceReady: false,
          blockers: [],
          formattedAllowance: "0",
          formattedBalance: "0",
          readyToUnlock: false,
        }}
        readinessLoading={false}
      />,
    );

    expect(screen.getByText("Waiting")).toBeInTheDocument();
    fireEvent.click(screen.getByRole("button", { name: "Enable" }));
    expect(onApprove).toHaveBeenCalledTimes(1);
  });
});
