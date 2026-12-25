import { LayoutDashboard, type LucideIcon } from "lucide-react";

type NavItem = {
  href: string;
  label: string;
  icon: LucideIcon;
};

/** Add a page here only once it exists. */
export const NAV_ITEMS: NavItem[] = [{ href: "/dashboard", label: "Dashboard", icon: LayoutDashboard }];
