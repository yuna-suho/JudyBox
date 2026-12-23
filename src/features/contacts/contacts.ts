import { Types } from "mongoose";
import type { ContactRow } from "@/types";
import type { AccessUser } from "@/lib/access";
import { asMongoError } from "@/lib/mongo";
import { asRecord, fail, isEmail, readText } from "@/lib/result";
import Contact, { type ContactDocument } from "@/models/Contact";
import { iso } from "@/features/trackers/viewer";

const NAME_LIMIT = 120;

function present(contact: ContactDocument): ContactRow {
  return {
    _id: String(contact._id),
    name: contact.name,
    email: contact.email,
    createdAt: iso(contact.createdAt),
    updatedAt: iso(contact.updatedAt),
  };
}

function readInput(body: unknown) {
  const input = asRecord(body);
  const name = readText(input.name);
  const email = readText(input.email).toLowerCase();
  if (!name) {
    return fail(400, "Name is required");
  }
  if (name.length > NAME_LIMIT) {
    return fail(400, "Name is too long");
  }
  if (!email) {
    return fail(400, "Email is required");
  }
  if (!isEmail(email)) {
    return fail(400, "Email is invalid");
  }
  return { ok: true as const, name, email };
}

function writeError(error: unknown, fallback: string) {
  const mongoError = asMongoError(error);
  if (mongoError.code === 11000) {
    return fail(409, "This email is already in the address book");
  }
  if (mongoError.name === "CastError") {
    return fail(404, "Contact not found");
  }
  console.error(error);
  return fail(500, fallback);
}

async function ownedContact(id: string, user: AccessUser) {
  try {
    return await Contact.findOne({
      _id: id,
      owner: user._id as Types.ObjectId,
    });
  } catch (error) {
    if (asMongoError(error).name === "CastError") {
      return null;
    }
    throw error;
  }
}

export async function listContacts(user: AccessUser) {
  const contacts = (await Contact.find({
    owner: user._id as Types.ObjectId,
  }).sort({ name: 1, email: 1 })) as ContactDocument[];
  return contacts.map(present);
}

export async function addContact(body: unknown, user: AccessUser) {
  const input = readInput(body);
  if (!input.ok) {
    return input;
  }
  try {
    const contact = await Contact.create({
      name: input.name,
      email: input.email,
      owner: user._id as Types.ObjectId,
    });
    return { ok: true as const, contact: present(contact) };
  } catch (error) {
    return writeError(error, "Could not add contact");
  }
}

export async function updateContact(id: string, body: unknown, user: AccessUser) {
  const input = readInput(body);
  if (!input.ok) {
    return input;
  }
  try {
    const contact = await ownedContact(id, user);
    if (!contact) {
      return fail(404, "Contact not found");
    }
    contact.name = input.name;
    contact.email = input.email;
    await contact.save();
    return { ok: true as const, contact: present(contact) };
  } catch (error) {
    return writeError(error, "Could not update contact");
  }
}

export async function deleteContact(id: string, user: AccessUser) {
  try {
    const contact = await ownedContact(id, user);
    if (!contact) {
      return fail(404, "Contact not found");
    }
    await contact.deleteOne();
    return { ok: true as const };
  } catch (error) {
    return writeError(error, "Could not delete contact");
  }
}
