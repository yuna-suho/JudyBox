import { NextResponse } from "next/server";
import { requireUser } from "@/lib/auth";
import { denied, ready } from "@/lib/http";
import { readAttachment } from "@/features/email/mail/inbox";

export const dynamic = "force-dynamic";
export const runtime = "nodejs";

type AttachmentContext = {
  params: Promise<{ id: string; uid: string; index: string }>;
};

function contentDisposition(filename: string) {
  const fallback = filename.replace(/[^\x20-\x7e]/g, "_").replace(/["\\]/g, "_");
  return `attachment; filename="${fallback || "attachment"}"; filename*=UTF-8''${encodeURIComponent(filename)}`;
}

export async function GET(request: Request, { params }: AttachmentContext) {
  await ready();
  const auth = await requireUser();
  if (!auth.user) {
    return denied(auth);
  }
  const { id, uid, index } = await params;
  const url = new URL(request.url);
  const result = await readAttachment(
    id,
    uid,
    index,
    auth.user,
    url.searchParams.get("mailbox") || "INBOX",
  );
  if (!result.ok) {
    return NextResponse.json(
      { message: result.message },
      { status: result.status },
    );
  }
  return new NextResponse(new Uint8Array(result.content), {
    headers: {
      "Content-Type": result.contentType,
      "Content-Disposition": contentDisposition(result.filename),
      "Cache-Control": "no-store",
    },
  });
}
