import mongoose from "mongoose";
import { mongodbUri } from "@/config";
import User from "@/models/User";

type DbState = { promise: Promise<void> | null };

const globalForDb = globalThis as typeof globalThis & {
  __judyboxDb?: DbState;
};

const state: DbState = globalForDb.__judyboxDb ?? { promise: null };
globalForDb.__judyboxDb = state;

export async function connectDb() {
  if (mongoose.connection.readyState === 1) {
    return;
  }
  if (!state.promise) {
    state.promise = mongoose
      .connect(mongodbUri)
      .then(async () => {
        await User.ensureAdmin();
      })
      .catch((error: unknown) => {
        state.promise = null;
        throw error;
      });
  }
  await state.promise;
}
