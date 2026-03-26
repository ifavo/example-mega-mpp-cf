import { useQuery } from "@tanstack/react-query";

import type { AppConfig } from "./types.js";

export function usePublicConfig() {
  return useQuery({
    queryFn: async () => {
      const response = await fetch("/api/config");
      if (!response.ok) {
        throw new Error(
          "Get the demo configuration loading before you try again.",
        );
      }

      return (await response.json()) as AppConfig;
    },
    queryKey: ["public-config"],
  });
}
