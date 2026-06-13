"use client";

import { Phone } from "lucide-react";
import { useSite } from "@/lib/site";

/** WhatsApp (bottom-left) + Call floating buttons, driven by the CMS settings. */
export function FloatingButtons() {
  const site = useSite();

  const wa = (site.whatsapp_number || "").replace(/\D/g, "");
  const phone = site.contact_phone || "";

  return (
    <div className="fixed bottom-5 left-5 z-[80] flex flex-col gap-3">
      {site.enable_whatsapp && wa && (
        <a
          href={`https://wa.me/${wa}`}
          target="_blank"
          rel="noopener noreferrer"
          aria-label="Chat on WhatsApp"
          className="group size-14 rounded-full bg-[#25D366] text-white grid place-items-center shadow-[0_10px_30px_rgba(37,211,102,.45)] hover:-translate-y-0.5 transition"
        >
          {/* WhatsApp glyph */}
          <svg viewBox="0 0 32 32" width="28" height="28" fill="currentColor" aria-hidden="true">
            <path d="M19.11 17.21c-.29-.15-1.7-.84-1.97-.94-.26-.1-.46-.15-.65.14-.19.29-.74.94-.91 1.13-.17.19-.34.22-.62.07-.29-.14-1.22-.45-2.32-1.43-.86-.77-1.43-1.71-1.6-2-.17-.29-.02-.45.13-.6.13-.13.29-.34.43-.5.15-.17.19-.29.29-.48.1-.19.05-.36-.02-.5-.07-.15-.65-1.57-.89-2.15-.23-.56-.47-.48-.65-.49l-.55-.01c-.19 0-.5.07-.76.36-.26.29-1 1-1 2.42s1.02 2.81 1.17 3c.14.19 2.01 3.08 4.88 4.32.68.29 1.21.47 1.62.6.68.22 1.3.19 1.79.12.55-.08 1.7-.69 1.94-1.36.24-.67.24-1.24.17-1.36-.07-.12-.26-.19-.55-.34z" />
            <path d="M27.2 4.8A15.86 15.86 0 0 0 16 .16C7.3.16.24 7.22.24 15.92c0 2.8.73 5.5 2.12 7.9L.1 31.84l8.22-2.16a15.8 15.8 0 0 0 7.67 1.95h.01c8.7 0 15.76-7.06 15.76-15.76 0-4.21-1.64-8.17-4.57-11.07zM16 29.3h-.01a13.1 13.1 0 0 1-6.68-1.83l-.48-.28-4.88 1.28 1.3-4.76-.31-.49a13.07 13.07 0 0 1-2-6.99C2.93 8.7 8.79 2.84 16 2.84c3.5 0 6.79 1.36 9.27 3.84a13.02 13.02 0 0 1 3.84 9.27c0 7.21-5.86 13.07-13.11 13.07z" />
          </svg>
        </a>
      )}

      {site.enable_call && phone && (
        <a
          href={`tel:${phone.replace(/\s/g, "")}`}
          aria-label="Call us"
          className="size-14 rounded-full bg-gradient-to-br from-brand-500 to-brand-700 text-white grid place-items-center shadow-[0_10px_30px_rgba(79,70,229,.45)] hover:-translate-y-0.5 transition"
        >
          <Phone size={24} />
        </a>
      )}
    </div>
  );
}
