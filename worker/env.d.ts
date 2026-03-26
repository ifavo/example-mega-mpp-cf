import type { AppBindings } from "./config.js";

declare module "cloudflare:workers" {
  interface Env extends AppBindings {}
  interface ProvidedEnv extends AppBindings {}
}

export {};
