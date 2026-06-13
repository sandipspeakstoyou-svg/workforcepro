@php
  $t = $card['template'];
  $primary = $t->primary_color ?: '#4f46e5';
  $secondary = $t->secondary_color ?: '#0f172a';
  $text = $t->text_color ?: '#0f172a';
  $landscape = $card['orientation'] === 'landscape';
  $emp = $card['employee'];
  $co = $card['company'];
@endphp
<!DOCTYPE html>
<html>
<head>
<meta charset="utf-8">
<style>
  @page { margin: 0; }
  * { font-family: DejaVu Sans, sans-serif; box-sizing: border-box; }
  body { margin: 0; padding: 0; color: {{ $text }}; }
  .card { width: 100%; height: 100%; position: relative; overflow: hidden; }
  .band { background: {{ $primary }}; color: #fff; padding: 6px 8px; }
  .co { font-size: 8px; font-weight: bold; }
  .photo { background: #e5e7eb; border: 1px solid #d1d5db; }
  .name { font-size: 11px; font-weight: bold; color: {{ $secondary }}; }
  .code { font-size: 8px; color: #6b7280; }
  .row td { font-size: 7px; padding: 1px 0; vertical-align: top; }
  .row .k { color: #6b7280; width: 42px; }
  .footer { position: absolute; bottom: 0; left: 0; right: 0; background: {{ $secondary }}; color: #fff; font-size: 5.5px; text-align: center; padding: 2px; }
  img.logo { height: 16px; }
  img.qr { width: 100%; height: auto; }
</style>
</head>
<body>
<div class="card">
  @if($landscape)
    {{-- ===== LANDSCAPE ===== --}}
    <div class="band">
      <table style="width:100%"><tr>
        <td>@if($t->show_logo && $co['logo_path'])<img class="logo" src="{{ $co['logo_path'] }}">@else<span class="co">{{ $co['name'] }}</span>@endif</td>
        <td style="text-align:right" class="co">EMPLOYEE ID</td>
      </tr></table>
    </div>
    <table style="width:100%; padding:6px 8px;"><tr>
      @if($t->show_photo)
      <td style="width:54px;">
        @if($emp['photo_path'])<img class="photo" src="{{ $emp['photo_path'] }}" style="width:50px;height:60px;">
        @else<div class="photo" style="width:50px;height:60px;"></div>@endif
      </td>
      @endif
      <td style="vertical-align:top;">
        <div class="name">{{ $emp['name'] }}</div>
        <div class="code">{{ $emp['code'] }}</div>
        <table class="row" style="margin-top:3px;">
          @foreach($card['fields'] as $f)
            <tr><td class="k">{{ $f['label'] }}</td><td>: {{ $f['value'] }}</td></tr>
          @endforeach
        </table>
      </td>
      @if($t->show_qr)
      <td style="width:48px; vertical-align:top; text-align:right;">
        <img class="qr" src="{{ $card['qr'] }}" style="width:46px;">
      </td>
      @endif
    </tr></table>
  @else
    {{-- ===== PORTRAIT ===== --}}
    <div class="band" style="text-align:center;">
      @if($t->show_logo && $co['logo_path'])<img class="logo" src="{{ $co['logo_path'] }}" style="height:18px;">
      @else<div class="co">{{ $co['name'] }}</div>@endif
    </div>
    <div style="text-align:center; padding:6px 8px;">
      @if($t->show_photo)
        @if($emp['photo_path'])<img class="photo" src="{{ $emp['photo_path'] }}" style="width:58px;height:70px;">
        @else<div class="photo" style="width:58px;height:70px; margin:0 auto;"></div>@endif
      @endif
      <div class="name" style="margin-top:5px;">{{ $emp['name'] }}</div>
      <div class="code">{{ $emp['code'] }}</div>
    </div>
    <table class="row" style="width:100%; padding:0 10px;">
      @foreach($card['fields'] as $f)
        <tr><td class="k">{{ $f['label'] }}</td><td>: {{ $f['value'] }}</td></tr>
      @endforeach
    </table>
    @if($t->show_qr)
    <div style="text-align:center; margin-top:5px;">
      <img class="qr" src="{{ $card['qr'] }}" style="width:62px;">
    </div>
    @endif
  @endif

  <div class="footer">{{ $t->footer_note ?: ('If found, please return to ' . $co['name']) }}</div>
</div>
</body>
</html>
