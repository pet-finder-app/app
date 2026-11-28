import { getCurrentUser, isPlatformAdmin } from "@/lib/backend/server";
import { notFound, redirect } from "next/navigation";
import {
  loadVerificationQueueParams,
  serializeVerificationQueueParams,
} from "../_components/search-params";

/** Older links open the review sheet over the queue. */
export default async function Page({
  params,
  searchParams,
}: PageProps<"/admin/verifications/[id]">) {
  const user = await getCurrentUser();
  if (!isPlatformAdmin(user)) notFound();
  const { id } = await params;
  const queueParams = await loadVerificationQueueParams(searchParams);
  redirect(
    serializeVerificationQueueParams("/admin/verifications", {
      ...queueParams,
      review: id,
    }),
  );
}
