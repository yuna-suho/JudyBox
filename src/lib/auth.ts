import { cookies } from "next/headers";
import type { PublicUser } from "@/types";
import { connectDb } from "./db";
import User, { type UserDocument } from "@/models/User";
import { COOKIE_NAME, verifySession } from "./token";

type SessionSource = {
  _id: unknown;
  username: string;
  email?: string | null;
  role?: PublicUser["role"] | null;
};

export function publicUser(user: SessionSource): PublicUser {
  return {
    id: String(user._id),
    username: user.username,
    email: user.email || "",
    role: user.role || "user",
  };
}

export type AuthFailure = {
  user: null;
  status: number;
  message: string;
};

export type AuthSuccess = {
  user: UserDocument;
};

export type AuthResult = AuthSuccess | AuthFailure;

export async function currentUser() {
  const jar = await cookies();
  const token = jar.get(COOKIE_NAME)?.value;
  if (!token) {
    return null;
  }
  try {
    const payload = await verifySession(token);
    await connectDb();
    return await User.findById(payload.id);
  } catch {
    return null;
  }
}

export async function requireUser(): Promise<AuthResult> {
  const user = await currentUser();
  if (!user) {
    return { user: null, status: 401, message: "Login required" };
  }
  return { user };
}

export async function requireAdmin(): Promise<AuthResult> {
  const result = await requireUser();
  if (!result.user) {
    return result;
  }
  if (result.user.role !== "admin") {
    return { user: null, status: 403, message: "Admin access required" };
  }
  return result;
}
