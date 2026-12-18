import { NextResponse } from "next/server";
import { publicUser } from "@/lib/auth";
import { ready } from "@/lib/http";
import { COOKIE_NAME, cookieOptions, signSession } from "@/lib/token";
import { registerAccount } from "@/features/users";

export const dynamic = "force-dynamic";
export const runtime = "nodejs";

export async function POST(request: Request) {
  await ready();
  const body: unknown = await request.json().catch(() => ({}));
  const result = await registerAccount(body);
  if (!result.ok) {
    return NextResponse.json(
      { message: result.message },
      { status: result.status },
    );
  }

  const response = NextResponse.json(
    {
      message: "Account created",
      user: publicUser(result.user),
    },
    { status: 201 },
  );
  response.cookies.set(
    COOKIE_NAME,
    await signSession(result.user),
    cookieOptions(true),
  );
  return response;
}
