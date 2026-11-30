export const DEFAULT_PRESIDENT_EMAIL = "president@tskinternational.org";
export const SETTINGS_CHANGED = "ministry-settings-changed";

export function cleanEmail(value: unknown) {
  const email = typeof value === "string" ? value.trim().toLowerCase() : "";
  if (!email || email.length > 160 || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) return null;
  return email;
}
