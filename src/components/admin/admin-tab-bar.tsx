"use client";

import { ProfileTabIcon } from "@/components/account/profile-tab-icon";
import {
  NavigationTabLink,
  type NavigationTab,
} from "@/components/navigation/navigation-tab-link";
import { ActionBar } from "@/components/ui";
import { Flag, LayoutDashboard, ShieldCheck } from "lucide-react";
import { usePathname } from "next/navigation";

const TABS: NavigationTab[] = [
  {
    type: "icon",
    href: "/admin",
    label: "Painel",
    icon: LayoutDashboard,
    isExact: true,
  },
  {
    type: "icon",
    href: "/admin/verifications",
    label: "Verificações",
    icon: ShieldCheck,
  },
  { type: "icon", href: "/admin/reports", label: "Denúncias", icon: Flag },
  {
    type: "component",
    href: "/me",
    label: "Perfil",
    component: ProfileTabIcon,
  },
];

/** Platform administration navigation: summary, verifications and reports. */
export function AdminTabBar() {
  const pathname = usePathname();
  return (
    <ActionBar className="border-border-light! pt-1! pb-[calc(0.25rem+env(safe-area-inset-bottom))]! shadow-none!">
      <nav
        aria-label="Navegação da administração"
        className="flex justify-around"
      >
        {TABS.map((tab) => (
          <NavigationTabLink
            key={tab.href}
            tab={tab}
            pathname={pathname}
            avatarUrl={null}
          />
        ))}
      </nav>
    </ActionBar>
  );
}
