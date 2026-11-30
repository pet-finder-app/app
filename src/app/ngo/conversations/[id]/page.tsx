import { BackendShell } from "@/components/backend/backend-shell";
import { ChatThread } from "@/components/backend/chat-thread";
import { ConversationHeader } from "@/components/backend/conversation-header";
import { internalBackHref } from "@/components/backend/internal-back-href";
import { ReportButton } from "@/components/community/report-button";
import { getCurrentOrganization, getCurrentUser } from "@/lib/backend/server";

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
  const organization = await getCurrentOrganization();
  return (
    <BackendShell
      hasNavigation={false}
      backHref={internalBackHref(from, "/ngo/messages")}
    >
      <ConversationHeader
        conversationId={id}
        organizationId={organization?.id}
      />
      <div className="flex justify-end">
        <ReportButton targetType="conversation" targetId={id} />
      </div>
      <ChatThread id={id} userId={user.id} organizationId={organization?.id} />
    </BackendShell>
  );
}
