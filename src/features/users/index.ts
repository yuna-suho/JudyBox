import bcrypt from "bcryptjs";
import type { UserRole } from "@/types";
import { asMongoError } from "@/lib/mongo";
import User from "@/models/User";

type AccountInput = {
  username?: unknown;
  email?: unknown;
  password?: unknown;
  role?: unknown;
};

type Failure = { ok: false; status: number; message: string };

function asRecord(value: unknown): AccountInput {
  if (!value || typeof value !== "object" || Array.isArray(value)) {
    return {};
  }
  return value as AccountInput;
}

function readEmail(body: AccountInput = {}) {
  return typeof body.email === "string" ? body.email.trim().toLowerCase() : "";
}

function readRole(body: AccountInput = {}): UserRole | "" {
  return body.role === "admin" || body.role === "user" ? body.role : "";
}

function isEmail(email: string) {
  return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email);
}

function duplicateMessage(error: ReturnType<typeof asMongoError>) {
  if (error.keyPattern?.email || error.keyValue?.email) {
    return "Email already exists";
  }
  return "Username already exists";
}

function readCredentials(body: AccountInput = {}) {
  const username =
    typeof body.username === "string" ? body.username.trim() : "";
  const password = typeof body.password === "string" ? body.password : "";
  return { username, password };
}

function fail(status: number, message: string): Failure {
  return { ok: false, status, message };
}

async function otherAdmins(userId: unknown) {
  return User.countDocuments({ role: "admin", _id: { $ne: userId } });
}

async function createAccount(body: unknown, role: UserRole) {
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

export async function loginAccount(body: unknown) {
  const { username, password } = readCredentials(asRecord(body));
  if (!username || !password) {
    return fail(400, "Username and password are required");
  }

  const user = await User.findOne({ username }).select("+password");
  if (!user || !user.password) {
    return fail(401, "Invalid username or password");
  }

  let matches = false;
  try {
    matches = await bcrypt.compare(password, user.password);
  } catch {
    matches = false;
  }
  if (!matches) {
    return fail(401, "Invalid username or password");
  }
  return { ok: true as const, user };
}

export async function registerAccount(body: unknown) {
  const count = await User.countDocuments();
  return createAccount(body, count === 0 ? "admin" : "user");
}

export async function listAccounts() {
  const users = await User.find();
  return users.map((user) => user.toJSON());
}

export async function addAccount(body: unknown) {
  const input = asRecord(body);
  const role = readRole(input);
  if (input.role !== undefined && input.role !== "" && !role) {
    return fail(400, "Role is invalid");
  }
  const result = await createAccount(body, role || "user");
  if (!result.ok) {
    return result;
  }
  return { ok: true as const, user: result.user.toJSON() };
}

export async function editAccount(id: string, body: unknown) {
  const input = asRecord(body);
  const username =
    typeof input.username === "string" ? input.username.trim() : "";
  const email = readEmail(input);
  const role = readRole(input);
  if (!username) {
    return fail(400, "Username is required");
  }
  if (email && !isEmail(email)) {
    return fail(400, "Email is invalid");
  }
  if (input.role !== undefined && input.role !== "" && !role) {
    return fail(400, "Role is invalid");
  }

  try {
    const existing = await User.findById(id);
    if (!existing) {
      return fail(404, "User not found");
    }
    if (
      existing.role === "admin" &&
      role === "user" &&
      (await otherAdmins(existing._id)) === 0
    ) {
      return fail(400, "At least one admin is required");
    }

    const fields = role ? { username, role } : { username };
    const update = email
      ? { $set: { ...fields, email } }
      : { $set: fields, $unset: { email: 1 } };
    const user = await User.findByIdAndUpdate(id, update, {
      new: true,
      runValidators: true,
    });
    if (!user) {
      return fail(404, "User not found");
    }
    return { ok: true as const, user: user.toJSON() };
  } catch (error) {
    const mongoError = asMongoError(error);
    if (mongoError.code === 11000) {
      return fail(409, duplicateMessage(mongoError));
    }
    if (mongoError.name === "CastError") {
      return fail(404, "User not found");
    }
    console.error(error);
    return fail(500, "Could not update user");
  }
}

export async function removeAccount(id: string, actorId: unknown) {
  try {
    if (String(id) === String(actorId)) {
      return fail(400, "You cannot delete your own account");
    }
    const user = await User.findById(id);
    if (!user) {
      return fail(404, "User not found");
    }
    if (user.role === "admin" && (await otherAdmins(user._id)) === 0) {
      return fail(400, "At least one admin is required");
    }
    await user.deleteOne();
    return { ok: true as const };
  } catch (error) {
    const mongoError = asMongoError(error);
    if (mongoError.name === "CastError") {
      return fail(404, "User not found");
    }
    console.error(error);
    return fail(500, "Could not delete user");
  }
}
