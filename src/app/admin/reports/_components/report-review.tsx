"use client";
import { formatDate } from "@/components/backend/labels";
import { QueryStatus } from "@/components/backend/query-status";
import {
  Button,
  FormError,
  LoadingState,
  Textarea,
  TextLink,
} from "@/components/ui";
import { ApiError } from "@/lib/api/client";
import { apiMutations } from "@/lib/api/mutations";
import { reportOptions } from "@/lib/api/queries";
import { useMutation, useQuery } from "@tanstack/react-query";
import {
  Flag,
  Gavel,
  Link2,
  MessageSquareText,
  type LucideIcon,
} from "lucide-react";
import { useState, type ReactNode } from "react";
import { ReportBadges } from "./report-badges";
import {
  isOpenReport,
  REPORT_CATEGORY_LABELS,
  reportSubjects,
} from "./report-labels";

type ReportAction = "investigating" | "resolved" | "dismissed";
type ReportReviewProps = {
  id: string;
  /** From the queue row; Go's report detail carries only the reporter ID. */
  reporterName?: string;
};

/** Portuguese explanation for Go's refusal of a report change. */
function actionErrorMessage(failure: unknown): string {
  // Go finds no open report to change once it has been closed.
  if (
    failure instanceof ApiError &&
    (failure.status === 404 || failure.status === 409)
  ) {
    return "Esta denúncia já foi encerrada. Atualize a página para ver a situação atual.";
  }
  return failure instanceof Error && failure.message
    ? failure.message
    : "Não foi possível atualizar a denúncia.";
}

export function ReportReview({ id, reporterName }: ReportReviewProps) {
  const query = useQuery(reportOptions(id));
  const update = useMutation(apiMutations.updateReport());
  const [resolution, setResolution] = useState("");
  const [error, setError] = useState<string | null>(null);
  const item = query.data;

  async function act(status: ReportAction) {
    if (update.isPending) return;
    setError(null);
    const text = resolution.trim();
    if (status !== "investigating" && text.length < 5) {
      setError("Explique o encerramento com pelo menos 5 caracteres.");
      return;
    }
    try {
      await update.mutateAsync({
        id,
        status,
        resolution: status === "investigating" ? undefined : text,
      });
      if (status !== "investigating") setResolution("");
      await query.refetch();
    } catch (failure: unknown) {
      setError(actionErrorMessage(failure));
    }
  }

  return (
    <div className="flex flex-col gap-6">
      <QueryStatus query={query} hasPendingText={false} />
      {query.isPending ? (
        <LoadingState label="Carregando denúncia..." className="min-h-64" />
      ) : null}
      {item ? (
        <>
          <header className="flex flex-col gap-1">
            <div className="flex flex-wrap items-center gap-x-2 gap-y-1">
              <span className="font-bold">
                {REPORT_CATEGORY_LABELS[item.category] ?? item.category}
              </span>
              <ReportBadges status={item.status} priority={item.priority} />
            </div>
            <span className="text-sm text-neutral-600">
              {reporterName ? `Enviada por ${reporterName} em ` : "Enviada em "}
              {formatDate(item.createdAt)}
            </span>
          </header>
          <ReviewSection icon={Flag} title="Relato">
            <p className="text-sm whitespace-pre-wrap">{item.description}</p>
          </ReviewSection>
          <ReviewSection icon={Link2} title="Conteúdo denunciado">
            <ul className="flex flex-col gap-1 text-sm">
              {reportSubjects(item).map((subject) => (
                <li key={subject.key}>
                  {subject.href ? (
                    <TextLink href={subject.href}>{subject.label}</TextLink>
                  ) : (
                    <>
                      {subject.label}{" "}
                      <span className="text-neutral-600">
                        (registro privado do processo de adoção)
                      </span>
                    </>
                  )}
                </li>
              ))}
            </ul>
          </ReviewSection>
          {item.resolution ? (
            <ReviewSection icon={MessageSquareText} title="Encerramento">
              <p className="rounded-xl bg-secondary p-3 text-sm whitespace-pre-wrap">
                {item.resolution}
              </p>
              {item.resolvedAt ? (
                <span className="text-sm text-neutral-600">
                  Encerrada em {formatDate(item.resolvedAt)}
                </span>
              ) : null}
            </ReviewSection>
          ) : null}
          {isOpenReport(item.status) ? (
            <ReviewSection icon={Gavel} title="Decisão">
              {item.status !== "investigating" ? (
                <Button
                  variant="outline"
                  disabled={update.isPending}
                  onClick={() => void act("investigating")}
                >
                  Iniciar investigação
                </Button>
              ) : null}
              <Textarea
                id="report-resolution"
                label="Parecer de encerramento"
                value={resolution}
                minLength={5}
                maxLength={3000}
                onChange={(event) => setResolution(event.target.value)}
              />
              <FormError id="report-review-error">{error}</FormError>
              <div className="flex flex-col gap-2">
                <Button
                  loading={update.isPending}
                  onClick={() => void act("resolved")}
                >
                  Resolver
                </Button>
                <Button
                  variant="danger-ghost"
                  disabled={update.isPending}
                  onClick={() => void act("dismissed")}
                >
                  Descartar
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
