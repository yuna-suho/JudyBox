import { redirect } from "next/navigation";

export default function SenderRedirectPage() {
  redirect("/email/accounts");
}
