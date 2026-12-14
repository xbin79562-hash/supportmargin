"use client";

import { useId, useState } from "react";

/**
 * Price-alert signup form. Posts to /api/subscribe, which adds the reader
 * to the Resend audience and sends a confirmation email. The vendor list
 * here is a notification preference only — no vendor links or CTAs.
 */

const VENDOR_OPTIONS = [
  { value: "gorgias", label: "Gorgias" },
  { value: "text", label: "Text" },
  { value: "livechat", label: "LiveChat" },
  { value: "helpdesk", label: "HelpDesk" },
  { value: "smartsupp", label: "Smartsupp" },
  { value: "chatbot", label: "ChatBot" },
  { value: "zipchat", label: "Zipchat" },
  { value: "all", label: "All vendors" },
] as const;

export type PriceAlertVendor = (typeof VENDOR_OPTIONS)[number]["value"];

type FormStatus = "idle" | "submitting" | "success" | "error";

export default function PriceAlertForm({
  defaultVendor = "all",
  className = "",
}: {
  defaultVendor?: PriceAlertVendor;
  className?: string;
}) {
  const formId = useId();
  const [email, setEmail] = useState("");
  const [vendor, setVendor] = useState<PriceAlertVendor>(defaultVendor);
  const [status, setStatus] = useState<FormStatus>("idle");
  const [alreadySubscribed, setAlreadySubscribed] = useState(false);
  const [errorMessage, setErrorMessage] = useState("");

  async function handleSubmit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (status === "submitting") return;
    setStatus("submitting");
    setErrorMessage("");

    try {
      const response = await fetch("/api/subscribe", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email: email.trim(), vendor }),
      });
      const data = (await response.json().catch(() => null)) as {
        ok?: boolean;
        alreadySubscribed?: boolean;
        error?: string;
        details?: string;
      } | null;

      if (response.ok && data?.ok) {
        setAlreadySubscribed(Boolean(data.alreadySubscribed));
        setStatus("success");
        return;
      }

      setErrorMessage(
        data?.details ??
          data?.error ??
          "Something went wrong. Please try again later.",
      );
      setStatus("error");
    } catch {
      setErrorMessage(
        "Could not reach the subscription service. Please try again later.",
      );
      setStatus("error");
    }
  }

  return (
    <div className={`card max-w-3xl p-6 sm:p-8 ${className}`}>
      <h3 className="font-serif text-xl tracking-tight sm:text-2xl">
        Get an email when helpdesk pricing changes
      </h3>
      <p className="mt-3 text-sm leading-7 text-muted">
        We watch the public pricing of the tools in our catalog. When a plan
        price, overage rate or AI fee changes, subscribers hear about it
        first. One email per change — no newsletter, no spam.
      </p>

      {status === "success" ? (
        <p className="mt-6 border-l-2 border-positive bg-positive-soft/50 px-5 py-4 text-sm leading-7">
          {alreadySubscribed
            ? "That address is already subscribed — you are on the list for the next pricing change."
            : "You are subscribed. A confirmation email is on its way; after that, we only write when pricing changes."}
        </p>
      ) : (
        <form onSubmit={handleSubmit} className="mt-6" noValidate>
          <div className="grid gap-6 sm:grid-cols-[1fr_auto] sm:items-end">
            <div>
              <label
                htmlFor={`${formId}-email`}
                className="text-sm font-medium"
              >
                Email address
              </label>
              <input
                id={`${formId}-email`}
                type="email"
                required
                autoComplete="email"
                placeholder="you@store.com"
                value={email}
                onChange={(event) => setEmail(event.target.value)}
                disabled={status === "submitting"}
                className="mt-2 w-full border-b border-line bg-transparent pb-1 text-sm focus:border-accent focus:outline-none disabled:opacity-60"
              />
            </div>
            <div>
              <label
                htmlFor={`${formId}-vendor`}
                className="text-sm font-medium"
              >
                Vendor to watch
              </label>
              <select
                id={`${formId}-vendor`}
                value={vendor}
                onChange={(event) =>
                  setVendor(event.target.value as PriceAlertVendor)
                }
                disabled={status === "submitting"}
                className="mt-2 w-full border-b border-line bg-transparent pb-1 font-mono text-sm focus:border-accent focus:outline-none disabled:opacity-60 sm:w-48"
              >
                {VENDOR_OPTIONS.map((option) => (
                  <option key={option.value} value={option.value}>
                    {option.label}
                  </option>
                ))}
              </select>
            </div>
          </div>

          <button
            type="submit"
            disabled={status === "submitting"}
            className="btn-primary mt-8 disabled:cursor-not-allowed disabled:opacity-60"
          >
            {status === "submitting" ? "Subscribing…" : "Notify me"}
          </button>

          {status === "error" ? (
            <p role="alert" className="mt-4 text-sm leading-6 text-accent-strong">
              {errorMessage}
            </p>
          ) : null}
        </form>
      )}

      <p className="mt-4 text-xs leading-6 text-muted">
        One email when a tracked price changes — rises and cuts both count.
        Unsubscribe any time from any alert email.
      </p>
    </div>
  );
}
