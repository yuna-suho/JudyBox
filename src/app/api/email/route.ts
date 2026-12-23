import { NextResponse } from "next/server";
import { requireUser } from "@/lib/auth";
import { denied, ready } from "@/lib/http";
import { saveDraft, sendEmail } from "@/features/email/mail/compose";

export const dynamic = "force-dynamic";
export const runtime = "nodejs";

function textField(form: FormData, name: string) {
  const value = form.get(name);
  return typeof value === "string" ? value : "";
}

async function readEmail(request: Request) {
  const type = request.headers.get("content-type") || "";
  if (!type.includes("multipart/form-data")) {
    return {
      body: await request.json().catch(() => ({})),
      files: [] as File[],
    };
  }
  const form = await request.formData().catch(() => null);
  if (!form) {
    return null;
  }
  return {
    body: {
      smtpId: textField(form, "smtpId"),
      accountId: textField(form, "accountId"),
      draftId: textField(form, "draftId"),
      to: textField(form, "to"),
      subject: textField(form, "subject"),
      html: textField(form, "html"),
      draft: textField(form, "draft") === "1",
    },
    files: form
      .getAll("attachment")
      .filter((item): item is File => item instanceof File),
  };
}

export async function POST(request: Request) {
  await ready();
  const auth = await requireUser();
  if (!auth.user) {
    return denied(auth);
  }
  const email = await readEmail(request);
  if (!email) {
    return NextResponse.json(
      { message: "Could not read the attachments" },
      { status: 400 },
    );
  }
  const { body, files } = email;
  const draft =
    body &&
    typeof body === "object" &&
    "draft" in body &&
    (body as { draft?: unknown }).draft === true;
  const result = draft
    ? await saveDraft(body, auth.user, files)
    : await sendEmail(body, auth.user, files);
  if (!result.ok) {
    return NextResponse.json(
      { message: result.message },
      { status: result.status },
    );
  }
  if (draft && "id" in result) {
    return NextResponse.json({ message: "Draft saved", id: result.id });
  }
  return NextResponse.json({ message: "Email sent" });
}
