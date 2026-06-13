"use client";

import { useSite } from "@/lib/site";
import { Reveal } from "@/components/marketing/Reveal";

export default function PrivacyPage() {
  const site = useSite();
  const html =
    site.privacy_policy ||
    "<p>Our privacy policy is being prepared. Please check back soon, or contact us for any privacy-related questions.</p>";

  return (
    <div>
      <section className="gradient-mesh text-white relative overflow-hidden">
        <div className="pointer-events-none absolute -top-24 left-1/3 size-96 rounded-full bg-brand-500/25 blur-3xl animate-glow" />
        <div className="max-w-5xl mx-auto px-4 sm:px-6 py-20 text-center relative animate-rise">
          <h1 className="text-4xl sm:text-5xl font-bold">Privacy Policy</h1>
          <p className="mt-5 text-lg text-white/70 max-w-2xl mx-auto">
            How {site.site_name || "WorkForcePro"} collects, uses and protects your data.
          </p>
        </div>
      </section>

      <section className="max-w-3xl mx-auto px-4 sm:px-6 py-16">
        <Reveal>
          <div className="card p-8 sm:p-10">
            <div
              className="leading-relaxed [&_p]:mt-3 [&_p]:text-ink-600 [&_h2]:font-bold [&_h2]:text-ink-900 [&_h2]:mt-6 [&_h3]:font-semibold [&_h3]:text-ink-900 [&_h3]:mt-5 [&_ul]:list-disc [&_ul]:pl-5 [&_li]:mt-1 [&_a]:text-brand-600 [&_a]:underline"
              dangerouslySetInnerHTML={{ __html: html }}
            />
          </div>
        </Reveal>
      </section>
    </div>
  );
}
