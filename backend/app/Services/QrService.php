<?php

namespace App\Services;

use BaconQrCode\Renderer\Image\SvgImageBackEnd;
use BaconQrCode\Renderer\ImageRenderer;
use BaconQrCode\Renderer\RendererStyle\RendererStyle;
use BaconQrCode\Writer;

/**
 * Generates QR codes as SVG (pure PHP — no Imagick/GD dependency), suitable
 * for both the browser and dompdf.
 */
class QrService
{
    public function svg(string $data, int $size = 220): string
    {
        $renderer = new ImageRenderer(new RendererStyle($size, 1), new SvgImageBackEnd());
        return (new Writer($renderer))->writeString($data);
    }

    public function svgDataUri(string $data, int $size = 220): string
    {
        return 'data:image/svg+xml;base64,' . base64_encode($this->svg($data, $size));
    }
}
