import { REWARD_GIF } from "../../shared/constants.js";
import type { PaidChargeResponse } from "../types.js";

export function OverviewSection(properties: {
  result: PaidChargeResponse | null;
}) {
  const rewardGif = properties.result?.rewardGif ?? REWARD_GIF;
  const unlocked = Boolean(properties.result);

  return (
    <section className="hero-shell">
      <article
        className={`hero-stage ${unlocked ? "is-unlocked" : "is-locked"}`}
      >
        <span className="hero-stage-badge">
          {unlocked ? "You unlocked it" : "Your surprise"}
        </span>
        <img
          alt={rewardGif.altText}
          className="hero-stage-media"
          src={rewardGif.mediaUrl}
        />
      </article>
    </section>
  );
}
