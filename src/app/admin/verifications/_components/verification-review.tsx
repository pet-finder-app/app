"use client";
import { formatDate } from "@/components/backend/labels";
import { QueryStatus } from "@/components/backend/query-status";
import { DocumentPreview } from "@/components/media/document-preview";
import { Button, FormError, LoadingState, Textarea } from "@/components/ui";
import { ApiError } from "@/lib/api/client";
import { apiMutations } from "@/lib/api/mutations";
import { verificationReviewOptions } from "@/lib/api/queries";
import { useMutation, useQuery } from "@tanstack/react-query";
import {
  ClipboardList,
  FileText,
  Gavel,
  MessageSquareText,
  StickyNote,
  type LucideIcon,
} from "lucide-react";
import { useState, type ReactNode } from "react";
import { isEmptySnapshot, ProfileSnapshot } from "./profile-snapshot";
import {
  VerificationStatusBadge,
  VerificationSubject,
} from "./verification-badges";

type Decision = "under_review" | "approved" | "rejected";
type VerificationReviewProps = { id: string };

/** Portuguese explanation for Go's refusal of a review decision. */
function decisionErrorMessage(failure: unknown, decision: Decision): string {
  if (failure instanceof ApiError && failure.status === 409) {
    // Go compares the profile saved with the request to the current one.
    return decision === "approved"
      ? "O perfil foi alterado depois do envio desta solicitação, então os documentos podem não corresponder aos dados atuais. Recuse a solicitação pedindo um novo envio."
      : "Esta solicitação já foi decidida. Atualize a página para ver a situação atual.";
  }
  return failure instanceof Error && failure.message
    ? failure.message
    : "Não foi possível registrar a decisão.";
}

export function VerificationReview({ id }: VerificationReviewProps) {
  const query = useQuery(verificationReviewOptions(id));
  const review = useMutation(apiMutations.reviewVerification());
  const [reason, setReason] = useState("");
  const [error, setError] = useState<string | null>(null);
  const item = query.data;
  const isOpen =
    item && ["submitted", "under_review"].includes(item.verification.status);

  async function decide(decision: Decision) {
    if (review.isPending) return;
    setError(null);
    if (reason.trim().length < 5) {
      setError("Explique a decisão com pelo menos 5 caracteres.");
      return;
    }
    try {
      await review.mutateAsync({ id, decision, reason: reason.trim() });
      setReason("");
      await query.refetch();
    } catch (failure: unknown) {
      setError(decisionErrorMessage(failure, decision));
    }
  }

  return (
    <div className="flex flex-col gap-6">
      <QueryStatus query={query} hasPendingText={false} />
      {query.isPending ? (
        <LoadingState label="Carregando verificação..." className="min-h-64" />
      ) : null}
      {item ? (
        <>
          <header className="flex flex-col gap-1">
            <div className="flex flex-wrap items-center gap-x-2 gap-y-1">
              <VerificationSubject
                name={item.displayName}
                isOrganization={Boolean(item.organizationId)}
              />
              <VerificationStatusBadge status={item.verification.status} />
            </div>
            <span className="text-sm text-neutral-600">
              Enviada em {formatDate(item.verification.createdAt)}
            </span>
          </header>
          <ReviewSection icon={ClipboardList} title="Dados no momento do envio">
            {isEmptySnapshot(item.profile) ? (
              <p className="text-sm text-neutral-600">
                {item.organizationId
                  ? "A ONG não tinha dados de perfil preenchidos quando enviou a solicitação."
                  : "A pessoa não tinha preenchido os dados pessoais do perfil (CPF, nascimento, endereço) quando enviou a solicitação. Compare os documentos com o nome da conta acima."}
              </p>
            ) : (
              <ProfileSnapshot profile={item.profile} />
            )}
          </ReviewSection>
          {item.documents.length > 0 ? (
            <ReviewSection icon={FileText} title="Documentos">
              <ul className="flex flex-col gap-2">
                {item.documents.map((document, index) => (
                  <li key={document.url}>
                    <DocumentPreview
                      url={document.url}
                      label={`Documento ${index + 1}`}
                      filename={document.filename}
                      byteSize={document.byteSize}
                    />
                  </li>
                ))}
              </ul>
            </ReviewSection>
          ) : null}
          {item.verification.evidence.notes ? (
            <ReviewSection icon={StickyNote} title="Observações do solicitante">
              <p className="text-sm whitespace-pre-wrap">
                {item.verification.evidence.notes}
              </p>
            </ReviewSection>
          ) : null}
          {item.verification.reason ? (
            <ReviewSection icon={MessageSquareText} title="Último parecer">
              <p className="rounded-xl bg-secondary p-3 text-sm whitespace-pre-wrap">
                {item.verification.reason}
              </p>
            </ReviewSection>
          ) : null}
          {isOpen ? (
            <ReviewSection icon={Gavel} title="Decisão">
              <Textarea
                id="verification-reason"
                label="Parecer"
                value={reason}
                minLength={5}
                maxLength={2000}
                onChange={(event) => setReason(event.target.value)}
              />
              <FormError id="verification-review-error">{error}</FormError>
              <div className="flex flex-col gap-2">
                <Button
                  loading={review.isPending}
                  onClick={() => void decide("approved")}
                >
                  Aprovar
                </Button>
                {item.verification.status === "submitted" ? (
                  <Button
                    variant="outline"
                    disabled={review.isPending}
                    onClick={() => void decide("under_review")}
                  >
                    Marcar como em análise
                  </Button>
                ) : null}
                <Button
                  variant="danger-ghost"
                  disabled={review.isPending}
                  onClick={() => void decide("rejected")}
                >
                  Recusar
                </Button>
              </div>
            </ReviewSection>
          ) : null}
        </>
      ) : null}
    </div>
  );
}

type ReviewSectionProps = {
  icon: LucideIcon;
  title: string;
  children: ReactNode;
};

function ReviewSection({ icon: Icon, title, children }: ReviewSectionProps) {
  return (
    <section className="flex flex-col gap-3 border-t border-border-light pt-5">
      <h3 className="flex items-center gap-2 text-base font-bold">
        <Icon aria-hidden className="size-5 text-accent-tertiary" />
        {title}
      </h3>
      {children}
    </section>
  );
}
