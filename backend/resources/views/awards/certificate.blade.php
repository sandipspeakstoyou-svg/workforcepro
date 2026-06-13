@php
  $typeLabel = ['award' => 'Award', 'reward' => 'Reward', 'achievement' => 'Achievement', 'appreciation' => 'Appreciation'][$award->type] ?? 'Appreciation';
  $accent = '#4f46e5';   // brand indigo
  $gold   = '#c79a2e';   // elegant gold
  $ink    = '#0f172a';
@endphp
<!DOCTYPE html>
<html>
<head>
<meta charset="utf-8">
<style>
  * { font-family: "DejaVu Serif", Georgia, serif; box-sizing: border-box; }
  @page { margin: 0; }
  html, body { margin: 0; padding: 0; }

  .page { position: relative; width: 100%; height: 575pt; background: {{ $accent }}; }
  /* gold mid frame */
  .mid { position: absolute; top: 10pt; left: 10pt; right: 10pt; bottom: 10pt; background: {{ $gold }}; }
  /* white card */
  .card { position: absolute; top: 16pt; left: 16pt; right: 16pt; bottom: 16pt; background: #ffffff; }
  /* thin inner keyline */
  .keyline { position: absolute; top: 26pt; left: 26pt; right: 26pt; bottom: 26pt; border: 1.2pt solid {{ $gold }}; }

  /* corner ornaments */
  .corner { position: absolute; width: 34pt; height: 34pt; }
  .corner.tl { top: 34pt; left: 34pt; border-top: 3pt solid {{ $accent }}; border-left: 3pt solid {{ $accent }}; }
  .corner.tr { top: 34pt; right: 34pt; border-top: 3pt solid {{ $accent }}; border-right: 3pt solid {{ $accent }}; }
  .corner.bl { bottom: 34pt; left: 34pt; border-bottom: 3pt solid {{ $accent }}; border-left: 3pt solid {{ $accent }}; }
  .corner.br { bottom: 34pt; right: 34pt; border-bottom: 3pt solid {{ $accent }}; border-right: 3pt solid {{ $accent }}; }

  .content { position: absolute; top: 46pt; left: 60pt; right: 60pt; text-align: center; }
  .logo { height: 40pt; margin-bottom: 4pt; }
  .company { font-size: 17pt; font-weight: bold; color: {{ $ink }}; letter-spacing: .5px; }
  .ribbon { display: inline-block; margin-top: 12pt; background: {{ $accent }}; color: #fff; font-family: "DejaVu Sans", sans-serif; font-size: 9.5pt; letter-spacing: 4px; text-transform: uppercase; padding: 7pt 26pt; }
  .title { font-size: 33pt; color: {{ $accent }}; margin: 18pt 0 2pt; letter-spacing: 1px; }
  .pres { font-family: "DejaVu Sans", sans-serif; font-size: 10pt; color: #94a3b8; letter-spacing: 1px; }
  .name { font-size: 36pt; color: {{ $ink }}; font-weight: bold; margin: 12pt 0 6pt; }
  .name-rule { width: 300pt; margin: 0 auto; }
  .name-rule .ln { height: 1.4pt; background: {{ $gold }}; }
  .name-rule .dot { width: 8pt; height: 8pt; background: {{ $gold }}; margin: -5pt auto 0; transform: rotate(45deg); }
  .reason { font-size: 12.5pt; color: #475569; max-width: 540pt; margin: 16pt auto 0; line-height: 1.55; }

  /* medallion seal (SVG) */
  .seal { position: absolute; bottom: 56pt; left: 50%; margin-left: -33pt; width: 66pt; height: 66pt; }

  /* signatures */
  .sign { position: absolute; bottom: 64pt; width: 200pt; text-align: center; font-family: "DejaVu Sans", sans-serif; }
  .sign.left  { left: 70pt; }
  .sign.right { right: 70pt; }
  .sign .val { font-size: 11pt; color: {{ $ink }}; font-weight: bold; padding-bottom: 5pt; }
  .sign .ln { border-top: 1pt solid #64748b; }
  .sign .lbl { font-size: 9pt; color: #94a3b8; letter-spacing: 1px; margin-top: 4pt; text-transform: uppercase; }
</style>
</head>
<body>
<div class="page">
  <div class="mid"></div>
  <div class="card"></div>
  <div class="keyline"></div>
  <div class="corner tl"></div><div class="corner tr"></div>
  <div class="corner bl"></div><div class="corner br"></div>

  <div class="content">
    @if($logoPath)<img class="logo" src="{{ $logoPath }}">@endif
    <div class="company">{{ $company->name }}</div>

    <div class="ribbon">Certificate of {{ $typeLabel }}</div>

    <div class="title">{{ $award->title }}</div>
    <div class="pres">This certificate is proudly presented to</div>

    <div class="name">{{ $employee->full_name }}</div>
    <div class="name-rule"><div class="ln"></div><div class="dot"></div></div>

    <div class="reason">{{ $award->description ?: 'In recognition of outstanding contribution, commitment and excellence.' }}</div>
  </div>

  <div class="seal">
    <svg width="66" height="66" viewBox="0 0 66 66" xmlns="http://www.w3.org/2000/svg">
      <circle cx="33" cy="33" r="32" fill="{{ $gold }}"/>
      <circle cx="33" cy="33" r="28.5" fill="{{ $accent }}"/>
      <circle cx="33" cy="33" r="24" fill="none" stroke="#ffffff" stroke-width="1.4"/>
      <g transform="translate(21,21)">
        <path d="M12 2l2.9 6.3 6.9.8-5.1 4.7 1.4 6.8L12 17.8 5.9 20.6l1.4-6.8L2.2 9.1l6.9-.8z" fill="#ffd86b"/>
      </g>
    </svg>
  </div>

  <div class="sign left">
    <div class="val">{{ \Carbon\Carbon::parse($award->award_date)->format('d M Y') }}</div>
    <div class="ln"></div>
    <div class="lbl">Date</div>
  </div>
  <div class="sign right">
    <div class="val">{{ $award->issuer->name ?? 'Authorised Signatory' }}</div>
    <div class="ln"></div>
    <div class="lbl">Issued By</div>
  </div>
</div>
</body>
</html>
