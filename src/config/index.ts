export const mongodbUri =
  process.env.MONGODB_URI || "mongodb://127.0.0.1:27017/mydatabase";

export const jwtSecret = process.env.JWT_SECRET || "secret";
