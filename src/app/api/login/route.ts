import { NextResponse } from "next/server";
import { publicUser } from "@/lib/auth";
import { ready } from "@/lib/http";
import { COOKIE_NAME, cookieOptions, signSession } from "@/lib/token";
import { rememberLoginIp } from "@/features/ips";
import { viewerFrom } from "@/features/trackers";
import { loginAccount } from "@/features/users";

export const dynamic = "force-dynamic";
export const runtime = "nodejs";

function rememberFrom(body: unknown) {
  return Boolean(
    body &&
      typeof body === "object" &&
      "remember" in body &&
      body.remember === true,
  );
}

export async function POST(request: Request) {
  await ready();
  const body: unknown = await request.json().catch(() => ({}));
  const result = await loginAccount(body);
  if (!result.ok) {
    return NextResponse.json(
      { message: result.message },
      { status: result.status },
    );
  }

  await rememberLoginIp(viewerFrom(request).ip, result.user);

  const response = NextResponse.json({
    message: "Login successful",
    user: publicUser(result.user),
  });
  response.cookies.set(
    COOKIE_NAME,
    await signSession(result.user),
    cookieOptions(rememberFrom(body)),
  );
  return response;
}
