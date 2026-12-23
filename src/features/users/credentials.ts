import type { UserRole } from "@/types";
import { asMongoError } from "@/lib/mongo";
import { fail, isEmail } from "@/lib/result";
import User from "@/models/User";

export type AccountInput = {
  username?: unknown;
  email?: unknown;
  password?: unknown;
  role?: unknown;
};

export function asRecord(value: unknown): AccountInput {
  if (!value || typeof value !== "object" || Array.isArray(value)) {
    return {};
  }
  return value as AccountInput;
}

export function readEmail(body: AccountInput = {}) {
  return typeof body.email === "string" ? body.email.trim().toLowerCase() : "";
}

export function readRole(body: AccountInput = {}): UserRole | "" {
  return body.role === "admin" || body.role === "user" ? body.role : "";
}

export function duplicateMessage(error: ReturnType<typeof asMongoError>) {
  if (error.keyPattern?.email || error.keyValue?.email) {
    return "Email already exists";
  }
  return "Username already exists";
}

export function readCredentials(body: AccountInput = {}) {
  const username =
    typeof body.username === "string" ? body.username.trim() : "";
  const password = typeof body.password === "string" ? body.password : "";
  return { username, password };
}

export async function otherAdmins(userId: unknown) {
  return User.countDocuments({ role: "admin", _id: { $ne: userId } });
}

export async function createAccount(body: unknown, role: UserRole) {
  const input = asRecord(body);
  const { username, password } = readCredentials(input);
  const email = readEmail(input);
  if (!username || !password) {
    return fail(400, "Username and password are required");
  }
  if (email && !isEmail(email)) {
    return fail(400, "Email is invalid");
  }

  const existingName = await User.findOne({ username });
  if (existingName) {
    return fail(409, "Username already exists");
  }
  if (email) {
    const existingEmail = await User.findOne({ email });
    if (existingEmail) {
      return fail(409, "Email already exists");
    }
  }

  try {
    const user = await User.create(
      email ? { username, email, password, role } : { username, password, role },
    );
    return { ok: true as const, user };
  } catch (error) {
    const mongoError = asMongoError(error);
    if (mongoError.code === 11000) {
      return fail(409, duplicateMessage(mongoError));
    }
    console.error(error);
    return fail(500, "Could not create account");
  }
}
