import type { Database } from "@/integrations/supabase/types";

type AppRole = Database["public"]["Enums"]["app_role"];

export type QuickNavGroup = "Explore" | "My work" | "Trade operations" | "Deliveries" | "Administration" | "My account";

export type QuickNavItem = {
  to: string;
  label: string;
  group: QuickNavGroup;
  keywords: string;
  roles?: readonly AppRole[];
  signedIn?: boolean;
};

export const quickNavGroups: readonly QuickNavGroup[] = [
  "Explore", "My work", "Trade operations", "Deliveries", "Administration", "My account",
];

/**
 * A navigational index, NOT an entitlements or resource authorisation system.
 * Data access remains controlled by ProtectedRoute, tier gates, and server RLS.
 * Keep links free of dynamic customer/job records and sensitive search data.
 */
export const quickNavEntries: readonly QuickNavItem[] = [
  { to: "/", label: "Craftvaro home", group: "Explore", keywords: "start overview home" },
  { to: "/marketplace", label: "Find local trades", group: "Explore", keywords: "directory search verified contractor" },
  { to: "/jobs", label: "Project board", group: "Explore", keywords: "jobs opportunities browse" },
  { to: "/property-projects", label: "Property projects", group: "Explore", keywords: "renovations portfolios construction" },
  { to: "/commercial-partners", label: "Commercial property partners", group: "Explore", keywords: "council housing agents property work packages retrofit domureva gabley dokuvera" },
  { to: "/post-job", label: "Post a project", group: "My work", keywords: "customer create job quote brief", roles: ["customer", "admin"] },
  { to: "/my-projects", label: "My customer projects", group: "My work", keywords: "customer dashboard tasks milestones", roles: ["customer", "admin"] },
  { to: "/repair-assist", label: "Repair Assist", group: "My work", keywords: "customer faults repair diagnosis", roles: ["customer", "admin"] },
  { to: "/dashboard", label: "Trader dashboard", group: "Trade operations", keywords: "trader business work summary", roles: ["trade", "admin", "staff"] },
  { to: "/project-opportunities", label: "Project opportunities", group: "Trade operations", keywords: "trader leads sources", roles: ["trade", "admin", "staff"] },
  { to: "/schedule", label: "Schedule", group: "Trade operations", keywords: "calendar bookings visits timeline", roles: ["trade", "admin", "staff"] },
  { to: "/messages", label: "Messages", group: "Trade operations", keywords: "inbox customer chat", roles: ["trade", "admin", "staff"] },
  { to: "/site-evidence", label: "Site evidence", group: "Trade operations", keywords: "camera photos upload files", roles: ["trade", "admin", "staff"] },
  { to: "/materials", label: "Materials", group: "Trade operations", keywords: "merchant orders supplies", roles: ["trade", "admin", "staff"] },
  { to: "/daily-logs", label: "Daily logs", group: "Trade operations", keywords: "site reports progress journal", roles: ["trade", "admin", "staff"] },
  { to: "/driver", label: "Driver hub", group: "Deliveries", keywords: "driver route pickups", roles: ["driver"] },
  { to: "/driver/deliveries", label: "Driver deliveries", group: "Deliveries", keywords: "driver jobs assignments", roles: ["driver"] },
  { to: "/admin", label: "Admin dashboard", group: "Administration", keywords: "management operations", roles: ["admin"] },
  { to: "/admin/kyc-review", label: "KYC reviews", group: "Administration", keywords: "identity documents approval", roles: ["admin"] },
  { to: "/admin/launch-readiness", label: "Launch readiness", group: "Administration", keywords: "pilot releases checklist", roles: ["admin"] },
  { to: "/admin/integration-operations", label: "Integrations", group: "Administration", keywords: "mcp outbox recovery webhooks", roles: ["admin"] },
  { to: "/admin/audit-log", label: "Audit history", group: "Administration", keywords: "events compliance log", roles: ["admin"] },
  { to: "/agent", label: "Agent dashboard", group: "My work", keywords: "referrals commissions", roles: ["agent"] },
  { to: "/agent/referrals", label: "Agent referrals", group: "My work", keywords: "agent referred traders", roles: ["agent"] },
  { to: "/profile-setup", label: "My profile", group: "My account", keywords: "settings company vehicle", signedIn: true },
  { to: "/subscription", label: "Plans and billing", group: "My account", keywords: "subscription tier stripe", roles: ["trade", "admin", "staff"] },
  { to: "/driver/kyc-upload", label: "Driver verification", group: "My account", keywords: "driver identity license upload", roles: ["driver"] },
  { to: "/kyc-upload", label: "Trade verification", group: "My account", keywords: "KYC trader documents", roles: ["trade", "admin", "staff"] },
  { to: "/login", label: "Sign in", group: "My account", keywords: "login access" },
  { to: "/signup", label: "Join Craftvaro", group: "My account", keywords: "register create account" },
];

/** A link hidden from the palette must never be treated as an auth check. */
export function getQuickNavEntries(roles: readonly AppRole[], signedIn: boolean): QuickNavItem[] {
  const activeRoles = new Set(roles);
  return quickNavEntries.filter(item => {
    if (item.signedIn && !signedIn) return false;
    if (item.roles && !item.roles.some(role => activeRoles.has(role))) return false;
    if (signedIn && (item.to === "/login" || item.to === "/signup")) return false;
    return true;
  });
}
