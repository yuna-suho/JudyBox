import { SignJWT, jwtVerify } from "jose";
import { jwtSecret } from "@/config";
import type { UserRole } from "@/types";

export const COOKIE_NAME = "judybox";

const secret = new TextEncoder().encode(jwtSecret);

type SessionUser = {
  _id: unknown;
  username: string;
  role?: UserRole | null;
};

export type SessionPayload = {
  id: string;
  username: string;
  role: UserRole;
};

export async function signSession(user: SessionUser) {
  return new SignJWT({
    id: String(user._id),
    username: user.username,
    role: user.role || "user",
  })
    .setProtectedHeader({ alg: "HS256" })
    .setIssuedAt()
    .setExpirationTime("1h")
    .sign(secret);
}

export async function verifySession(token: string): Promise<SessionPayload> {
  const { payload } = await jwtVerify(token, secret);
  if (typeof payload.id !== "string") {
    throw new Error("Invalid session");
  }
  return {
    id: payload.id,
    username: typeof payload.username === "string" ? payload.username : "",
    role: payload.role === "admin" ? "admin" : "user",
  };
}

export function cookieOptions(remember: boolean) {
  return {
    httpOnly: true,
    sameSite: "lax" as const,
    secure: process.env.NODE_ENV === "production",
    path: "/",
    ...(remember ? { maxAge: 60 * 60 } : {}),
  };
}
