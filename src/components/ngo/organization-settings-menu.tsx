"use client";
import { VERIFICATION_LABELS } from "@/components/backend/labels";
import { OrganizationForm } from "@/components/backend/organization-form";
import { VerificationPanel } from "@/components/backend/verification-panel";
import { MenuButton, MenuList } from "@/components/ui";
import { BottomSheet } from "@/components/ui/bottom-sheet";
import type {
  OrganizationResponse,
  UserResponse,
} from "@/lib/backend/contracts";
import { HandCoins, IdCard, ShieldCheck } from "lucide-react";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { OrganizationProfileSections } from "./organization-profile-sections";
import { PaymentDetailsForm } from "./payment-details-form";

export type SettingsSheet = "identification" | "payment" | "verification";

type OrganizationSettingsMenuProps = {
  organization: OrganizationResponse;
  user: UserResponse;
  /** Sheet open on arrival, e.g. from the "+" button's verification link. */
  initialSheet?: SettingsSheet | null;
};

/** Organization settings grouped by topic; each topic is edited in a sheet. */
export function OrganizationSettingsMenu({
  organization,
  user,
  initialSheet = null,
}: OrganizationSettingsMenuProps) {
  const router = useRouter();
  const [sheet, setSheet] = useState<SettingsSheet | null>(initialSheet);
  const close = () => setSheet(null);

  return (
    <>
      <MenuList title="Perfil">
        <MenuButton
          icon={IdCard}
          aria-haspopup="dialog"
          onClick={() => setSheet("identification")}
          dialog={
            sheet === "identification" ? (
              <BottomSheet
                title="Identificação e contato"
                closeOnBack
                onClose={close}
              >
                <OrganizationForm user={user} organization={organization} />
              </BottomSheet>
            ) : null
          }
        >
          Identificação e contato
        </MenuButton>
        <OrganizationProfileSections organization={organization} />
      </MenuList>
      <MenuList title="Doações e verificação">
        <MenuButton
          icon={HandCoins}
          aria-haspopup="dialog"
          onClick={() => setSheet("payment")}
          dialog={
            sheet === "payment" ? (
              <BottomSheet
                title="Dados para doação"
                closeOnBack
                onClose={close}
              >
                <PaymentDetailsForm
                  organizationId={organization.id}
                  isVerified={organization.verificationStatus === "verified"}
                  hasHeading={false}
                />
              </BottomSheet>
            ) : null
          }
        >
          Dados para doação
        </MenuButton>
        <MenuButton
          icon={ShieldCheck}
          aria-haspopup="dialog"
          description={
            VERIFICATION_LABELS[organization.verificationStatus] ??
            "Situação não informada"
          }
          onClick={() => setSheet("verification")}
          dialog={
            sheet === "verification" ? (
              <BottomSheet title="Verificação" closeOnBack onClose={close}>
                <VerificationPanel
                  organizationId={organization.id}
                  hasHeading={false}
                  isVerified={organization.verificationStatus === "verified"}
                  onSubmitted={() => router.refresh()}
                />
              </BottomSheet>
            ) : null
          }
        >
          Verificação
        </MenuButton>
      </MenuList>
    </>
  );
}
