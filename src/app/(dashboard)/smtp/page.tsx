import { redirect } from "next/navigation";

export default function SmtpRedirectPage() {
  redirect("/email/accounts");
}
