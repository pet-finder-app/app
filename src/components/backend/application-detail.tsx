"use client";
import { AnimalThumbnail } from "@/components/animals/animal-thumbnail";
import {
  BottomSheet,
  Button,
  Checkbox,
  FormError,
  LinkButton,
  Textarea,
  iconSize,
  type BottomSheetHandle,
  type ButtonVariant,
} from "@/components/ui";
import {
  canManageOrganization,
  type ViewerAccess,
} from "@/components/workflows/access";
import { FollowupPanel } from "@/components/workflows/followup-panel";
import { ReasonSheet } from "@/components/workflows/reason-sheet";
import { apiMutations, type ScreeningInput } from "@/lib/api/mutations";
import { applicationOptions } from "@/lib/api/queries";
import { workflowMutations } from "@/lib/api/workflows";
import { useMutation, useQuery } from "@tanstack/react-query";
import {
  Ban,
  Building2,
  CalendarDays,
  Check,
  ChevronRight,
  ClipboardList,
  FileSignature,
  Gavel,
  History,
  LogOut,
  MessageCircle,
  MessageCircleQuestion,
  MessageSquareQuote,
  Send,
  Undo2,
  X,
  type LucideIcon,
} from "lucide-react";
import { useRef, useState, type FormEvent, type ReactNode } from "react";
import {
  AdopterProfileSheet,
  decodeScreeningAnswers,
  type ScreeningAnswers,
} from "./adopter-profile-sheet";
import { AnimalSummarySheet } from "./animal-summary-sheet";
import { ApplicationStatusBadge } from "./application-status-badge";
import { AppointmentPanel } from "./appointment-panel";
import { APPLICATION_STATUS_LABELS, formatDate } from "./labels";
import { PersonAvatar } from "./person-avatar";
import { QueryStatus } from "./query-status";
import { VerifiedBadge } from "./verified-badge";

type ScreeningFormProps = {
  id: string;
  /** Answers already sent; the form edits them instead of starting empty. */
  initial?: ScreeningAnswers | null;
  /** Inside a sheet, whose title replaces the form heading. */
  isInSheet?: boolean;
  onSaved?: () => void;
};

function ScreeningForm({
  id,
  initial,
  isInSheet = false,
  onSaved,
}: ScreeningFormProps) {
  const mutation = useMutation(apiMutations.screening());
  const [draft, setDraft] = useState<ScreeningInput>({
    housing: initial?.housing ?? "",
    household: initial?.household ?? "",
    experience: initial?.experience ?? "",
    carePlan: initial?.care_plan ?? "",
    hasOtherAnimals: initial?.has_other_animals ?? false,
    acceptsFollowUp: initial?.accepts_follow_up ?? false,
  });
  function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!mutation.isPending)
      mutation.mutate({ id, answers: draft }, { onSuccess: onSaved });
  }
  return (
    <form onSubmit={submit} className="flex flex-col gap-3">
      {isInSheet ? null : (
        <h2 className="flex items-center gap-2 text-lg font-bold">
          <ClipboardList
            className="size-5 text-accent-tertiary"
            aria-hidden="true"
          />
          Triagem para adoção
        </h2>
      )}
      <Textarea
        id="screening-housing"
        label="Moradia"
        required
        maxLength={1000}
        value={draft.housing}
        onChange={(event) =>
          setDraft({ ...draft, housing: event.target.value })
        }
      />
      <Textarea
        id="screening-household"
        label="Quem mora com você?"
        required
        maxLength={1000}
        value={draft.household}
        onChange={(event) =>
          setDraft({ ...draft, household: event.target.value })
        }
      />
      <Textarea
        id="screening-experience"
        label="Experiência com animais"
        required
        maxLength={2000}
        value={draft.experience}
        onChange={(event) =>
          setDraft({ ...draft, experience: event.target.value })
        }
      />
      <Textarea
        id="screening-plan"
        label="Plano de cuidados"
        required
        minLength={20}
        maxLength={3000}
        value={draft.carePlan}
        onChange={(event) =>
          setDraft({ ...draft, carePlan: event.target.value })
        }
      />
      <Checkbox
        id="screening-other-animals"
        label="Tenho outros animais"
        checked={draft.hasOtherAnimals}
        onChange={(event) =>
          setDraft({ ...draft, hasOtherAnimals: event.target.checked })
        }
      />
      <Checkbox
        id="screening-follow-up"
        label="Aceito acompanhamento"
        checked={draft.acceptsFollowUp}
        onChange={(event) =>
          setDraft({ ...draft, acceptsFollowUp: event.target.checked })
        }
      />
      <FormError id="screening-error">{mutation.error?.message}</FormError>
      <Button type="submit" icon={Send} loading={mutation.isPending}>
        {initial ? "Salvar respostas" : "Enviar respostas"}
      </Button>
      {mutation.isSuccess && !onSaved ? (
        <p role="status">Respostas enviadas.</p>
      ) : null}
    </form>
  );
}
const DECISIONS: {
  value: "approved" | "needs_information" | "rejected";
  label: string;
  icon: LucideIcon;
  variant: ButtonVariant;
}[] = [
  { value: "approved", label: "Aprovar", icon: Check, variant: "primary" },
  {
    value: "needs_information",
    label: "Pedir informações",
    icon: MessageCircleQuestion,
    variant: "outline",
  },
  { value: "rejected", label: "Recusar", icon: X, variant: "danger" },
];

const dateFormat = new Intl.DateTimeFormat("pt-BR", { dateStyle: "medium" });

type SummaryRowProps = {
  onClick: () => void;
  media: ReactNode;
  title: ReactNode;
  description: string;
};

/** Tappable row that opens a sheet with more about the request's subject. */
function SummaryRow({ onClick, media, title, description }: SummaryRowProps) {
  return (
    <button
      type="button"
      aria-haspopup="dialog"
      onClick={onClick}
      className="flex w-full items-center gap-3 bg-white p-3 text-left hover:bg-primary-faint focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-accent-tertiary"
    >
      {media}
      <span className="min-w-0 flex-1">
        <span className="block truncate font-bold">{title}</span>
        <span className="block text-sm text-neutral-600">{description}</span>
      </span>
      <ChevronRight
        className="size-5 shrink-0 text-neutral-600"
        aria-hidden="true"
      />
    </button>
  );
}

const CANCELLABLE_STATUSES = [
  "submitted",
  "screening",
  "more_information_requested",
  "approved",
];
function ApplicationCancellation({ id }: { id: string }) {
  const cancellation = useMutation(workflowMutations.cancelApplication());
  const [isOpen, setIsOpen] = useState(false);
  return (
    <>
      <Button variant="danger-ghost" icon={Ban} onClick={() => setIsOpen(true)}>
        Cancelar pedido
      </Button>
      {isOpen ? (
        <ReasonSheet
          title="Cancelar pedido de adoção"
          description="O cancelamento encerra o pedido e a conversa com o adotante, cancela encontros pendentes e, se o pedido estava aprovado, deixa o animal disponível novamente. O motivo fica registrado no histórico e esta ação não pode ser desfeita."
          label="Motivo do cancelamento"
          confirmLabel="Cancelar pedido"
          isBusy={cancellation.isPending}
          error={cancellation.error?.message}
          onConfirm={(reason) => cancellation.mutateAsync({ id, reason })}
          onClose={() => {
            setIsOpen(false);
            cancellation.reset();
          }}
        />
      ) : null}
    </>
  );
}
type ApplicationDetailProps = {
  id: string;
  access: ViewerAccess;
};
export function ApplicationDetail({ id, access }: ApplicationDetailProps) {
  const userId = access.userId;
  const query = useQuery(applicationOptions(id));
  const decision = useMutation(apiMutations.applicationDecision());
  const withdrawal = useMutation(apiMutations.withdrawApplication());
  const [reason, setReason] = useState("");
  const [withdrawalReason, setWithdrawalReason] = useState("");
  const [openSheet, setOpenSheet] = useState<
    "animal" | "adopter" | "screening" | null
  >(null);
  const screeningSheet = useRef<BottomSheetHandle>(null);
  const [isScreeningSaved, setIsScreeningSaved] = useState(false);
  const data = query.data;
  // History is newest first; the request for more information is not a
  // decision, so its message lives only in the history.
  const informationRequest =
    data?.application.status === "more_information_requested"
      ? data.history.find(
          (event) => event.toStatus === "more_information_requested",
        )
      : undefined;
  const isApplicant = data?.application.adopterId === userId;
  const canManage =
    !isApplicant &&
    canManageOrganization(access, data?.application.organizationId);
  const answers = data?.screening
    ? decodeScreeningAnswers(data.screening.answers)
    : null;
  const canEditScreening =
    isApplicant &&
    ["submitted", "screening", "more_information_requested"].includes(
      data?.application.status ?? "",
    );
  return (
    <>
      <QueryStatus query={query} />
      {data ? (
        <>
          <div className="flex flex-wrap items-center gap-2">
            <ApplicationStatusBadge status={data.application.status} />
            {data.application.createdAt ? (
              <span className="inline-flex items-center gap-1 text-xs text-neutral-600">
                <CalendarDays className={iconSize.sm} aria-hidden="true" />
                Enviado em{" "}
                {dateFormat.format(new Date(data.application.createdAt))}
              </span>
            ) : null}
          </div>
          <div className="flex flex-col divide-y divide-border-light overflow-hidden rounded-2xl border border-border-light">
            {data.application.animalId ? (
              <SummaryRow
                onClick={() => setOpenSheet("animal")}
                media={<AnimalThumbnail animalId={data.application.animalId} />}
                title={data.application.animalName}
                description="Ver animal"
              />
            ) : null}
            {isApplicant ? null : (
              <SummaryRow
                onClick={() => setOpenSheet("adopter")}
                media={
                  <PersonAvatar
                    url={data.application.adopterAvatarUrl}
                    className="size-12"
                  />
                }
                title={
                  <span className="flex flex-wrap items-center gap-2">
                    {data.application.adopterName}
                    <VerifiedBadge
                      status={data.application.adopterVerificationStatus}
                    />
                  </span>
                }
                description="Ver perfil do adotante"
              />
            )}
          </div>
          {data.application.applicantMessage ? (
            <section className="flex flex-col gap-1.5">
              <h2 className="flex items-center gap-2 text-base font-bold">
                <MessageSquareQuote
                  className="size-5 text-accent-tertiary"
                  aria-hidden="true"
                />
                Apresentação
              </h2>
              <p className="leading-relaxed whitespace-pre-line">
                {data.application.applicantMessage}
              </p>
            </section>
          ) : null}
          {data.conversations.map((conversation) => (
            <LinkButton
              key={conversation.id}
              variant="outline"
              href={`/${isApplicant ? "adopter" : "ngo"}/conversations/${conversation.id}?from=${encodeURIComponent(`/${isApplicant ? "adopter" : "ngo"}/adoptions/${id}`)}`}
            >
              <MessageCircle className={iconSize.md} aria-hidden="true" />
              {conversation.status === "closed"
                ? "Ver conversa encerrada"
                : isApplicant
                  ? "Abrir conversa com a ONG"
                  : "Abrir conversa com o adotante"}
            </LinkButton>
          ))}
          {informationRequest ? (
            <section
              role="note"
              className="flex flex-col gap-1.5 rounded-2xl border border-accent-tertiary bg-secondary p-4"
            >
              <h2 className="flex items-center gap-2 text-sm font-bold">
                <Building2
                  className="size-4 text-accent-tertiary"
                  aria-hidden="true"
                />
                A ONG pediu mais informações
              </h2>
              {informationRequest.reason ? (
                <p className="text-sm leading-relaxed whitespace-pre-line">
                  {informationRequest.reason}
                </p>
              ) : null}
              {isApplicant ? (
                <p className="text-sm text-neutral-600">
                  Responda na conversa ou edite a triagem abaixo. Ao salvar a
                  triagem, o pedido volta para análise e a ONG é avisada.
                </p>
              ) : null}
            </section>
          ) : null}
          {isScreeningSaved ? (
            <p role="status" className="text-sm font-medium">
              Respostas salvas. A ONG foi avisada.
            </p>
          ) : null}
          {data.application.decisionReason ? (
            <section className="flex flex-col gap-1.5 rounded-2xl bg-secondary p-4">
              <h2 className="flex items-center gap-2 text-sm font-bold">
                <Building2
                  className="size-4 text-accent-tertiary"
                  aria-hidden="true"
                />
                Resposta da organização
              </h2>
              <p className="text-sm leading-relaxed whitespace-pre-line">
                {data.application.decisionReason}
              </p>
            </section>
          ) : null}
          {data.screening && !answers ? (
            <p role="alert">Não foi possível ler as respostas anteriores.</p>
          ) : isApplicant && answers && !canEditScreening ? (
            <section className="flex flex-col gap-2">
              <h2 className="flex items-center gap-2 text-base font-bold">
                <ClipboardList
                  className="size-5 text-accent-tertiary"
                  aria-hidden="true"
                />
                Suas respostas da triagem
              </h2>
              <p className="text-sm">Moradia: {answers.housing}</p>
              <p className="text-sm">Família: {answers.household}</p>
              <p className="text-sm">Experiência: {answers.experience}</p>
              <p className="text-sm">Cuidados: {answers.care_plan}</p>
            </section>
          ) : null}
          {openSheet === "animal" && data.application.animalId ? (
            <AnimalSummarySheet
              animalId={data.application.animalId}
              animalName={data.application.animalName}
              onClose={() => setOpenSheet(null)}
            />
          ) : null}
          {openSheet === "adopter" && !isApplicant ? (
            <AdopterProfileSheet
              name={data.application.adopterName}
              email={data.application.adopterEmail}
              verificationStatus={data.application.adopterVerificationStatus}
              avatarUrl={data.application.adopterAvatarUrl}
              introduction={data.application.applicantMessage}
              answers={answers}
              onClose={() => setOpenSheet(null)}
            />
          ) : null}
          {canEditScreening && answers ? (
            <div className="overflow-hidden rounded-2xl border border-border-light">
              <SummaryRow
                onClick={() => setOpenSheet("screening")}
                media={
                  <span className="grid size-12 shrink-0 place-items-center rounded-full bg-secondary">
                    <ClipboardList
                      className="size-5 text-accent-tertiary"
                      aria-hidden="true"
                    />
                  </span>
                }
                title="Editar triagem"
                description={
                  data.screening?.submittedAt
                    ? `Respondida em ${dateFormat.format(new Date(data.screening.submittedAt))}`
                    : "Revise suas respostas"
                }
              />
            </div>
          ) : canEditScreening ? (
            <ScreeningForm id={id} />
          ) : null}
          {openSheet === "screening" && canEditScreening && answers ? (
            <BottomSheet
              ref={screeningSheet}
              title="Editar triagem"
              onClose={() => setOpenSheet(null)}
            >
              <ScreeningForm
                id={id}
                initial={answers}
                isInSheet
                onSaved={() => {
                  setIsScreeningSaved(true);
                  screeningSheet.current?.close();
                }}
              />
            </BottomSheet>
          ) : null}
          {!isApplicant &&
          ["submitted", "screening", "more_information_requested"].includes(
            data.application.status,
          ) ? (
            <section className="flex flex-col gap-3 border-t border-border-light pt-4">
              <h2 className="flex items-center gap-2 text-lg font-bold">
                <Gavel
                  className="size-5 text-accent-tertiary"
                  aria-hidden="true"
                />
                Decisão
              </h2>
              <Textarea
                id="application-decision"
                label="Resposta para o adotante"
                hint="Explique a decisão; o adotante lê esta resposta."
                required
                minLength={5}
                maxLength={2000}
                value={reason}
                onChange={(event) => setReason(event.target.value)}
              />
              <div className="flex flex-col gap-2">
                {DECISIONS.map((option) => (
                  <Button
                    key={option.value}
                    variant={option.variant}
                    size="lg"
                    icon={option.icon}
                    className="w-full"
                    loading={
                      decision.isPending &&
                      decision.variables.decision === option.value
                    }
                    disabled={decision.isPending || reason.trim().length < 5}
                    onClick={() =>
                      decision.mutate({ id, decision: option.value, reason })
                    }
                  >
                    {option.label}
                  </Button>
                ))}
              </div>
              <FormError id="application-decision-error">
                {decision.error?.message}
              </FormError>
            </section>
          ) : null}
          {isApplicant &&
          ["submitted", "screening", "more_information_requested"].includes(
            data.application.status,
          ) ? (
            <form
              className="flex flex-col gap-3 border-t border-border-light pt-4"
              onSubmit={(event) => {
                event.preventDefault();
                if (
                  !withdrawal.isPending &&
                  withdrawalReason.trim().length >= 5
                )
                  withdrawal.mutate({ id, reason: withdrawalReason.trim() });
              }}
            >
              <h2 className="flex items-center gap-2 text-lg font-bold">
                <LogOut className="size-5 text-red-700" aria-hidden="true" />
                Desistir da adoção
              </h2>
              <p>
                Ao desistir, seu pedido será retirado e a conversa será
                encerrada.
              </p>
              <Textarea
                id="application-withdrawal-reason"
                label="Motivo da desistência"
                required
                minLength={5}
                maxLength={2000}
                value={withdrawalReason}
                onChange={(event) => setWithdrawalReason(event.target.value)}
                errorId="application-withdrawal-error"
              />
              <FormError id="application-withdrawal-error">
                {withdrawal.error?.message}
              </FormError>
              <Button
                type="submit"
                variant="danger"
                icon={LogOut}
                loading={withdrawal.isPending}
                disabled={withdrawalReason.trim().length < 5}
              >
                Confirmar desistência
              </Button>
            </form>
          ) : null}
          {["approved", "completed"].includes(data.application.status) ? (
            <section className="flex flex-col gap-2 border-t border-border-light pt-4">
              <h2 className="flex items-center gap-2 text-lg font-bold">
                <FileSignature
                  className="size-5 text-accent-tertiary"
                  aria-hidden="true"
                />
                Termo de adoção
              </h2>
              <p className="text-sm text-neutral-600">
                O adotante e o representante da ONG assinam o termo com um
                código enviado por e-mail.
              </p>
              <LinkButton
                variant="outline"
                href={`/adoptions/${encodeURIComponent(id)}/agreement`}
              >
                <FileSignature className={iconSize.md} aria-hidden="true" />
                {canManage
                  ? "Preparar ou ver o termo"
                  : "Ver e assinar o termo"}
              </LinkButton>
            </section>
          ) : null}
          {data.application.status === "completed" ? (
            <FollowupPanel
              applicationId={id}
              canSchedule={canManage}
              isApplicant={isApplicant}
            />
          ) : null}
          {isApplicant && data.application.status === "completed" ? (
            <LinkButton
              variant="outline"
              href={`/adopter/surrenders/new?application=${encodeURIComponent(id)}`}
            >
              <Undo2 className={iconSize.md} aria-hidden="true" />
              Devolver este animal à ONG
            </LinkButton>
          ) : null}
          {canManage &&
          CANCELLABLE_STATUSES.includes(data.application.status) ? (
            <ApplicationCancellation id={id} />
          ) : null}
          {["approved", "completed", "cancelled"].includes(
            data.application.status,
          ) ? (
            <AppointmentPanel
              applicationId={id}
              isApplicant={isApplicant}
              canSchedule={
                data.application.status === "approved" && !isApplicant
              }
            />
          ) : null}
          <section className="flex flex-col gap-3 border-t border-border-light pt-4">
            <h2 className="flex items-center gap-2 text-lg font-bold">
              <History
                className="size-5 text-accent-tertiary"
                aria-hidden="true"
              />
              Histórico
            </h2>
            {data.history.length ? (
              <ol className="flex flex-col gap-3 border-l-2 border-secondary pl-4">
                {data.history.map((event) => (
                  <li key={event.id} className="relative flex flex-col gap-0.5">
                    <span
                      aria-hidden="true"
                      className="absolute top-1.5 -left-[1.3rem] size-2.5 rounded-full bg-accent-tertiary"
                    />
                    <span className="text-sm font-semibold">
                      {APPLICATION_STATUS_LABELS[event.toStatus] ??
                        "Atualização"}
                    </span>
                    <span className="text-xs text-neutral-600">
                      {formatDate(event.createdAt)}
                    </span>
                    {event.reason ? (
                      <span className="text-sm whitespace-pre-line">
                        {event.reason}
                      </span>
                    ) : null}
                  </li>
                ))}
              </ol>
            ) : (
              <p className="text-sm text-neutral-600">Nenhum evento ainda.</p>
            )}
          </section>
        </>
      ) : null}
    </>
  );
}
