export const CONTACT_HONEYPOT_FIELD = "website";

export const CONTACT_LIMITS = {
  nameMin: 2,
  nameMax: 120,
  messageMin: 10,
  messageMax: 5000,
  companyMax: 120,
} as const;

export type ContactInput = {
  name: string;
  email: string;
  company: string;
  message: string;
};

export type ContactValidationError = {
  ok: false;
  error: "validation";
};

// Dot-atom local part, DNS-style domain labels and an alphabetic TLD. Quoted local parts, IP
// literals and internationalized addresses are rejected on purpose.
const EMAIL_RE =
  /^(?!\.)(?!.*\.\.)[A-Za-z0-9.!#$%&'*+/=?^_`{|}~-]{1,64}(?<!\.)@(?:[A-Za-z0-9](?:[A-Za-z0-9-]{0,61}[A-Za-z0-9])?\.)+[A-Za-z]{2,63}$/;

// Name and company end up in the mail subject and in the Reply-To display name: quotes, address
// separators and control characters (line breaks included) could forge or split a header
const UNSAFE_HEADER_TEXT_RE = /["<>,;\u0000-\u001f\u007f]/;

/** Shared server-side validation. Returns the sanitized input or a validation error. */
export function validateContactInput(
  data: Record<string, unknown>
): { ok: true; input: ContactInput } | ContactValidationError {
  const name = String(data.name ?? "").trim();
  const email = String(data.email ?? "").trim();
  const company = String(data.company ?? "").trim();
  const message = String(data.message ?? "").trim();

  if (
    name.length < CONTACT_LIMITS.nameMin ||
    name.length > CONTACT_LIMITS.nameMax ||
    !EMAIL_RE.test(email) ||
    email.length > 254 ||
    message.length < CONTACT_LIMITS.messageMin ||
    message.length > CONTACT_LIMITS.messageMax ||
    company.length > CONTACT_LIMITS.companyMax ||
    UNSAFE_HEADER_TEXT_RE.test(name) ||
    UNSAFE_HEADER_TEXT_RE.test(company)
  ) {
    return { ok: false, error: "validation" };
  }

  return { ok: true, input: { name, email, company, message } };
}

/** Honeypot check — a filled trap field means bot: caller should fake success. */
export function isHoneypotFilled(data: Record<string, unknown>): boolean {
  return String(data[CONTACT_HONEYPOT_FIELD] ?? "").trim().length > 0;
}
