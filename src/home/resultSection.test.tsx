import { render, screen } from "@testing-library/react";

import { ResultSection } from "./resultSection.js";
import { REWARD_GIF } from "../../shared/constants.js";
import type { PaidChargeResponse } from "../types.js";

const paidResponse: PaidChargeResponse = {
  amount: "10000000000000000",
  description: "Unlock the paid Rabbit GIF",
  recipient: "0x1111111111111111111111111111111111111111",
  rewardGif: REWARD_GIF,
  status: "paid",
  tokenAddress: "0xFAfDdbb3FC7688494971a79cc65DCa3EF82079E7",
};

describe("ResultSection", () => {
  it("renders nothing before the payment starts", () => {
    const { container } = render(
      <ResultSection progress={{ type: "idle" }} receipt={null} result={null} />,
    );

    expect(container).toBeEmptyDOMElement();
  });

  it("shows the receipt details after payment", () => {
    render(
      <ResultSection
        progress={{
          detail: "Your signed Permit2 credential was accepted and your paid content is ready.",
          type: "paid",
        }}
        receipt="receipt-header-value"
        result={paidResponse}
      />,
    );

    expect(screen.getByText("You unlocked the Rabbit")).toBeInTheDocument();
    expect(
      screen.getByText(/Your signed Permit2 credential was accepted/i),
    ).toBeInTheDocument();
    expect(screen.getByText(/Your payment cleared/i)).toBeInTheDocument();
    expect(screen.getByText("Show your payment receipt")).toBeInTheDocument();
    expect(screen.getByText("receipt-header-value")).toBeInTheDocument();
  });

  it("shows an error status without pretending the Rabbit is unlocked", () => {
    render(
      <ResultSection
        progress={{ type: "error", detail: "Payment retry needed" }}
        receipt={null}
        result={{ status: "paid" } as unknown as PaidChargeResponse}
      />,
    );

    expect(screen.getByText("We're still working")).toBeInTheDocument();
    expect(screen.getByText("Payment retry needed")).toBeInTheDocument();
    expect(screen.queryByText("You unlocked the Rabbit")).not.toBeInTheDocument();
  });
});
