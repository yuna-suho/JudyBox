import { NextResponse } from "next/server";
import { connectDb } from "./db";

type Failed = { ok: false; status: number; message: string };
type Succeeded = { ok: true; status?: number };

export async function ready() {
  await connectDb();
}

export function apiResult<T extends Succeeded>(
  result: T | Failed,
  extra: { body?: unknown } = {},
) {
  if (!result.ok) {
    return NextResponse.json(
      { message: result.message },
      { status: result.status },
    );
  }
  return NextResponse.json(extra.body ?? result, {
    status: result.status || 200,
  });
}

export function denied(auth: { message: string; status: number }) {
  return NextResponse.json({ message: auth.message }, { status: auth.status });
}
