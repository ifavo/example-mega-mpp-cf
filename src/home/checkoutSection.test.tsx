import { fireEvent, render, screen } from "@testing-library/react";

import { CheckoutSection } from "./checkoutSection.js";

describe("CheckoutSection", () => {
  it("shows only the pay action and helper copy", () => {
    render(
      <CheckoutSection
        canUnlock={false}
        children={<p>Checklist goes here</p>}
        helper={null}
        isUnlocking={false}
        onUnlock={() => undefined}
        payLabel="Pay 0.01 USDm"
      />,
    );

    expect(screen.getByRole("button", { name: /Pay 0\.01 USDm/i })).toBeDisabled();
    expect(screen.getByText("Checklist goes here")).toBeInTheDocument();
    expect(screen.queryByText("Connect your wallet")).not.toBeInTheDocument();
  });

  it("keeps Permit2 disabled once enabled and still lets you pay", () => {
    const onUnlock = vi.fn();

    render(
      <CheckoutSection
        canUnlock
        helper={null}
        isUnlocking={false}
        onUnlock={onUnlock}
        payLabel="Pay 0.01 USDm"
      />,
    );

    const button = screen.getByRole("button", { name: /Pay 0\.01 USDm/i });

    expect(button).toBeEnabled();
    fireEvent.click(button);
    expect(onUnlock).toHaveBeenCalledTimes(1);
    expect(
      screen.queryByText(/You're all set\. Pay the cent and meet the Rabbit/i),
    ).not.toBeInTheDocument();
  });
});
