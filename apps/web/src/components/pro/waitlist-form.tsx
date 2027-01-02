"use client";

import { CheckCircle2, Loader2, Send } from "lucide-react";
import { type FormEvent, useState } from "react";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";

type InterestTier = "compliance-pack" | "ci-audit" | "pro-api" | "enterprise";

const FALLBACK_EMAIL = "mayank@mayankchaudhari.com";

const TIER_LABELS: Record<InterestTier, string> = {
  "compliance-pack": "PDF/UA-1 Compliance & Template Pack ($99–$299)",
  "ci-audit": "PDF/UA-1 CI Readiness Audit — 48h ($499–$1,500)",
  "pro-api": "Pro API / Higher Rate Limits ($19–$49/mo)",
  enterprise: "Custom AST Pipeline / Strict-CSP Review ($2.5k+)",
};

export function WaitlistForm() {
  const [email, setEmail] = useState("");
  const [company, setCompany] = useState("");
  const [tier, setTier] = useState<InterestTier>("compliance-pack");
  const [notes, setNotes] = useState("");
  const [status, setStatus] = useState<
    "idle" | "submitting" | "submitted" | "error"
  >("idle");
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  const endpoint = process.env.NEXT_PUBLIC_WAITLIST_ENDPOINT?.trim();
  const accessKey = process.env.NEXT_PUBLIC_WAITLIST_ACCESS_KEY?.trim();

  async function handleSubmit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setErrorMsg(null);
    const trimmedEmail = email.trim();
    if (!trimmedEmail) {
      setErrorMsg("Please enter a valid work email.");
      return;
    }

    const payload = {
      ...(accessKey ? { access_key: accessKey } : {}),
      subject: `[md2pdf] ${TIER_LABELS[tier]}`,
      from_name: "md2pdf Waitlist",
      email: trimmedEmail,
      company: company.trim() || undefined,
      tier,
      tierLabel: TIER_LABELS[tier],
      notes: notes.trim() || undefined,
      source: "md2pdf.js.org/pro",
      submittedAt: new Date().toISOString(),
    };

    if (!endpoint) {
      const subject = encodeURIComponent(`[md2pdf] ${TIER_LABELS[tier]}`);
      const body = encodeURIComponent(
        `Email: ${payload.email}\nCompany: ${payload.company ?? "-"}\nInterest: ${payload.tierLabel}\n\nNotes:\n${payload.notes ?? "-"}`,
      );
      window.location.href = `mailto:${FALLBACK_EMAIL}?subject=${subject}&body=${body}`;
      setStatus("submitted");
      return;
    }

    setStatus("submitting");
    try {
      const res = await fetch(endpoint, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Accept: "application/json",
        },
        body: JSON.stringify(payload),
      });
      if (!res.ok) {
        throw new Error(`Submission failed (${res.status}).`);
      }
      setStatus("submitted");
    } catch (err) {
      setStatus("error");
      setErrorMsg(
        err instanceof Error
          ? err.message
          : "Could not submit right now. Please try again.",
      );
    }
  }

  if (status === "submitted") {
    return (
      <div className="rounded-xl border border-emerald-500/30 bg-emerald-500/10 p-6 text-center">
        <CheckCircle2 className="mx-auto mb-3 h-8 w-8 text-emerald-500" />
        <h3 className="mb-1 text-lg font-semibold text-fd-foreground">
          {endpoint ? "You're on the list" : "Opening your email client"}
        </h3>
        <p className="text-sm text-fd-muted-foreground">
          {endpoint
            ? "We'll follow up shortly with early access details and next steps."
            : `If your email client didn't open, reach out directly at ${FALLBACK_EMAIL}.`}
        </p>
      </div>
    );
  }

  return (
    <Card className="p-6">
      <form onSubmit={handleSubmit} className="space-y-4">
        <div className="grid gap-4 sm:grid-cols-2">
          <label className="block space-y-1.5 text-sm">
            <span className="font-medium text-fd-foreground">Work Email *</span>
            <input
              type="email"
              required
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="you@company.com"
              className="w-full rounded-lg border border-fd-border bg-fd-background px-3 py-2 text-sm text-fd-foreground outline-none focus:border-fd-primary"
            />
          </label>
          <label className="block space-y-1.5 text-sm">
            <span className="font-medium text-fd-foreground">
              Company / Team
            </span>
            <input
              type="text"
              value={company}
              onChange={(e) => setCompany(e.target.value)}
              placeholder="Acme Corp"
              className="w-full rounded-lg border border-fd-border bg-fd-background px-3 py-2 text-sm text-fd-foreground outline-none focus:border-fd-primary"
            />
          </label>
        </div>

        <label className="block space-y-1.5 text-sm">
          <span className="font-medium text-fd-foreground">
            What are you interested in?
          </span>
          <select
            value={tier}
            onChange={(e) => setTier(e.target.value as InterestTier)}
            className="w-full rounded-lg border border-fd-border bg-fd-background px-3 py-2 text-sm text-fd-foreground outline-none focus:border-fd-primary"
          >
            {Object.entries(TIER_LABELS).map(([value, label]) => (
              <option key={value} value={value}>
                {label}
              </option>
            ))}
          </select>
        </label>

        <label className="block space-y-1.5 text-sm">
          <span className="font-medium text-fd-foreground">
            Timeline / Notes (optional)
          </span>
          <textarea
            rows={3}
            value={notes}
            onChange={(e) => setNotes(e.target.value)}
            placeholder="EAA / ADA deadline, approximate monthly PDF volume, CSP constraints..."
            className="w-full rounded-lg border border-fd-border bg-fd-background px-3 py-2 text-sm text-fd-foreground outline-none focus:border-fd-primary"
          />
        </label>

        {errorMsg && (
          <p className="text-xs text-destructive" role="alert">
            {errorMsg}
          </p>
        )}

        <Button
          type="submit"
          disabled={status === "submitting"}
          className="w-full gap-2 font-semibold cursor-pointer"
        >
          {status === "submitting" ? (
            <Loader2 className="h-4 w-4 animate-spin" />
          ) : (
            <Send className="h-4 w-4" />
          )}
          <span>
            {status === "submitting"
              ? "Submitting..."
              : "Join Waitlist / Request Audit"}
          </span>
        </Button>

        <p className="text-center text-xs text-fd-muted-foreground">
          No spam. Direct response from the maintainer within 3 business days.
        </p>
      </form>
    </Card>
  );
}
