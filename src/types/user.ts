export type UserRole = "admin" | "user";

export type PublicUser = {
  id: string;
  username: string;
  email: string;
  role: UserRole;
};

export type Account = {
  _id: string;
  username: string;
  email?: string;
  role: UserRole;
};
