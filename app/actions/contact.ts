"use server";

import { headers } from "next/headers";
import nodemailer from "nodemailer";
import { createRateLimiter } from "@/lib/rate-limit";
import { site } from "@/lib/site";
import {
  isHoneypotFilled,
  validateContactInput,
} from "@/lib/contact";

export type ContactResult =
  | { ok: true }
  | { ok: false; error: "validation" | "send" };

// A few messages per visitor is plenty for a contact form and keeps the SMTP account safe
const submissionLimiter = createRateLimiter({
  limit: 3,
  windowMs: 10 * 60 * 1000,
  maxKeys: 5000,
});

// Visitors share one bucket when the header is missing: the container is only reachable through
// the Cloudflare Tunnel, which always sets it, and forwarded-for style headers can be spoofed
const MISSING_CLIENT_IP_KEY = "no-client-ip";
const CLIENT_IP_MAX_LENGTH = 64;

async function readClientKey(): Promise<string> {
  const clientIp = (await headers()).get("cf-connecting-ip")?.trim();
  return clientIp ? clientIp.slice(0, CLIENT_IP_MAX_LENGTH) : MISSING_CLIENT_IP_KEY;
}

/** Trims whitespace and strips surrounding quotes from env values. */
function sanitizeEnv(value: string | undefined): string | undefined {
  if (!value) return undefined;
  const trimmed = value.trim().replace(/^["']|["']$/g, "").trim();
  return trimmed.length > 0 ? trimmed : undefined;
}

/**
 * Keeps only the error fields that never carry visitor data. A full SMTP error can echo the
 * recipient address, the Reply-To header or the server response text into the logs.
 */
function describeSendError(err: unknown): {
  code?: string;
  responseCode?: number;
  command?: string;
} {
  if (typeof err !== "object" || err === null) return {};
  const { code, responseCode, command } = err as Record<string, unknown>;
  return {
    code: typeof code === "string" ? code : undefined,
    responseCode: typeof responseCode === "number" ? responseCode : undefined,
    command: typeof command === "string" ? command : undefined,
  };
}

/**
 * Sends the contact form to the JTT inbox via Gmail SMTP.
 * No redirect — the client stays on the page and renders the result inline.
 */
export async function sendContactMessage(
  formData: FormData
): Promise<ContactResult> {
  const data: Record<string, unknown> = {
    name: formData.get("name"),
    email: formData.get("email"),
    company: formData.get("company"),
    message: formData.get("message"),
    website: formData.get("website"),
  };

  // Bot trap: pretend success without sending anything.
  if (isHoneypotFilled(data)) {
    return { ok: true };
  }

  const validated = validateContactInput(data);
  if (!validated.ok) {
    return validated;
  }
  const { name, email, company, message } = validated.input;

  if (!submissionLimiter.tryAcquire(await readClientKey())) {
    return { ok: false, error: "send" };
  }

  const user = sanitizeEnv(process.env.GMAIL_USER);
  // App Passwords are often pasted with spaces or quotes — normalize.
  const pass = sanitizeEnv(process.env.GMAIL_APP_PASSWORD)?.replace(
    /\s+/g,
    ""
  );
  if (!user || !pass) {
    console.error("Contact form misconfigured: missing Gmail credentials.");
    return { ok: false, error: "send" };
  }

  try {
    const transporter = nodemailer.createTransport({
      host: "smtp.gmail.com",
      port: 465,
      secure: true,
      auth: { user, pass },
    });

    await transporter.sendMail({
      from: `"Site JTT" <${user}>`,
      to: site.contact.email,
      replyTo: { name, address: email },
      subject: `[Site JTT] ${name}${company ? ` — ${company}` : ""}`,
      text: [
        `Nome: ${name}`,
        `E-mail: ${email}`,
        `Empresa: ${company || "—"}`,
        "",
        message,
      ].join("\n"),
    });

    return { ok: true };
  } catch (err) {
    console.error("Contact form send failed:", describeSendError(err));
    return { ok: false, error: "send" };
  }
}
