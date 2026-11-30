import { QueryClient } from "@tanstack/react-query";
import { createRouter, rootRouteId } from "@tanstack/react-router";
import { describe, expect, it } from "vitest";

import { routeTree } from "@/routeTree.gen";

// Match routes without running loaders or rendering: loaders may need a server or
// network the test run lacks, and jsdom never loads the stylesheets React waits on.
describe("App routing", () => {
  it("matches a page for / instead of falling back to not found", () => {
    const router = createRouter({ routeTree, context: { queryClient: new QueryClient() } });

    const matches = router.matchRoutes("/");

    expect(matches.at(-1)?.routeId).not.toBe(rootRouteId);
  });

  it("serves the content manager sections inside the /admin layout", () => {
    const router = createRouter({ routeTree, context: { queryClient: new QueryClient() } });

    const matches = router.matchRoutes("/admin/articles").map((match) => match.routeId);

    expect(matches).toEqual([rootRouteId, "/admin", "/admin/articles"]);
  });

  it("serves news and events under the content manager and the public site", () => {
    const router = createRouter({ routeTree, context: { queryClient: new QueryClient() } });

    expect(router.matchRoutes("/admin/news-events").map((match) => match.routeId)).toEqual([
      rootRouteId,
      "/admin",
      "/admin/news-events",
    ]);
    expect(router.matchRoutes("/news-events").at(-1)?.routeId).toBe("/news-events/");
  });

  it("serves the gallery under the content manager and the public site", () => {
    const router = createRouter({ routeTree, context: { queryClient: new QueryClient() } });

    expect(router.matchRoutes("/admin/gallery").map((match) => match.routeId)).toEqual([
      rootRouteId,
      "/admin",
      "/admin/gallery",
    ]);
    expect(router.matchRoutes("/gallery").at(-1)?.routeId).toBe("/gallery/");
  });

  it("serves testimonials under the content manager and the public site", () => {
    const router = createRouter({ routeTree, context: { queryClient: new QueryClient() } });

    expect(router.matchRoutes("/admin/testimonials").map((match) => match.routeId)).toEqual([
      rootRouteId,
      "/admin",
      "/admin/testimonials",
    ]);
    expect(router.matchRoutes("/admin/settings").at(-1)?.routeId).toBe("/admin/settings");
    expect(router.matchRoutes("/testimonials").at(-1)?.routeId).toBe("/testimonials/");
  });

  it("serves management under the content manager and the public site", () => {
    const router = createRouter({ routeTree, context: { queryClient: new QueryClient() } });

    expect(router.matchRoutes("/admin/management").map((match) => match.routeId)).toEqual([
      rootRouteId,
      "/admin",
      "/admin/management",
    ]);
    expect(router.matchRoutes("/management").at(-1)?.routeId).toBe("/management");
  });
});
