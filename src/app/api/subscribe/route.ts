/**
 * Price-alert subscription endpoint.
 *
 * POST { email, vendor } — creates a Resend global contact (with the chosen
 * vendor stored as a contact property) and sends a short welcome email
 * from RESEND_FROM. Uses the current Contacts API (POST /contacts);
 * Resend deprecated Audiences in late 2025, so no audience ID is involved.
 *
 * All Resend credentials come from environment variables only:
 *   RESEND_API_KEY, RESEND_FROM
 * If any of them is missing the endpoint returns 503 and does nothing —
 * it never pretends a subscription succeeded.
 */

const VENDORS = [
  "gorgias",
  "text",
  "livechat",
  "helpdesk",
  "smartsupp",
  "chatbot",
  "zipchat",
  "all",
] as const;

type Vendor = (typeof VENDORS)[number];

const VENDOR_LABELS: Record<Vendor, string> = {
  gorgias: "Gorgias",
  text: "Text",
  livechat: "LiveChat",
  helpdesk: "HelpDesk",
  smartsupp: "Smartsupp",
  chatbot: "ChatBot",
  zipchat: "Zipchat",
  all: "all vendors we track",
};

const EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;

const jsonHeaders = {
  "Content-Type": "application/json; charset=utf-8",
  "Cache-Control": "no-store",
};

function jsonResponse(body: unknown, status: number) {
  return new Response(JSON.stringify(body), { status, headers: jsonHeaders });
}

function readConfig() {
  const apiKey = process.env.RESEND_API_KEY;
  const from = process.env.RESEND_FROM;
  if (!apiKey || !from) {
    return null;
  }
  return { apiKey, from };
}

async function resendPost(
  apiKey: string,
  path: string,
  payload: unknown,
): Promise<{ ok: boolean; status: number; body: string }> {
  const response = await fetch(`https://api.resend.com${path}`, {
    method: "POST",
    headers: {
      Authorization: `Bearer ${apiKey}`,
      "Content-Type": "application/json",
    },
    body: JSON.stringify(payload),
  });
  return { ok: response.ok, status: response.status, body: await response.text() };
}

export async function POST(request: Request) {
  const config = readConfig();
  if (!config) {
    return jsonResponse(
      {
        error: "Subscription service is not configured",
        details:
          "The server is missing one or more of RESEND_API_KEY, RESEND_FROM. Set them in the environment and try again.",
      },
      503,
    );
  }

  let parsedBody: unknown;
  try {
    parsedBody = await request.json();
  } catch {
    return jsonResponse(
      { error: "Invalid JSON body", details: "POST body must be a JSON object." },
      400,
    );
  }

  if (
    parsedBody === null ||
    typeof parsedBody !== "object" ||
    Array.isArray(parsedBody)
  ) {
    return jsonResponse(
      { error: "Invalid request body", details: "Expected a JSON object with email and vendor." },
      400,
    );
  }

  const { email, vendor } = parsedBody as { email?: unknown; vendor?: unknown };

  if (
    typeof email !== "string" ||
    email.length > 254 ||
    !EMAIL_PATTERN.test(email.trim())
  ) {
    return jsonResponse(
      { error: "Invalid email address", details: "Enter a valid email address." },
      400,
    );
  }

  const vendorValue: Vendor =
    typeof vendor === "string" &&
    (VENDORS as readonly string[]).includes(vendor)
      ? (vendor as Vendor)
      : "all";

  const normalizedEmail = email.trim().toLowerCase();
  const vendorLabel = VENDOR_LABELS[vendorValue];

  // 1) Create the contact (global contact on the current Contacts API).
  //    A 409 means the address is already subscribed — that is a success
  //    state for the reader, not an error.
  let contact: { ok: boolean; status: number; body: string };
  try {
    contact = await resendPost(config.apiKey, "/contacts", {
      email: normalizedEmail,
      unsubscribed: false,
      properties: { vendor: vendorValue },
    });
  } catch {
    return jsonResponse(
      {
        error: "Subscription failed",
        details: "Could not reach the email service. Please try again later.",
      },
      502,
    );
  }

  if (!contact.ok && contact.status !== 409) {
    return jsonResponse(
      {
        error: "Subscription failed",
        details: `The email service rejected the subscription (status ${contact.status}). Please try again later.`,
      },
      502,
    );
  }

  const alreadySubscribed = contact.status === 409;
  if (alreadySubscribed) {
    return jsonResponse({ ok: true, alreadySubscribed: true }, 200);
  }

  // 2) Send the welcome email.
  let welcome: { ok: boolean; status: number; body: string };
  try {
    welcome = await resendPost(config.apiKey, "/emails", {
      from: config.from,
      to: [normalizedEmail],
      subject: "You're subscribed: helpdesk pricing change alerts",
      text: [
        "Thanks for subscribing to SupportMargin pricing alerts.",
        "",
        `You will get one email when ${vendorLabel} changes its published pricing — whether prices go up or down. We only write when a change is detected in the public pricing we track; there is no regular newsletter and no spam.`,
        "",
        "You can unsubscribe at any time using the unsubscribe link included in every alert email.",
        "",
        "— SupportMargin",
        "https://supportmargin.com",
      ].join("\n"),
    });
  } catch {
    return jsonResponse(
      {
        error: "Subscription failed",
        details:
          "Your address was saved, but the confirmation email could not be sent. Please try again later.",
      },
      502,
    );
  }

  if (!welcome.ok) {
    return jsonResponse(
      {
        error: "Subscription failed",
        details: `Your address was saved, but the confirmation email was rejected (status ${welcome.status}). Please try again later.`,
      },
      502,
    );
  }

  return jsonResponse({ ok: true, alreadySubscribed: false }, 200);
}
