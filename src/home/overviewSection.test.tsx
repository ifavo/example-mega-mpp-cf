import { render, screen } from "@testing-library/react";

import { REWARD_GIF } from "../../shared/constants.js";
import type { PaidChargeResponse } from "../types.js";
import { OverviewSection } from "./overviewSection.js";

const paidResponse: PaidChargeResponse = {
  amount: "10000000000000000",
  description: "Run a tiny mainnet MPP test and reveal the Rabbit.",
  recipient: "0x1111111111111111111111111111111111111111",
  rewardGif: REWARD_GIF,
  status: "paid",
  tokenAddress: "0xFAfDdbb3FC7688494971a79cc65DCa3EF82079E7",
};

describe("OverviewSection", () => {
  it("renders the locked hero before payment", () => {
    render(<OverviewSection result={null} />);

    expect(screen.getByText("Your surprise")).toBeInTheDocument();
    expect(screen.queryByText("Pay a cent to reveal.")).not.toBeInTheDocument();
    expect(screen.queryByText("0.01 USDm")).not.toBeInTheDocument();
  });

  it("switches to the unlocked hero after payment", () => {
    render(<OverviewSection result={paidResponse} />);

    expect(screen.getByText("You unlocked it")).toBeInTheDocument();
    expect(screen.queryByText("You unlocked the Rabbit.")).not.toBeInTheDocument();
    expect(screen.queryByText(REWARD_GIF.attributionLabel)).not.toBeInTheDocument();
  });
});
