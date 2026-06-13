import { QrCode, Check, IdCard } from "lucide-react";

/** Deterministic fill pattern for the dummy QR code (no Math.random — keeps SSR stable). */
const QR_PATTERN = [
  0, 1, 0, 1, 1, 0, 1, 0, 1,
  1, 0, 1, 0, 0, 1, 0, 1, 0,
  0, 1, 1, 0, 1, 1, 0, 0, 1,
  1, 0, 0, 1, 0, 0, 1, 1, 0,
  0, 1, 1, 0, 1, 0, 0, 1, 1,
  1, 0, 0, 1, 0, 1, 1, 0, 0,
  0, 1, 0, 0, 1, 1, 0, 1, 1,
  1, 0, 1, 1, 0, 0, 1, 0, 1,
  0, 1, 1, 0, 1, 0, 1, 1, 0,
];

/** A purely decorative dummy QR code drawn as an inline SVG (9x9 grid + 3 finder squares). */
function DummyQr({ size = 84 }: { size?: number }) {
  const cells = 9;
  const unit = size / cells;
  // The three finder-square corners occupy a 3x3 region — skip those cells in the noise pass.
  const inFinder = (r: number, c: number) =>
    (r < 3 && c < 3) || (r < 3 && c > 5) || (r > 5 && c < 3);

  return (
    <svg
      width={size}
      height={size}
      viewBox={`0 0 ${size} ${size}`}
      role="img"
      aria-label="QR code"
      className="rounded-md bg-white"
    >
      <rect width={size} height={size} fill="#ffffff" rx={6} />
      {/* Random-looking data cells */}
      {QR_PATTERN.map((on, i) => {
        const r = Math.floor(i / cells);
        const c = i % cells;
        if (!on || inFinder(r, c)) return null;
        return (
          <rect
            key={i}
            x={c * unit + 1}
            y={r * unit + 1}
            width={unit - 1.5}
            height={unit - 1.5}
            fill="#0f172a"
            rx={1}
          />
        );
      })}
      {/* Three corner finder squares */}
      {([
        [0, 0],
        [size - unit * 3, 0],
        [0, size - unit * 3],
      ] as const).map(([x, y], k) => (
        <g key={k}>
          <rect x={x} y={y} width={unit * 3} height={unit * 3} rx={3} fill="#0f172a" />
          <rect
            x={x + unit * 0.6}
            y={y + unit * 0.6}
            width={unit * 1.8}
            height={unit * 1.8}
            rx={2}
            fill="#ffffff"
          />
          <rect
            x={x + unit}
            y={y + unit}
            width={unit}
            height={unit}
            rx={1}
            fill="#0f172a"
          />
        </g>
      ))}
    </svg>
  );
}

/** A single dummy employee ID card rendered in pure HTML/CSS. */
function DummyIdCard() {
  const details: [string, string][] = [
    ["Designation", "Software Engineer"],
    ["Department", "Engineering"],
    ["Blood Group", "O+"],
  ];

  return (
    <div className="w-[300px] rounded-2xl bg-white border border-[var(--border)] shadow-[var(--shadow-glow)] overflow-hidden">
      {/* Brand header band */}
      <div className="bg-gradient-to-br from-brand-500 to-brand-700 px-5 pt-5 pb-14 text-white relative">
        <div className="flex items-center gap-2">
          <span className="size-7 rounded-lg bg-white/15 grid place-items-center">
            <IdCard size={16} />
          </span>
          <p className="font-semibold tracking-tight text-sm">Acme Technologies</p>
        </div>
        <p className="text-[10px] uppercase tracking-widest text-white/70 mt-1.5">
          Employee Identity Card
        </p>
      </div>

      {/* Avatar overlapping the band (lifted above the band line) */}
      <div className="px-5 -mt-9 relative z-10">
        <div className="size-[68px] rounded-full bg-gradient-to-br from-violet-500 to-brand-600 text-white grid place-items-center text-lg font-bold ring-[5px] ring-white shadow-md">
          AV
        </div>
        <div className="mt-3">
          <p className="font-bold text-ink-900 leading-tight">Amit Verma</p>
          <p className="text-xs text-brand-600 font-semibold mt-0.5">ACM002</p>
        </div>
      </div>

      {/* Detail rows + QR */}
      <div className="px-5 py-4 flex items-end justify-between gap-3">
        <div className="space-y-1.5 flex-1 min-w-0">
          {details.map(([k, v]) => (
            <div key={k} className="text-[11px] leading-tight">
              <span className="text-ink-400">{k}</span>
              <p className="text-ink-800 font-medium truncate">{v}</p>
            </div>
          ))}
        </div>
        <div className="shrink-0 p-1.5 rounded-lg border border-[var(--border)] bg-white">
          <DummyQr size={72} />
        </div>
      </div>

      {/* Footer strip */}
      <div className="h-1.5 bg-gradient-to-r from-brand-500 via-violet-500 to-emerald-400" />
    </div>
  );
}

/** Premium two-column showcase for the Digital ID Cards feature. */
export function IdCardShowcase() {
  const bullets = [
    "QR code with verified employee details",
    "Portrait or landscape — your choice",
    "Editable templates with your company logo",
    "Digital wallet card + printable PDF",
  ];

  return (
    <div className="grid lg:grid-cols-2 gap-12 items-center">
      {/* Left: copy */}
      <div>
        <div className="size-12 rounded-2xl bg-brand-50 text-brand-600 grid place-items-center mb-4">
          <IdCard size={24} />
        </div>
        <p className="text-brand-600 font-semibold">Digital ID Cards</p>
        <h3 className="text-2xl sm:text-3xl font-bold text-ink-900 mt-2">
          Branded employee IDs, generated in seconds
        </h3>
        <p className="text-ink-500 mt-3 leading-relaxed">
          Issue scannable, on-brand identity cards for every employee — verified by QR,
          ready to print, and instantly available in their pocket.
        </p>
        <ul className="mt-6 space-y-3 text-sm text-ink-700">
          {bullets.map((b) => (
            <li key={b} className="flex items-start gap-2.5">
              <Check size={18} className="text-brand-500 mt-0.5 shrink-0" /> {b}
            </li>
          ))}
        </ul>
        <div className="mt-6 inline-flex items-center gap-2 text-sm text-ink-500">
          <QrCode size={16} className="text-brand-600" />
          Every card is uniquely verifiable
        </div>
      </div>

      {/* Right: floating card stack — generous height so rotated cards never clip */}
      <div className="relative grid place-items-center min-h-[520px] py-10 overflow-visible">
        {/* Soft glow behind */}
        <div className="pointer-events-none absolute size-72 rounded-full bg-brand-500/15 blur-3xl" />

        {/* Second card behind (landscape, rotated) for depth */}
        <div className="absolute hidden sm:block left-1/2 top-1/2 -translate-x-[40%] -translate-y-[62%] rotate-[-8deg]">
          <div className="w-[260px] h-[158px] rounded-2xl bg-white border border-[var(--border)] shadow-[var(--shadow-soft)] overflow-hidden opacity-90">
            <div className="h-9 bg-gradient-to-r from-violet-500 to-brand-600" />
            <div className="p-4 flex items-center gap-3">
              <div className="size-11 rounded-full bg-gradient-to-br from-brand-500 to-brand-700" />
              <div className="flex-1 space-y-1.5">
                <div className="h-2.5 w-24 rounded-full bg-ink-200" />
                <div className="h-2 w-16 rounded-full bg-ink-100" />
              </div>
              <div className="size-10 rounded-md bg-ink-100" />
            </div>
            <div className="px-4 space-y-1.5">
              <div className="h-2 w-32 rounded-full bg-ink-100" />
              <div className="h-2 w-24 rounded-full bg-ink-100" />
            </div>
          </div>
        </div>

        {/* Primary portrait card, floating */}
        <div className="relative rotate-[4deg] animate-float drop-shadow-xl">
          <DummyIdCard />
        </div>
      </div>
    </div>
  );
}

export default IdCardShowcase;
