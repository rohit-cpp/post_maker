import { createServerClient } from "@insforge/ssr";

export const createInsforgeServer = (sessionToken: string) => {
  return createServerClient(
    process.env.INSFORGE_URL!,
    process.env.INSFORGE_SERVICE_ROLE_KEY!,
    {
      global: {
        headers: {
          Authorization: `Bearer ${sessionToken}`,
        },
      },
    },
  );
};
