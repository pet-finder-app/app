import { BackendShell } from "@/components/backend/backend-shell";
import { ChatThread } from "@/components/backend/chat-thread";
import { ConversationHeader } from "@/components/backend/conversation-header";
import { internalBackHref } from "@/components/backend/internal-back-href";
import { ReportButton } from "@/components/community/report-button";
import { getCurrentUser } from "@/lib/backend/server";

export default async function Page({
  params,
  searchParams,
}: {
  params: Promise<{ id: string }>;
  searchParams: Promise<{ from?: string | string[] }>;
}) {
  const { id } = await params;
  const { from } = await searchParams;
  const user = await getCurrentUser();
  return (
    <BackendShell
      hasNavigation={false}
      backHref={internalBackHref(from, "/adopter/conversations")}
    >
      <ConversationHeader conversationId={id} />
      <div className="flex justify-end">
        <ReportButton targetType="conversation" targetId={id} />
      </div>
      <ChatThread id={id} userId={user.id} />
    </BackendShell>
  );
}
