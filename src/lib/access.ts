export type AccessUser = {
  _id: unknown;
  role?: string | null;
};

function ownerId(owner: unknown) {
  if (!owner) {
    return "";
  }
  if (typeof owner === "object" && "_id" in owner) {
    return String(owner._id);
  }
  return String(owner);
}

export function ownerName(owner: unknown) {
  if (!owner || typeof owner !== "object" || !("username" in owner)) {
    return "";
  }
  return typeof owner.username === "string" ? owner.username : "";
}

export function ownsRecord(owner: unknown, user: AccessUser) {
  if (user.role === "admin") {
    return true;
  }
  const id = ownerId(owner);
  return id.length > 0 && id === String(user._id);
}
