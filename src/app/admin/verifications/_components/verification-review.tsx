"use client";
import {
  documentHref,
  formatDate,
  SUBMISSION_STATUS_LABELS,
} from "@/components/backend/labels";
import { QueryStatus } from "@/components/backend/query-status";
import { Button, FormError, Textarea } from "@/components/ui";
import { apiMutations } from "@/lib/api/mutations";
import { verificationReviewOptions } from "@/lib/api/queries";
import { useMutation, useQuery } from "@tanstack/react-query";
import {
  ClipboardList,
  FileText,
  MessageSquareText,
  StickyNote,
} from "lucide-react";
import { useState } from "react";
import { isEmptySnapshot, ProfileSnapshot } from "./profile-snapshot";

type Decision = "under_review" | "approved" | "rejected";
type VerificationReviewProps = { id: string };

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
      setError(
        failure instanceof Error && failure.message
          ? failure.message
          : "Não foi possível registrar a decisão.",
      );
    }
  }

  return (
    <>
      <QueryStatus query={query} />
      {item ? (
        <>
          <p>
            {item.organizationId ? "Organização" : "Pessoa"} ·{" "}
            {SUBMISSION_STATUS_LABELS[item.verification.status] ??
              item.verification.status}{" "}
            · enviada em {formatDate(item.verification.createdAt)}
          </p>
          {item.verification.evidence.notes ? (
            <p className="flex items-start gap-2">
              <StickyNote
                aria-hidden
                className="mt-0.5 size-5 shrink-0 text-accent-tertiary"
              />
              <span>Observações: {item.verification.evidence.notes}</span>
            </p>
          ) : null}
          {item.verification.evidence.documents.length > 0 ? (
            <>
              <h2 className="flex items-center gap-2 text-lg font-bold">
                <FileText aria-hidden className="size-5 text-accent-tertiary" />
                Documentos
              </h2>
              <ul className="flex flex-col gap-1">
                {item.verification.evidence.documents.map((url, index) => (
                  <li key={url}>
                    <a
                      href={documentHref(url)}
                      className="inline-flex items-center gap-2 underline"
                    >
                      <FileText aria-hidden className="size-4 shrink-0" />
                      Documento {index + 1}
                    </a>
                  </li>
                ))}
              </ul>
            </>
          ) : null}
          {isEmptySnapshot(item.profile) ? null : (
            <>
              <h2 className="flex items-center gap-2 text-lg font-bold">
                <ClipboardList
                  aria-hidden
                  className="size-5 text-accent-tertiary"
                />
                Dados no momento do envio
              </h2>
              <ProfileSnapshot profile={item.profile} />
            </>
          )}
          {item.verification.reason ? (
            <p className="flex items-start gap-2">
              <MessageSquareText
                aria-hidden
                className="mt-0.5 size-5 shrink-0 text-accent-tertiary"
              />
              <span>Último parecer: {item.verification.reason}</span>
            </p>
          ) : null}
          {isOpen ? (
            <div className="flex flex-col gap-3">
              <Textarea
                id="verification-reason"
                label="Parecer"
                value={reason}
                minLength={5}
                maxLength={2000}
                onChange={(event) => setReason(event.target.value)}
              />
              <FormError id="verification-review-error">{error}</FormError>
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
          ) : null}
        </>
      ) : null}
    </>
  );
}
