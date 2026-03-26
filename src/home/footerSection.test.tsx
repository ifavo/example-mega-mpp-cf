import { render, screen } from "@testing-library/react";

import {
  MEGA_MPP_SDK_GITHUB_URL,
  MEGA_MPP_SDK_NPM_URL,
} from "../../shared/constants.js";
import { FooterSection } from "./footerSection.js";

describe("FooterSection", () => {
  it("renders the npm and GitHub logo links", () => {
    render(<FooterSection />);

    expect(
      screen.getByRole("link", { name: /view @moldy\/mega-mpp-sdk on npm/i }),
    ).toHaveAttribute("href", MEGA_MPP_SDK_NPM_URL);
    expect(
      screen.getByRole("link", {
        name: /view @moldy\/mega-mpp-sdk source on github/i,
      }),
    ).toHaveAttribute("href", MEGA_MPP_SDK_GITHUB_URL);
    expect(screen.queryByText(/Built with/i)).not.toBeInTheDocument();
  });
});
