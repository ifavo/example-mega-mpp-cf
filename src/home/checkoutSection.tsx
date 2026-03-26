import type { ReactNode } from "react";

export function CheckoutSection(properties: {
  canUnlock: boolean;
  children?: ReactNode;
  helper: string | null;
  isUnlocking: boolean;
  onUnlock: () => void;
  payLabel: string;
}) {
  return (
    <section className="panel panel-action panel-progress">
      <div className="section-heading">
        <div>
          <h2>Pay a cent. Meet the Rabbit.</h2>
        </div>
      </div>

      {properties.children ? (
        <div className="progress-checklist">{properties.children}</div>
      ) : null}

      <div className="progress-actions">
        {properties.helper ? (
          <p className="support-copy progress-helper">{properties.helper}</p>
        ) : null}

        <div className="button-row">
          <button
            className="button button-primary"
            disabled={!properties.canUnlock}
            onClick={properties.onUnlock}
            type="button"
          >
            {properties.isUnlocking ? "Paying..." : properties.payLabel}
          </button>
        </div>
      </div>
    </section>
  );
}
