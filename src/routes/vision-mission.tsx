import { createFileRoute, redirect } from "@tanstack/react-router";

export const Route = createFileRoute("/vision-mission")({
  beforeLoad: () => {
    throw redirect({ to: "/about", hash: "vision", replace: true });
  },
  component: () => null,
});
