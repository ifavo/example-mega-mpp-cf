import {
  MEGA_MPP_SDK_GITHUB_URL,
  MEGA_MPP_SDK_NPM_URL,
} from "../../shared/constants.js";

function NpmLogo() {
  return (
    <svg
      aria-hidden="true"
      className="page-footer-logo page-footer-logo-npm"
      viewBox="0 0 80 28"
    >
      <rect width="80" height="28" rx="8" fill="#CB3837" />
      <text
        fill="#FFFFFF"
        fontFamily="Avenir Next, Segoe UI, Helvetica Neue, sans-serif"
        fontSize="17"
        fontWeight="800"
        x="12"
        y="19"
      >
        npm
      </text>
    </svg>
  );
}

function GitHubLogo() {
  return (
    <svg
      aria-hidden="true"
      className="page-footer-logo page-footer-logo-github"
      fill="currentColor"
      viewBox="0 0 16 16"
    >
      <path d="M8 0C3.58 0 0 3.58 0 8a8 8 0 0 0 5.47 7.59c.4.07.55-.17.55-.38 0-.19-.01-.82-.01-1.49-2.01.37-2.53-.49-2.69-.94-.09-.23-.48-.94-.82-1.13-.28-.15-.68-.52-.01-.53.63-.01 1.08.58 1.23.82.72 1.21 1.87.87 2.33.66.07-.52.28-.87.5-1.07-1.78-.2-3.64-.89-3.64-3.95 0-.87.31-1.59.82-2.15-.08-.2-.36-1.02.08-2.12 0 0 .67-.21 2.2.82a7.52 7.52 0 0 1 4 0c1.53-1.04 2.2-.82 2.2-.82.44 1.1.16 1.92.08 2.12.51.56.82 1.27.82 2.15 0 3.07-1.87 3.75-3.65 3.95.29.25.54.73.54 1.48 0 1.07-.01 1.93-.01 2.2 0 .21.15.46.55.38A8 8 0 0 0 16 8c0-4.42-3.58-8-8-8Z" />
    </svg>
  );
}

export function FooterSection() {
  return (
    <footer className="page-footer" aria-label="Project links">
      <div className="page-footer-links">
        <a
          aria-label="View @moldy/mega-mpp-sdk on npm"
          className="page-footer-link"
          href={MEGA_MPP_SDK_NPM_URL}
          rel="noreferrer"
          target="_blank"
        >
          <NpmLogo />
        </a>{" "}
        <a
          aria-label="View @moldy/mega-mpp-sdk source on GitHub"
          className="page-footer-link"
          href={MEGA_MPP_SDK_GITHUB_URL}
          rel="noreferrer"
          target="_blank"
        >
          <GitHubLogo />
        </a>
      </div>
    </footer>
  );
}
