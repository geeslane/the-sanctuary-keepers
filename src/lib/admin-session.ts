import { createContext, useContext } from "react";

export type AdminSession = {
  username: string;
  /** Call when the server says the administrator is no longer signed in. */
  sessionExpired: () => void;
};

export const AdminSessionContext = createContext<AdminSession | null>(null);

export function useAdminSession() {
  const session = useContext(AdminSessionContext);
  if (!session) throw new Error("useAdminSession must be used inside the content manager.");
  return session;
}

export function errorMessage(error: unknown) {
  if (error instanceof Error && error.message) return error.message;
  if (typeof error === "object" && error && "message" in error) return String((error as { message: unknown }).message);
  return "Something went wrong. Please try again.";
}

export function isSignedOutError(message: string) {
  return message.includes("Sign in as an administrator");
}
