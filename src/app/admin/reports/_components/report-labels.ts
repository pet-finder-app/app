import type { BadgeTone } from "@/components/ui";

export const REPORT_CATEGORY_LABELS: Record<string, string> = {
  payment_request: "Pedido de pagamento",
  fraud: "Fraude",
  harassment: "Assédio",
  inappropriate_content: "Conteúdo impróprio",
  off_platform_contact: "Contato fora da plataforma",
  animal_welfare: "Bem-estar animal",
  other: "Outro motivo",
};

export const REPORT_STATUS_LABELS: Record<string, string> = {
  open: "Aberta",
  triaged: "Triada",
  investigating: "Em investigação",
  resolved: "Resolvida",
  dismissed: "Descartada",
};

export const REPORT_STATUS_TONES: Record<string, BadgeTone> = {
  open: "warning",
  triaged: "warning",
  investigating: "info",
  resolved: "success",
  dismissed: "neutral",
};

export const REPORT_PRIORITY_LABELS: Record<string, string> = {
  low: "Prioridade baixa",
  normal: "Prioridade normal",
  high: "Prioridade alta",
  urgent: "Urgente",
};

/** Statuses Go still accepts changes for. */
export function isOpenReport(status: string): boolean {
  return status !== "resolved" && status !== "dismissed";
}

type ReportSubjectIds = {
  postId: string | null;
  animalId: string | null;
  organizationId: string | null;
  applicationId: string | null;
  conversationId: string | null;
  messageId: string | null;
};

export type ReportSubjectKind =
  | "post"
  | "message"
  | "conversation"
  | "application"
  | "animal"
  | "organization";

export type ReportSubject = {
  key: string;
  kind: ReportSubjectKind;
  /** Go id of the subject. */
  id: string;
  label: string;
  /** Public page of the subject; private workflow records have none for admins. */
  href: string | null;
};

/** What a report concerns, most specific first, as Go records it. */
export function reportSubjects(report: ReportSubjectIds): ReportSubject[] {
  const subjects: (ReportSubject | null)[] = [
    report.postId
      ? {
          key: `post-${report.postId}`,
          kind: "post",
          id: report.postId,
          label: "Publicação",
          href: `/feed/posts/${encodeURIComponent(report.postId)}`,
        }
      : null,
    report.messageId
      ? {
          key: `message-${report.messageId}`,
          kind: "message",
          id: report.messageId,
          label: "Mensagem",
          href: null,
        }
      : null,
    report.conversationId
      ? {
          key: `conversation-${report.conversationId}`,
          kind: "conversation",
          id: report.conversationId,
          label: "Conversa",
          href: null,
        }
      : null,
    report.applicationId
      ? {
          key: `application-${report.applicationId}`,
          kind: "application",
          id: report.applicationId,
          label: "Pedido de adoção",
          href: null,
        }
      : null,
    report.animalId
      ? {
          key: `animal-${report.animalId}`,
          kind: "animal",
          id: report.animalId,
          label: "Animal",
          href: `/pets/${encodeURIComponent(report.animalId)}`,
        }
      : null,
    report.organizationId
      ? {
          key: `organization-${report.organizationId}`,
          kind: "organization",
          id: report.organizationId,
          label: "ONG",
          href: `/organizations/${encodeURIComponent(report.organizationId)}`,
        }
      : null,
  ];
  return subjects.filter(
    (subject): subject is ReportSubject => subject !== null,
  );
}
