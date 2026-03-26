import { isPaidChargeResponse } from "../useChargeRequest.js";
import type { ChargeProgress, PaidChargeResponse } from "../types.js";

export function ResultSection(properties: {
  progress: ChargeProgress;
  receipt: string | null;
  result: PaidChargeResponse | null;
}) {
  const paidResult = isPaidChargeResponse(properties.result)
    ? properties.result
    : null;
  const hasVisibleState =
    paidResult !== null ||
    properties.receipt !== null ||
    properties.progress.type !== "idle";

  if (!hasVisibleState) {
    return null;
  }

  return (
    <section className="panel panel-result">
      <div className="section-heading">
        <div>
          <p className="eyebrow">
            {paidResult ? "You did it" : "Give it a second"}
          </p>
          <h2>{paidResult ? "You unlocked the Rabbit" : "We're still working"}</h2>
        </div>
      </div>

      {properties.progress.type !== "idle" ? (
        <p className={`status-pill is-${properties.progress.type}`}>
          {properties.progress.detail ?? "We're still working on your payment."}
        </p>
      ) : null}

      {paidResult ? (
        <p className="support-copy">
          Your payment cleared. Here's your surprise.
        </p>
      ) : null}

      <ReceiptDetails receipt={properties.receipt} />
    </section>
  );
}

function ReceiptDetails(properties: {
  receipt: string | null;
}) {
  if (!properties.receipt) {
    return null;
  }

  return (
    <details className="receipt-details">
      <summary>Show your payment receipt</summary>
      <code>{properties.receipt}</code>
    </details>
  );
}
