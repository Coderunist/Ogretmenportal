import { useEffect, useRef } from 'react';

interface WavingTurkishFlagProps {
  width?: number;
  height?: number;
}

/**
 * Draws an authentic Turkish flag according to Turkish Flag Law No. 2893 proportions
 * (aspect ratio 3:2, official crimson #E30A17) onto a source offscreen canvas, then
 * animates a smooth fabric wave with realistic highlight/shadow folds.
 */
function drawFlatTurkishFlag(ctx: CanvasRenderingContext2D, w: number, h: number) {
  // Official Turkish flag crimson
  ctx.fillStyle = '#E30A17';
  ctx.fillRect(0, 0, w, h);

  // Proportions relative to height G = h
  const G = h;

  // Outer circle of crescent: center at (0.5G, 0.5G), radius 0.25G
  const outerCx = 0.5 * G;
  const outerCy = 0.5 * G;
  const outerR = 0.25 * G;

  // Inner circle of crescent: center at (0.5G + 0.0625G, 0.5G), radius 0.2G
  const innerCx = outerCx + 0.0625 * G;
  const innerCy = outerCy;
  const innerR = 0.2 * G;

  ctx.fillStyle = '#FFFFFF';
  ctx.beginPath();
  ctx.arc(outerCx, outerCy, outerR, 0, Math.PI * 2);
  ctx.fill();

  ctx.fillStyle = '#E30A17';
  ctx.beginPath();
  ctx.arc(innerCx, innerCy, innerR, 0, Math.PI * 2);
  ctx.fill();

  // 5-pointed star:
  // Center is at distance 1/3 G from inner circle left edge + star radius (0.125G) -> ~0.833G from hoist
  const starR = 0.125 * G;
  const starInnerR = starR * Math.sin(Math.PI / 10) / Math.sin((3 * Math.PI) / 10);
  const starCx = innerCx - innerR + (1 / 3) * G + starR;
  const starCy = outerCy;

  ctx.fillStyle = '#FFFFFF';
  ctx.beginPath();
  // One point directly faces the crescent (angle = Math.PI)
  const startAngle = Math.PI;
  for (let i = 0; i < 10; i++) {
    const r = i % 2 === 0 ? starR : starInnerR;
    const angle = startAngle + (i * Math.PI) / 5;
    const x = starCx + Math.cos(angle) * r;
    const y = starCy + Math.sin(angle) * r;
    if (i === 0) ctx.moveTo(x, y);
    else ctx.lineTo(x, y);
  }
  ctx.closePath();
  ctx.fill();
}

export default function WavingTurkishFlag({ width = 126, height = 84 }: WavingTurkishFlagProps) {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    const polePad = 10;
    const verticalPad = 12;
    const totalW = width + polePad + 8;
    const totalH = height + verticalPad * 2;

    canvas.width = Math.round(totalW * dpr);
    canvas.height = Math.round(totalH * dpr);
    canvas.style.width = `${totalW}px`;
    canvas.style.height = `${totalH}px`;

    // Offscreen crisp flat flag
    const srcCanvas = document.createElement('canvas');
    srcCanvas.width = Math.round(width * dpr);
    srcCanvas.height = Math.round(height * dpr);
    const srcCtx = srcCanvas.getContext('2d');
    if (!srcCtx) return;
    srcCtx.scale(dpr, dpr);
    drawFlatTurkishFlag(srcCtx, width, height);

    const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    let rafId = 0;

    const renderFrame = (timeMs: number) => {
      const phase = reducedMotion ? 1.1 : timeMs * 0.0032;

      ctx.save();
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      ctx.clearRect(0, 0, totalW, totalH);

      // Draw subtle metallic flagpole on left
      const poleX = 5;
      const poleGrad = ctx.createLinearGradient(poleX - 2, 0, poleX + 2, 0);
      poleGrad.addColorStop(0, '#94A3B8');
      poleGrad.addColorStop(0.5, '#E2E8F0');
      poleGrad.addColorStop(1, '#64748B');
      ctx.fillStyle = poleGrad;
      ctx.fillRect(poleX - 1.75, 4, 3.5, totalH - 6);

      // Gold finial sphere on top of pole
      const finialGrad = ctx.createRadialGradient(poleX - 1, 3.5, 0.5, poleX, 4.5, 4.5);
      finialGrad.addColorStop(0, '#FEF08A');
      finialGrad.addColorStop(0.6, '#D97706');
      finialGrad.addColorStop(1, '#92400E');
      ctx.fillStyle = finialGrad;
      ctx.beginPath();
      ctx.arc(poleX, 4.5, 3.8, 0, Math.PI * 2);
      ctx.fill();

      // Render waving cloth column by column
      const sliceWidth = 1;
      const flagStartX = poleX + 2;
      const baseTopY = verticalPad;

      for (let x = 0; x < width; x += sliceWidth) {
        const progress = x / width; // 0 at pole, 1 at flying edge
        // Smooth damping near flagpole so the hoist remains anchored
        const amplitude = Math.pow(progress, 1.15) * 6.5;
        const primaryWave = Math.sin(progress * Math.PI * 2.1 - phase) * amplitude;
        const secondaryWave =
          Math.sin(progress * Math.PI * 4.2 - phase * 1.45) * amplitude * 0.18;
        const dy = primaryWave + secondaryWave;

        // Derivative for fabric fold shading
        const slope =
          Math.cos(progress * Math.PI * 2.1 - phase) * progress * 0.85 +
          Math.cos(progress * Math.PI * 4.2 - phase * 1.45) * progress * 0.2;

        // Slight horizontal perspective foreshortening along wave
        const dx = flagStartX + x - Math.abs(slope) * 1.1;

        ctx.drawImage(
          srcCanvas,
          x * dpr,
          0,
          sliceWidth * dpr,
          height * dpr,
          dx,
          baseTopY + dy,
          sliceWidth + 0.5,
          height
        );

        // Apply subtle realistic cloth light/shadow fold
        if (slope > 0) {
          ctx.fillStyle = `rgba(255, 255, 255, ${Math.min(slope * 0.16, 0.18)})`;
          ctx.fillRect(dx, baseTopY + dy, sliceWidth + 0.5, height);
        } else {
          ctx.fillStyle = `rgba(15, 23, 42, ${Math.min(-slope * 0.22, 0.24)})`;
          ctx.fillRect(dx, baseTopY + dy, sliceWidth + 0.5, height);
        }
      }

      ctx.restore();

      if (!reducedMotion) {
        rafId = window.requestAnimationFrame(renderFrame);
      }
    };

    rafId = window.requestAnimationFrame(renderFrame);

    return () => {
      if (rafId) window.cancelAnimationFrame(rafId);
    };
  }, [width, height]);

  return (
    <div
      className="inline-flex items-center justify-center select-none"
      role="img"
      aria-label="Dalgalanan Türk Bayrağı"
    >
      <canvas ref={canvasRef} className="block drop-shadow-sm" />
    </div>
  );
}
