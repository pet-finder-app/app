"use client";

import { BottomSheet, iconSize } from "@/components/ui";
import type { LucideIcon } from "lucide-react";
import {
  Briefcase,
  HeartHandshake,
  House,
  Mail,
  MessageSquareQuote,
  Square,
  SquareCheck,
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

/** Questions of the screening form, shared by the form and every summary. */
export const SCREENING_LABELS = {
  housing: "Moradia",
  household: "Quem mora com você?",
  experience: "Experiência com animais",
  carePlan: "Plano de cuidados",
  hasOtherAnimals: "Tenho outros animais",
  acceptsFollowUp: "Aceito acompanhamento",
} as const;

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
          <ScreeningAnswersList answers={answers} />
        ) : (
          <p className="text-sm text-neutral-600">
            O adotante ainda não respondeu à triagem.
          </p>
        )}
      </div>
    </BottomSheet>
  );
}

/**
 * The screening as the adopter answered it, with the same questions the form
 * asks. Unchecked boxes are shown as unchecked, not as statements.
 */
export function ScreeningAnswersList({
  answers,
}: {
  answers: ScreeningAnswers;
}) {
  return (
    <div className="flex flex-col gap-4">
      <ProfileSection icon={House} title={SCREENING_LABELS.housing}>
        {answers.housing}
      </ProfileSection>
      <ProfileSection icon={Users} title={SCREENING_LABELS.household}>
        {answers.household}
      </ProfileSection>
      <ProfileSection icon={Briefcase} title={SCREENING_LABELS.experience}>
        {answers.experience}
      </ProfileSection>
      <ProfileSection icon={HeartHandshake} title={SCREENING_LABELS.carePlan}>
        {answers.care_plan}
      </ProfileSection>
      <ul className="flex flex-col gap-1.5 text-sm">
        <CheckedAnswer
          label={SCREENING_LABELS.hasOtherAnimals}
          isChecked={answers.has_other_animals === true}
        />
        <CheckedAnswer
          label={SCREENING_LABELS.acceptsFollowUp}
          isChecked={answers.accepts_follow_up === true}
        />
      </ul>
    </div>
  );
}

function CheckedAnswer({
  label,
  isChecked,
}: {
  label: string;
  isChecked: boolean;
}) {
  const Icon = isChecked ? SquareCheck : Square;
  return (
    <li className="inline-flex items-center gap-2">
      <Icon
        className={
          isChecked ? "size-4 text-accent-tertiary" : "size-4 text-neutral-500"
        }
        aria-hidden="true"
      />
      <span>
        “{label}”:{" "}
        <span className="font-semibold">
          {isChecked ? "marcado" : "não marcado"}
        </span>
      </span>
    </li>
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
