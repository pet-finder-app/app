"use client";

import { BottomSheet, iconSize } from "@/components/ui";
import type { LucideIcon } from "lucide-react";
import {
  Briefcase,
  HeartHandshake,
  House,
  Mail,
  MessageSquareQuote,
  PawPrint,
  Users,
} from "lucide-react";
import type { ReactNode } from "react";
import { z } from "zod";
import { PersonAvatar } from "./person-avatar";
import { VerifiedBadge } from "./verified-badge";

const screeningAnswersSchema = z.object({
  housing: z.string(),
  household: z.string(),
  experience: z.string(),
  care_plan: z.string(),
  has_other_animals: z.boolean().optional(),
  accepts_follow_up: z.boolean().optional(),
});
export type ScreeningAnswers = z.output<typeof screeningAnswersSchema>;

/** Go returns screening answers as a JSON object (JSONB), validated here. */
export function decodeScreeningAnswers(
  value: unknown,
): ScreeningAnswers | null {
  const result = screeningAnswersSchema.safeParse(value);
  return result.success ? result.data : null;
}

type AdopterProfileSheetProps = {
  name: string;
  email: string;
  verificationStatus: string;
  avatarUrl?: string | null;
  introduction: string;
  answers: ScreeningAnswers | null;
  onClose: () => void;
};

/**
 * What Go shares with the organization about an applicant: name, e-mail,
 * identity verification, the introduction and the screening answers.
 */
export function AdopterProfileSheet({
  name,
  email,
  verificationStatus,
  avatarUrl,
  introduction,
  answers,
  onClose,
}: AdopterProfileSheetProps) {
  return (
    <BottomSheet title="Perfil do adotante" onClose={onClose}>
      <div className="flex flex-col gap-5 pb-4">
        <div className="flex items-center gap-3">
          <PersonAvatar url={avatarUrl} className="size-14" />
          <div className="min-w-0 flex-1">
            <p className="flex flex-wrap items-center gap-2 text-lg font-bold">
              <span className="break-words">{name}</span>
              <VerifiedBadge status={verificationStatus} />
            </p>
            <a
              href={`mailto:${email}`}
              className="inline-flex max-w-full items-center gap-1.5 text-sm text-neutral-600 underline-offset-2 hover:underline focus-visible:outline-2 focus-visible:outline-accent-tertiary"
            >
              <Mail className={iconSize.md} aria-hidden="true" />
              <span className="truncate">{email}</span>
            </a>
          </div>
        </div>
        <ProfileSection icon={MessageSquareQuote} title="Apresentação">
          {introduction}
        </ProfileSection>
        {answers ? (
          <>
            <ProfileSection icon={House} title="Moradia">
              {answers.housing}
            </ProfileSection>
            <ProfileSection icon={Users} title="Quem mora junto">
              {answers.household}
            </ProfileSection>
            <ProfileSection icon={Briefcase} title="Experiência com animais">
              {answers.experience}
            </ProfileSection>
            <ProfileSection icon={HeartHandshake} title="Plano de cuidados">
              {answers.care_plan}
            </ProfileSection>
            <ul className="flex flex-col gap-1.5 text-sm">
              <li className="inline-flex items-center gap-2">
                <PawPrint
                  className="size-4 text-accent-tertiary"
                  aria-hidden="true"
                />
                {answers.has_other_animals
                  ? "Tem outros animais"
                  : "Não tem outros animais"}
              </li>
              <li className="inline-flex items-center gap-2">
                <HeartHandshake
                  className="size-4 text-accent-tertiary"
                  aria-hidden="true"
                />
                {answers.accepts_follow_up
                  ? "Aceita acompanhamento"
                  : "Não aceitou acompanhamento"}
              </li>
            </ul>
          </>
        ) : (
          <p className="text-sm text-neutral-600">
            O adotante ainda não respondeu à triagem.
          </p>
        )}
      </div>
    </BottomSheet>
  );
}

type ProfileSectionProps = {
  icon: LucideIcon;
  title: string;
  children: ReactNode;
};

function ProfileSection({ icon: Icon, title, children }: ProfileSectionProps) {
  return (
    <section className="flex flex-col gap-1">
      <h3 className="flex items-center gap-2 text-sm font-bold">
        <Icon className="size-4 text-accent-tertiary" aria-hidden="true" />
        {title}
      </h3>
      <p className="text-sm leading-relaxed whitespace-pre-line">{children}</p>
    </section>
  );
}
