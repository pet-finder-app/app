"use client";

import { useUnreadMessages } from "@/components/community/use-unread-counts";
import feedbackStyles from "@/components/navigation/navigation-feedback.module.css";
import {
  NavigationTabLink,
  type NavigationTab,
} from "@/components/navigation/navigation-tab-link";
import { usePressFeedback } from "@/components/navigation/use-press-feedback";
import {
  ActionBar,
  BottomSheet,
  Button,
  cn,
  iconSize,
  LinkButton,
  type BottomSheetHandle,
} from "@/components/ui";
import { sessionOptions } from "@/lib/api/queries";
import { useQuery } from "@tanstack/react-query";
import {
  Building2,
  Heart,
  House,
  MessageCircle,
  Newspaper,
  PawPrint,
  Plus,
  ShieldAlert,
  ShieldCheck,
  type LucideIcon,
} from "lucide-react";
import { usePathname } from "next/navigation";
import { useRef, useState } from "react";

type NgoTab =
  | NavigationTab
  | { type: "action"; id: string; label: string; icon: LucideIcon };

const TABS: NgoTab[] = [
  { type: "icon", href: "/ngo/dashboard", label: "Início", icon: House },
  {
    type: "icon",
    href: "/ngo/adoptions",
    label: "Solicitações",
    icon: Heart,
  },
  {
    type: "action",
    id: "create",
    label: "Criar: cadastrar pet ou novo post",
    icon: Plus,
  },
  {
    type: "icon",
    href: "/ngo/messages",
    label: "Mensagens",
    icon: MessageCircle,
  },
  // Its page offers "Trocar para o meu perfil" to leave NGO context.
  { type: "icon", href: "/ngo/manage", label: "ONG", icon: Building2 },
];

/** Fixed NGO navigation for dashboard, applications, creation, messages, and NGO administration. */
export function NgoTabBar() {
  const pathname = usePathname();
  const createSheet = useRef<BottomSheetHandle>(null);
  const [isCreateOpen, setIsCreateOpen] = useState(false);
  const createPressFeedback = usePressFeedback();
  const session = useQuery(sessionOptions);
  const unreadMessages = useUnreadMessages({
    kind: "organization",
    organizationId: session.data?.organization?.id ?? null,
  });
  // Go refuses publication until verification; the button explains why instead.
  const canCreate =
    session.data?.organization?.verificationStatus === "verified";

  const badgeCount: Record<string, number> = {
    "/ngo/messages": unreadMessages,
  };

  return (
    <ActionBar className="border-border-light! pt-1! pb-[calc(0.25rem+env(safe-area-inset-bottom))]! shadow-none!">
      <nav aria-label="Navegação principal" className="flex items-center">
        {TABS.map((tab) => {
          if (tab.type === "action") {
            const Icon = tab.icon;
            return (
              <div
                key={tab.id}
                className="flex flex-1 items-center justify-center"
              >
                <button
                  {...createPressFeedback}
                  type="button"
                  aria-label={tab.label}
                  aria-haspopup="dialog"
                  aria-disabled={!canCreate}
                  onClick={() => setIsCreateOpen(true)}
                  className={cn(
                    feedbackStyles.pressTarget,
                    "group flex size-11 shrink-0 items-center justify-center rounded-full focus-visible:ring-2 focus-visible:ring-primary focus-visible:outline-none",
                  )}
                >
                  {/* A smaller circle inside the 44px touch target. */}
                  <span
                    className={cn(
                      feedbackStyles.pressContent,
                      "size-9 justify-center rounded-full",
                      canCreate
                        ? "bg-primary text-primary-foreground group-hover:bg-primary-hover"
                        : "bg-neutral-200 text-neutral-500",
                    )}
                  >
                    <Icon
                      className={iconSize.md}
                      strokeWidth={2.75}
                      aria-hidden="true"
                    />
                  </span>
                </button>
              </div>
            );
          }
          return (
            <NavigationTabLink
              key={tab.href}
              tab={tab}
              pathname={pathname}
              avatarUrl={null}
              unreadCount={badgeCount[tab.href] ?? 0}
            />
          );
        })}
      </nav>

      {isCreateOpen ? (
        canCreate ? (
          <BottomSheet
            ref={createSheet}
            title="O que você quer fazer?"
            onClose={() => setIsCreateOpen(false)}
          >
            <div className="flex flex-col gap-2">
              <LinkButton
                href="/ngo/pets/new"
                size="lg"
                onClick={() => createSheet.current?.close()}
              >
                <PawPrint className={iconSize.md} aria-hidden="true" />
                Cadastrar pet
              </LinkButton>
              <LinkButton
                href="/ngo/posts/new"
                size="lg"
                variant="outline"
                onClick={() => createSheet.current?.close()}
              >
                <Newspaper className={iconSize.md} aria-hidden="true" />
                Nova publicação
              </LinkButton>
            </div>
          </BottomSheet>
        ) : (
          <BottomSheet
            ref={createSheet}
            title="ONG ainda não verificada"
            align="center"
            onClose={() => setIsCreateOpen(false)}
          >
            <div className="flex flex-col items-center gap-3 text-center">
              <span className="grid size-12 place-items-center rounded-full bg-amber-100 text-amber-800">
                <ShieldAlert className={iconSize.lg} aria-hidden="true" />
              </span>
              <p className="text-sm text-neutral-600">
                Enquanto a ONG não estiver verificada, ela não pode publicar
                animais nem aprovar adoções.
              </p>
              <p className="text-sm text-neutral-600">
                {session.data?.organization?.verificationStatus === "suspended"
                  ? "A ONG está suspensa. Veja a situação em Verificação."
                  : "Envie os documentos em Verificação. Depois da aprovação pela equipe do Petfinder, este botão passa a funcionar. Se você não administra a ONG, peça a quem administra."}
              </p>
              <LinkButton
                href="/ngo/settings?sheet=verification"
                size="lg"
                className="w-full"
                onClick={() => createSheet.current?.close()}
              >
                <ShieldCheck className={iconSize.md} aria-hidden="true" />
                Ir para Verificação
              </LinkButton>
              <Button
                size="lg"
                variant="outline"
                className="w-full"
                onClick={() => createSheet.current?.close()}
              >
                Agora não
              </Button>
            </div>
          </BottomSheet>
        )
      ) : null}
    </ActionBar>
  );
}
