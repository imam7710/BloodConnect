import { ClipboardList, Droplet, Hospital, LayoutDashboard, Mail, type LucideIcon } from "lucide-react";

type NavItem = {
  href: string;
  label: string;
  icon: LucideIcon;
};

/** Add a page here only once it exists. */
export const NAV_ITEMS: NavItem[] = [
  { href: "/dashboard", label: "Dashboard", icon: LayoutDashboard },
  { href: "/requests", label: "Permintaan darah", icon: ClipboardList },
  { href: "/matches", label: "Undangan donor", icon: Mail },
  { href: "/donations", label: "Donasi", icon: Droplet },
  { href: "/hospitals", label: "Rumah sakit", icon: Hospital },
];
