import { createFileRoute, redirect } from "@tanstack/react-router";

export const Route = createFileRoute("/committees")({
  beforeLoad: () => {
    throw redirect({ to: "/management", hash: "committees", replace: true });
  },
  component: () => null,
});
