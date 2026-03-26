import { handleApiRequest } from "./api.js";
import { ChargeStoreDurableObject, type LockCapableStore } from "./store.js";
import type { AppBindings } from "./config.js";

const worker: ExportedHandler<AppBindings> = {
  async fetch(request, env) {
    const apiResponse = await handleApiRequest(request, env);
    if (apiResponse) {
      return apiResponse;
    }

    return Response.json(
      {
        detail:
          "Use /api/config or /api/charge for the Worker API, or load a browser route so Cloudflare can serve the SPA asset before retrying.",
        status: 404,
        title: "Route Not Found",
      },
      { status: 404 },
    );
  },
};

export { ChargeStoreDurableObject };
export type { AppBindings, LockCapableStore };
export default worker;
