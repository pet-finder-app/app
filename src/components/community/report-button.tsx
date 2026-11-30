"use client";
import {
  BottomSheet,
  Button,
  FormError,
  Textarea,
  type BottomSheetHandle,
} from "@/components/ui";
import { apiMutations } from "@/lib/api/mutations";
import type { ReportTargetType } from "@/lib/report";
import { useMutation } from "@tanstack/react-query";
import { Flag } from "lucide-react";
import { useRef, useState, type FormEvent } from "react";

const SUBJECT_LABELS: Record<ReportTargetType, string> = {
  pet: "este animal",
  post: "esta publicação",
  organization: "esta ONG",
  conversation: "esta conversa",
};

type ReportButtonProps = {
  targetType: ReportTargetType;
  targetId: string;
};

/** Opens a sheet to report a subject to the platform moderators. */
export function ReportButton({ targetType, targetId }: ReportButtonProps) {
  const sheet = useRef<BottomSheetHandle>(null);
  const report = useMutation(apiMutations.report());
  const [isOpen, setIsOpen] = useState(false);
  const [reason, setReason] = useState("");
  const id = `report-${targetType}-${targetId}`;
  const subject = SUBJECT_LABELS[targetType];

  function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (report.isPending || report.isSuccess) return;
    report.mutate(
      { targetType, targetId, reason },
      { onSuccess: () => setReason("") },
    );
  }

  return (
    <>
      <Button
        variant="danger-ghost"
        size="sm"
        icon={Flag}
        aria-haspopup="dialog"
        onClick={() => {
          report.reset();
          setIsOpen(true);
        }}
        className="self-start"
      >
        Denunciar
      </Button>
      {isOpen ? (
        <BottomSheet
          ref={sheet}
          title={`Denunciar ${subject}`}
          isBusy={report.isPending}
          onClose={() => setIsOpen(false)}
        >
          {report.isSuccess ? (
            <div role="status" className="flex flex-col gap-3">
              <p>
                Sua denúncia foi registrada e será analisada pela equipe do
                Petfinder. Obrigado por avisar.
              </p>
              <Button onClick={() => sheet.current?.close()}>Concluir</Button>
            </div>
          ) : (
            <form onSubmit={handleSubmit} className="flex flex-col gap-4">
              <Textarea
                id={`${id}-reason`}
                label={`O que há de errado com ${subject}?`}
                value={reason}
                onChange={(event) => setReason(event.target.value)}
                required
                minLength={10}
                maxLength={2000}
                hint="Descreva o problema em pelo menos 10 caracteres."
                errorId={`${id}-error`}
                invalid={Boolean(report.error)}
              />
              <FormError id={`${id}-error`}>{report.error?.message}</FormError>
              <Button
                type="submit"
                loading={report.isPending}
                loadingLabel="Enviando…"
                disabled={reason.trim().length < 10}
              >
                Enviar denúncia
              </Button>
            </form>
          )}
        </BottomSheet>
      ) : null}
    </>
  );
}
