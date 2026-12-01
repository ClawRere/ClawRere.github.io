import React, { useEffect, useRef, useState } from 'react';

export type VisualStyle = 'solar' | 'planet' | 'flame' | 'butterfly' | 'particles';
export type PlanetType = 'moon' | 'mars' | 'neptune' | 'venus';

interface ImmersiveVisualizerProps {
  isPlaying: boolean;
  currentLyric: string;
  onTogglePlay: () => void;
}

const PLANETS: { id: PlanetType; label: string; base: string; dark: string; glow: string }[] = [
  { id: 'moon', label: '月球', base: '#e2e8f0', dark: '#475569', glow: 'rgba(226,232,240,0.35)' },
  { id: 'mars', label: '火星', base: '#e07a5f', dark: '#6b2d1f', glow: 'rgba(224,122,95,0.35)' },
  { id: 'neptune', label: '海王星', base: '#60a5fa', dark: '#1e3a8a', glow: 'rgba(96,165,250,0.35)' },
  { id: 'venus', label: '金星', base: '#fcd34d', dark: '#92400e', glow: 'rgba(252,211,77,0.35)' },
];

export const ImmersiveVisualizer: React.FC<ImmersiveVisualizerProps> = ({
  isPlaying,
  currentLyric,
  onTogglePlay,
}) => {
  const [style, setStyle] = useState<VisualStyle>('solar');
  const [planet, setPlanet] = useState<PlanetType>('moon');
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const playingRef = useRef(isPlaying);
  playingRef.current = isPlaying;

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const size = 340;
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    canvas.width = size * dpr;
    canvas.height = size * dpr;
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);

    const cx = size / 2;
    const cy = size / 2;
    const R = 104;

    // Pre-generate craters for planet mode
    const craters = Array.from({ length: 22 }, (_, i) => ({
      lon: (i * 1.37) % (Math.PI * 2),
      lat: ((i * 0.73) % 1.4) - 0.7,
      r: 5 + (i % 5) * 3.5,
      shade: 0.14 + (i % 3) * 0.08,
    }));

    // Pre-generate flame arcs
    const flames = Array.from({ length: 42 }, (_, i) => ({
      angle: (i / 42) * Math.PI * 2,
      radiusOffset: (Math.random() - 0.5) * 14,
      speed: 0.015 + Math.random() * 0.025,
      len: 0.45 + Math.random() * 0.9,
      width: 1.5 + Math.random() * 3.5,
      hue: 22 + Math.random() * 24,
    }));

    // Pre-generate butterflies
    const butterflies = Array.from({ length: 34 }, (_, i) => ({
      angle: (i / 34) * Math.PI * 2,
      radiusOffset: (Math.random() - 0.5) * 20,
      size: 4 + Math.random() * 9,
      speed: 0.004 + Math.random() * 0.007,
      flapPhase: Math.random() * Math.PI * 2,
      alpha: 0.5 + Math.random() * 0.5,
    }));

    // Pre-generate ring particles
    const ringDots = Array.from({ length: 220 }, () => ({
      angle: Math.random() * Math.PI * 2,
      radiusOffset: (Math.random() - 0.5) * 34,
      r: 0.7 + Math.random() * 1.5,
      speed: 0.003 + Math.random() * 0.008,
      twinkle: Math.random() * Math.PI * 2,
      warm: Math.random() > 0.45,
    }));

    let raf = 0;
    let rot = 0;

    const drawButterfly = (x: number, y: number, sz: number, ang: number, flap: number, alpha: number) => {
      ctx.save();
      ctx.translate(x, y);
      ctx.rotate(ang + Math.PI / 2);
      const wingScale = 0.45 + 0.55 * Math.abs(Math.sin(flap));
      ctx.fillStyle = `rgba(235, 245, 255, ${alpha.toFixed(2)})`;
      ctx.shadowColor = 'rgba(200, 225, 255, 0.85)';
      ctx.shadowBlur = 10;

      // Left & Right wings
      for (const dir of [-1, 1]) {
        ctx.beginPath();
        ctx.ellipse(dir * sz * 0.52 * wingScale, -sz * 0.18, sz * 0.55 * wingScale, sz * 0.36, dir * 0.35, 0, Math.PI * 2);
        ctx.fill();
        ctx.beginPath();
        ctx.ellipse(dir * sz * 0.38 * wingScale, sz * 0.3, sz * 0.36 * wingScale, sz * 0.25, -dir * 0.3, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.restore();
    };

    const tick = () => {
      const playing = playingRef.current;
      rot += playing ? 0.012 : 0.004;
      ctx.clearRect(0, 0, size, size);

      if (style === 'planet') {
        const cfg = PLANETS.find((p) => p.id === planet) || PLANETS[0];

        // Outer soft halo
        ctx.save();
        ctx.shadowColor = cfg.glow;
        ctx.shadowBlur = playing ? 36 : 20;
        ctx.beginPath();
        ctx.arc(cx, cy, R, 0, Math.PI * 2);
        const grad = ctx.createRadialGradient(cx - R * 0.32, cy - R * 0.32, R * 0.1, cx, cy, R);
        grad.addColorStop(0, cfg.base);
        grad.addColorStop(0.65, cfg.dark);
        grad.addColorStop(1, '#090b10');
        ctx.fillStyle = grad;
        ctx.fill();
        ctx.restore();

        // Clip to sphere for rotating surface craters / bands
        ctx.save();
        ctx.beginPath();
        ctx.arc(cx, cy, R, 0, Math.PI * 2);
        ctx.clip();

        if (planet === 'neptune' || planet === 'venus') {
          for (let b = -3; b <= 3; b++) {
            const by = cy + b * 22 + Math.sin(rot * 1.5 + b) * 4;
            ctx.fillStyle = 'rgba(255,255,255,0.06)';
            ctx.fillRect(cx - R, by, R * 2, 8);
          }
        }

        for (const c of craters) {
          const lon = c.lon + rot;
          const vis = Math.cos(lon);
          if (vis > -0.1) {
            const px = cx + Math.sin(lon) * Math.cos(c.lat) * R * 0.92;
            const py = cy + Math.sin(c.lat) * R * 0.92;
            ctx.beginPath();
            ctx.ellipse(px, py, c.r * Math.max(0.2, vis), c.r * 0.82, 0, 0, Math.PI * 2);
            ctx.fillStyle = `rgba(10, 14, 24, ${(c.shade * Math.max(0.1, vis)).toFixed(3)})`;
            ctx.fill();
          }
        }

        // Terminator shadow
        const shadow = ctx.createLinearGradient(cx - R, cy, cx + R, cy + R * 0.4);
        shadow.addColorStop(0, 'rgba(0,0,0,0)');
        shadow.addColorStop(0.65, 'rgba(0,0,0,0.25)');
        shadow.addColorStop(1, 'rgba(0,0,0,0.82)');
        ctx.fillStyle = shadow;
        ctx.fillRect(cx - R, cy - R, R * 2, R * 2);
        ctx.restore();
      } else if (style === 'flame') {
        ctx.save();
        ctx.globalCompositeOperation = 'lighter';
        for (const f of flames) {
          f.angle += f.speed * (playing ? 1.6 : 0.7);
          const rr = R + f.radiusOffset + Math.sin(rot * 3 + f.angle * 2) * (playing ? 5 : 2);
          ctx.beginPath();
          ctx.arc(cx, cy, rr, f.angle, f.angle + f.len);
          ctx.strokeStyle = `hsla(${f.hue}, 100%, 58%, ${playing ? 0.45 : 0.28})`;
          ctx.lineWidth = f.width;
          ctx.shadowColor = `hsla(${f.hue}, 100%, 55%, 0.8)`;
          ctx.shadowBlur = 14;
          ctx.stroke();
        }
        ctx.restore();
      } else if (style === 'butterfly') {
        ctx.save();
        ctx.beginPath();
        ctx.arc(cx, cy, R, 0, Math.PI * 2);
        ctx.strokeStyle = 'rgba(200, 220, 255, 0.14)';
        ctx.lineWidth = 10;
        ctx.shadowColor = 'rgba(180, 210, 255, 0.45)';
        ctx.shadowBlur = 18;
        ctx.stroke();
        ctx.restore();

        for (const b of butterflies) {
          b.angle += b.speed * (playing ? 1.5 : 0.7);
          b.flapPhase += playing ? 0.18 : 0.08;
          const rr = R + b.radiusOffset + Math.sin(b.flapPhase * 0.5) * 4;
          const bx = cx + Math.cos(b.angle) * rr;
          const by = cy + Math.sin(b.angle) * rr;
          drawButterfly(bx, by, b.size, b.angle, b.flapPhase, b.alpha);
        }
      } else if (style === 'particles') {
        for (const d of ringDots) {
          d.angle += d.speed * (playing ? 1.5 : 0.7);
          d.twinkle += playing ? 0.09 : 0.04;
          const rr = R + d.radiusOffset + Math.sin(d.twinkle) * 3;
          const dx = cx + Math.cos(d.angle) * rr;
          const dy = cy + Math.sin(d.angle) * rr;
          const a = 0.25 + 0.65 * Math.abs(Math.sin(d.twinkle));
          ctx.fillStyle = d.warm
            ? `rgba(253, 224, 140, ${a.toFixed(2)})`
            : `rgba(226, 232, 240, ${a.toFixed(2)})`;
          ctx.beginPath();
          ctx.arc(dx, dy, d.r, 0, Math.PI * 2);
          ctx.fill();
        }
      }

      raf = requestAnimationFrame(tick);
    };

    raf = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(raf);
  }, [style, planet]);

  return (
    <div className="relative w-full h-full flex flex-col items-center justify-center px-6 overflow-hidden">
      {/* Center Rotating Planet / Fullscreen Solar System / Pure Ring */}
      {style === 'solar' ? (
        <div
          onClick={onTogglePlay}
          className="absolute inset-0 flex items-center justify-center overflow-hidden"
        >
          <iframe
            src="/effects/solar_animation/widget.html"
            title="太阳系星球运行动画"
            scrolling="no"
            className="w-[125vw] h-[125vh] min-w-[900px] min-h-[700px] scale-[1.25] sm:scale-[1.45] border-0 bg-transparent pointer-events-none"
          />
        </div>
      ) : (
        <div onClick={onTogglePlay} className="relative flex items-center justify-center">
          <canvas ref={canvasRef} className="w-[290px] h-[290px] sm:w-[340px] sm:h-[340px]" />
        </div>
      )}

      {/* Single Current Lyric Line Only */}
      <div
        className={`relative z-20 max-w-xl text-center px-4 min-h-[2.5rem] flex items-center justify-center ${
          style === 'solar' ? 'mt-auto mb-6' : 'mt-4'
        }`}
      >
        <p className="text-base sm:text-xl font-medium text-white/95 tracking-wide drop-shadow-[0_0_16px_rgba(0,0,0,0.95)] transition-all duration-300">
          {currentLyric}
        </p>
      </div>

      {/* Right-Side Minimal Style & Planet Switcher */}
      <div
        onClick={(e) => e.stopPropagation()}
        className="absolute right-4 sm:right-8 top-1/2 -translate-y-1/2 z-20 flex flex-col items-end gap-2"
      >
        <div className="flex flex-col gap-1.5 p-1.5 rounded-2xl border border-white/12 bg-[#0a0c13]/80 backdrop-blur-xl">
          {[
            { id: 'solar' as const, label: '太阳系' },
            { id: 'planet' as const, label: '星球' },
            { id: 'flame' as const, label: '火焰光环' },
            { id: 'butterfly' as const, label: '蝴蝶光环' },
            { id: 'particles' as const, label: '粒子光环' },
          ].map((item) => (
            <button
              key={item.id}
              type="button"
              onClick={() => setStyle(item.id)}
              className={`px-3 py-1.5 rounded-xl text-[11px] font-medium transition-all border ${
                style === item.id
                  ? 'bg-white/14 border-white/40 text-white'
                  : 'bg-transparent border-transparent text-white/55 hover:text-white hover:bg-white/6'
              }`}
            >
              {item.label}
            </button>
          ))}
        </div>

        {/* Sub-switcher for different planets when in Planet mode */}
        {style === 'planet' && (
          <div className="flex flex-col gap-1 p-1.5 rounded-2xl border border-white/10 bg-[#0a0c13]/75 backdrop-blur-xl">
            {PLANETS.map((p) => (
              <button
                key={p.id}
                type="button"
                onClick={() => setPlanet(p.id)}
                className={`px-2.5 py-1 rounded-lg text-[10px] transition-all border ${
                  planet === p.id
                    ? 'bg-white/14 border-white/35 text-white'
                    : 'bg-transparent border-transparent text-white/50 hover:text-white'
                }`}
              >
                {p.label}
              </button>
            ))}
          </div>
        )}
      </div>
    </div>
  );
};
