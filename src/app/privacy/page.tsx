import { redirect } from "next/navigation";

/** The privacy policy is published together with the terms of use. */
export default function PrivacyPage() {
  redirect("/terms#privacidade");
}
