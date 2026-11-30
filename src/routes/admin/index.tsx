import { createFileRoute, redirect } from "@tanstack/react-router";

// /admin opens the first section of the content manager.
export const Route = createFileRoute("/admin/")({
  beforeLoad: () => {
    throw redirect({ to: "/admin/articles", replace: true });
  },
});
