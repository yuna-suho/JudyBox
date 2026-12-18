import type { SlackConfig } from "@/types";
import SlackSettings from "@/models/SlackSettings";
import { formatKst } from "@/utils/kst";

type Failure = { ok: false; status: number; message: string };

const TOKEN_LIMIT = 500;
const CHANNEL_LIMIT = 80;

function fail(status: number, message: string): Failure {
  return { ok: false, status, message };
}

function asRecord(value: unknown) {
  if (!value || typeof value !== "object" || Array.isArray(value)) {
    return {};
  }
  return value as Record<string, unknown>;
}

function readText(value: unknown) {
  return typeof value === "string" ? value.trim() : "";
}

function present(doc: {
  token?: string;
  channelId?: string;
  enabled?: boolean;
} | null): SlackConfig {
  return {
    token: doc?.token || "",
    channelId: doc?.channelId || "",
    enabled: doc?.enabled === true,
  };
}

export async function readSlackSettings() {
  const doc = await SlackSettings.findOne().sort({ updatedAt: -1 }).lean();
  return present(doc);
}

export async function saveSlackSettings(body: unknown) {
  const input = asRecord(body);
  const token = readText(input.token);
  const channelId = readText(input.channelId);
  const enabled = input.enabled === true;
  if (!token) {
    return fail(400, "Token is required");
  }
  if (!channelId) {
    return fail(400, "Channel ID is required");
  }
  if (token.length > TOKEN_LIMIT) {
    return fail(400, "Token is too long");
  }
  if (channelId.length > CHANNEL_LIMIT) {
    return fail(400, "Channel ID is too long");
  }

  const existing = await SlackSettings.findOne().sort({ updatedAt: -1 }).lean();
  const settings = { token, channelId, enabled, updatedAt: new Date() };
  if (existing) {
    await SlackSettings.collection.updateOne(
      { _id: existing._id },
      { $set: settings },
    );
    return { ok: true as const, settings: present(settings) };
  }

  const created = await SlackSettings.create({
    token,
    channelId,
    enabled,
    updatedAt: new Date(),
  });
  return { ok: true as const, settings: present(created) };
}

function slackLine(label: string, value?: string) {
  return `${label}: ${value || "—"}`;
}

export function trackerHitText(
  tag: string,
  hit: {
    seenAt?: Date;
    ip?: string;
    browser?: string;
    os?: string;
    device?: string;
    language?: string;
    referer?: string;
  },
) {
  return [
    slackLine("Tag", tag),
    slackLine("Time", formatKst(hit.seenAt)),
    slackLine("IP", hit.ip),
    slackLine("Browser", hit.browser),
    slackLine("OS", hit.os),
    slackLine("Device", hit.device),
    slackLine("Language", hit.language),
    slackLine("Referer", hit.referer),
  ].join("\n");
}

export async function notifyTrackerHit(
  tag: string,
  hit: {
    seenAt?: Date;
    ip?: string;
    browser?: string;
    os?: string;
    device?: string;
    language?: string;
    referer?: string;
  },
) {
  try {
    const settings = await SlackSettings.findOne().sort({ updatedAt: -1 }).lean();
    if (!settings?.enabled || !settings.token || !settings.channelId) {
      return;
    }
    const response = await fetch("https://slack.com/api/chat.postMessage", {
      method: "POST",
      headers: {
        Authorization: `Bearer ${settings.token}`,
        "Content-Type": "application/json; charset=utf-8",
      },
      body: JSON.stringify({
        channel: settings.channelId,
        text: trackerHitText(tag, hit),
      }),
      signal: AbortSignal.timeout(5000),
    });
    const payload = (await response.json().catch(() => null)) as {
      ok?: boolean;
      error?: string;
    } | null;
    if (!response.ok || !payload?.ok) {
      console.error(
        "Slack notification failed",
        payload?.error || response.status,
      );
    }
  } catch (error) {
    console.error(error);
  }
}
