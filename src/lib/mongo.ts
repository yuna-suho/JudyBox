export type MongoLikeError = {
  code?: number;
  name?: string;
  keyPattern?: Record<string, unknown>;
  keyValue?: Record<string, unknown>;
};

export function asMongoError(error: unknown): MongoLikeError {
  if (!error || typeof error !== "object") {
    return {};
  }
  return error as MongoLikeError;
}
