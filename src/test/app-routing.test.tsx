import { QueryClient } from "@tanstack/react-query";
import { createRouter, rootRouteId } from "@tanstack/react-router";
import { describe, expect, it } from "vitest";

import { routeTree } from "@/routeTree.gen";

// Match routes without running loaders or rendering: loaders may need a server or
// network the test run lacks, and jsdom never loads the stylesheets React waits on.
describe("App routing", () => {
  it("matches the public home, office landing, dashboard, and CRM routes", () => {
    const router = createRouter({ routeTree, context: { queryClient: new QueryClient() } });

    expect(router.matchRoutes("/").at(-1)?.routeId).toBe("/");
    expect(router.matchRoutes("/").at(-1)?.routeId).not.toBe(rootRouteId);
    expect(router.matchRoutes("/login").at(-1)?.routeId).toBe("/login/");
    expect(
      router.matchRoutes("/landing/00000000-0000-0000-0000-000000000001").at(-1)?.routeId,
    ).toBe("/landing/$slug");
    expect(router.matchRoutes("/painel").at(-1)?.routeId).toBe("/_sistema/painel");
    expect(router.matchRoutes("/leads").at(-1)?.routeId).toBe("/_sistema/leads");
  });
});
