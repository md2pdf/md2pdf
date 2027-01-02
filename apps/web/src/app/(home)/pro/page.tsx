import { CheckCircle2, ShieldCheck, Sparkles, Zap } from "lucide-react";
import type { Metadata } from "next";
import Link from "next/link";
import { WaitlistForm } from "@/components/pro/waitlist-form";
import { Badge } from "@/components/ui/badge";
import { Card } from "@/components/ui/card";

export const dynamic = "force-static";

export const metadata: Metadata = {
  title: "Pro, Compliance Pack & PDF/UA-1 Audits",
  description:
    "Prevent PDF/UA-1, WCAG 2.1, and strict-CSP failures before they hit remediation queues. Join the Compliance Pack waitlist or book a 48-hour CI Readiness Audit.",
  alternates: {
    canonical: "/pro/",
  },
};

const TIERS = [
  {
    icon: Sparkles,
    badge: "Waitlist Open",
    name: "Compliance & Template Pack",
    price: "$99–$299",
    cadence: "one-time",
    summary:
      "Production-tested PDF/UA-1 & PDF/A themes plus a strict CI verification script for teams facing EAA, ADA Title II, or Section 508 deadlines.",
    features: [
      "Executive Brief, RFC, Academic & Invoice Typst themes",
      "veraPDF + @m2p/a11y strict: true CI gate script",
      "PDF/UA-1 compliant editorial colophon presets",
      "Lifetime minor updates for your team",
    ],
  },
  {
    icon: ShieldCheck,
    badge: "48h Turnaround",
    name: "PDF/UA-1 CI Readiness Audit",
    price: "$499–$1,500",
    cadence: "fixed scope",
    summary:
      "Fast, fixed-scope review of your Markdown → PDF/DOCX pipeline, axesCheck / PAC & veraPDF validation findings, and actionable remediation PR.",
    features: [
      "End-to-end PDF/UA-1 & WCAG 2.1 AA diagnostic report",
      "Strict-CSP (no 'unsafe-eval') browser WASM review",
      "Prioritized fixes or drop-in PR for @m2p / @m2d",
      "30-minute architecture walkthrough call",
    ],
  },
  {
    icon: Zap,
    badge: "GitHub Sponsors",
    name: "Pro API & Priority Queue",
    price: "$19–$49",
    cadence: "/ month",
    summary:
      "Higher rate limits, queue priority, and unbranded exports on the managed Node.js PDF API for SaaS products generating documents at scale.",
    features: [
      "Elevated rate limits on apps/api (GitHub Sponsor auth)",
      "Priority render queue with sharp & font caching",
      "Unbranded commercial exports",
      "Direct email & issue priority",
    ],
  },
];

export default function ProPage() {
  return (
    <main className="mx-auto max-w-6xl px-4 py-12 sm:px-6 lg:py-16">
      <div className="mb-12 max-w-3xl">
        <Badge variant="success" className="mb-3 gap-1.5 px-3 py-1">
          <ShieldCheck className="h-3.5 w-3.5" />
          Shift-Left PDF/UA-1 &amp; WCAG 2.1 AA
        </Badge>
        <h1 className="mb-3 text-3xl font-bold tracking-tight sm:text-4xl">
          Stop Remediating Broken PDFs After Export
        </h1>
        <p className="text-base text-fd-muted-foreground sm:text-lg">
          The MIT open-source packages (<code>@m2p/*</code> and{" "}
          <code>@m2d/*</code>) stay free forever. These tiers are for teams
          shipping under EAA, ADA Title II, Section 508, or strict-CSP
          requirements.
        </p>
      </div>

      <section className="mb-14 grid gap-6 lg:grid-cols-3">
        {TIERS.map((tier) => {
          const Icon = tier.icon;
          return (
            <Card key={tier.name} className="flex flex-col p-6">
              <div className="mb-4 flex items-center justify-between">
                <Icon className="h-5 w-5 text-fd-primary" />
                <Badge
                  variant="outline"
                  className="font-medium text-fd-muted-foreground"
                >
                  {tier.badge}
                </Badge>
              </div>
              <h2 className="mb-1 text-lg font-semibold text-fd-foreground">
                {tier.name}
              </h2>
              <div className="mb-3 flex items-baseline gap-1.5">
                <span className="text-2xl font-bold text-fd-foreground">
                  {tier.price}
                </span>
                <span className="text-xs text-fd-muted-foreground">
                  {tier.cadence}
                </span>
              </div>
              <p className="mb-5 text-sm text-fd-muted-foreground">
                {tier.summary}
              </p>
              <ul className="mt-auto space-y-2 text-sm text-fd-foreground">
                {tier.features.map((feat) => (
                  <li key={feat} className="flex items-start gap-2">
                    <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-emerald-500" />
                    <span>{feat}</span>
                  </li>
                ))}
              </ul>
            </Card>
          );
        })}
      </section>

      <section id="waitlist" className="mx-auto max-w-2xl">
        <div className="mb-6 text-center">
          <h2 className="mb-2 text-2xl font-bold tracking-tight">
            Join the Waitlist or Request an Audit
          </h2>
          <p className="text-sm text-fd-muted-foreground">
            Want to verify the open-source engine first?{" "}
            <Link
              href="/playground"
              className="font-medium text-fd-primary underline underline-offset-4"
            >
              Test the a11y preset in the playground
            </Link>
            .
          </p>
        </div>
        <WaitlistForm />
      </section>
    </main>
  );
}
