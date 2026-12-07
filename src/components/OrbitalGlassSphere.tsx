import React, { useEffect, useRef } from 'react';

interface SpherePoint {
  x: number;
  y: number;
  z: number;
  hue: 'teal' | 'blue' | 'purple';
  size: number;
}

interface AmbientParticle {
  x: number;
  y: number;
  vx: number;
  vy: number;
  radius: number;
  alpha: number;
  color: string;
}

export const OrbitalGlassSphere: React.FC = () => {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const pointerRef = useRef<{ x: number; y: number }>({ x: 0, y: 0 });

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const prefersReducedMotion = window.matchMedia(
      '(prefers-reduced-motion: reduce)'
    ).matches;

    let width = 460;
    let height = 460;
    let dpr = Math.min(window.devicePixelRatio || 1, 2);

    const updateSize = () => {
      const parent = canvas.parentElement;
      if (!parent) return;
      const rect = parent.getBoundingClientRect();
      width = Math.max(280, Math.floor(rect.width));
      height = Math.max(280, Math.floor(rect.height));
      dpr = Math.min(window.devicePixelRatio || 1, 2);
      canvas.width = width * dpr;
      canvas.height = height * dpr;
      canvas.style.width = `${width}px`;
      canvas.style.height = `${height}px`;
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    };

    updateSize();
    const resizeObserver = new ResizeObserver(updateSize);
    if (canvas.parentElement) resizeObserver.observe(canvas.parentElement);

    // Fibonacci sphere lattice points
    const numPoints = 110;
    const points: SpherePoint[] = [];
    const goldenAngle = Math.PI * (3 - Math.sqrt(5));
    const hues: Array<'teal' | 'blue' | 'purple'> = ['teal', 'blue', 'purple'];

    for (let i = 0; i < numPoints; i++) {
      const y = 1 - (i / (numPoints - 1)) * 2;
      const radiusAtY = Math.sqrt(1 - y * y);
      const theta = goldenAngle * i;
      points.push({
        x: Math.cos(theta) * radiusAtY,
        y,
        z: Math.sin(theta) * radiusAtY,
        hue: hues[i % 3],
        size: i % 5 === 0 ? 2.6 : 1.7,
      });
    }

    // Subtle drifting ambient particles
    const particleColors = ['45, 212, 191', '56, 189, 248', '168, 85, 247'];
    const particles: AmbientParticle[] = Array.from({ length: 34 }, (_, idx) => ({
      x: Math.random() * width,
      y: Math.random() * height,
      vx: (Math.random() - 0.5) * 0.28,
      vy: (Math.random() - 0.5) * 0.28,
      radius: 1 + Math.random() * 1.6,
      alpha: 0.22 + Math.random() * 0.4,
      color: particleColors[idx % particleColors.length],
    }));

    let rotY = 0.4;
    let rotX = 0.22;
    let rafId = 0;

    const renderFrame = () => {
      ctx.clearRect(0, 0, width, height);

      const cx = width / 2;
      const cy = height / 2;
      const sphereRadius = Math.min(width, height) * 0.34;

      // Ambient drifting particles
      for (const p of particles) {
        if (!prefersReducedMotion) {
          p.x += p.vx;
          p.y += p.vy;
          if (p.x < 0) p.x = width;
          if (p.x > width) p.x = 0;
          if (p.y < 0) p.y = height;
          if (p.y > height) p.y = 0;
        }
        ctx.beginPath();
        ctx.arc(p.x, p.y, p.radius, 0, Math.PI * 2);
        ctx.fillStyle = `rgba(${p.color}, ${p.alpha})`;
        ctx.fill();
      }

      // Gentle pointer influence + continuous rotation
      const targetRotX = 0.22 + pointerRef.current.y * 0.25;
      if (!prefersReducedMotion) {
        rotY += 0.0042;
        rotX += (targetRotX - rotX) * 0.04;
      }

      const cosY = Math.cos(rotY);
      const sinY = Math.sin(rotY);
      const cosX = Math.cos(rotX);
      const sinX = Math.sin(rotX);

      // Transform 3D points
      const projected = points.map((pt) => {
        // Rotate Y
        const x1 = pt.x * cosY - pt.z * sinY;
        const z1 = pt.x * sinY + pt.z * cosY;
        // Rotate X
        const y2 = pt.y * cosX - z1 * sinX;
        const z2 = pt.y * sinX + z1 * cosX;

        const perspective = 2.6 / (2.6 - z2);
        return {
          sx: cx + x1 * sphereRadius * perspective,
          sy: cy + y2 * sphereRadius * perspective,
          z: z2,
          scale: perspective,
          hue: pt.hue,
          size: pt.size,
        };
      });

      // Outer atmospheric glow behind glass sphere
      const halo = ctx.createRadialGradient(
        cx - sphereRadius * 0.22,
        cy - sphereRadius * 0.25,
        sphereRadius * 0.15,
        cx,
        cy,
        sphereRadius * 1.45
      );
      halo.addColorStop(0, 'rgba(56, 189, 248, 0.24)');
      halo.addColorStop(0.45, 'rgba(139, 92, 246, 0.14)');
      halo.addColorStop(0.75, 'rgba(20, 184, 166, 0.08)');
      halo.addColorStop(1, 'rgba(5, 10, 24, 0)');
      ctx.fillStyle = halo;
      ctx.beginPath();
      ctx.arc(cx, cy, sphereRadius * 1.45, 0, Math.PI * 2);
      ctx.fill();

      // Subtle connecting lattice lines between nearby front-facing nodes
      ctx.lineWidth = 0.65;
      for (let i = 0; i < projected.length; i++) {
        const a = projected[i];
        if (a.z < -0.25) continue;
        for (let j = i + 1; j < projected.length; j++) {
          const b = projected[j];
          if (b.z < -0.25) continue;
          const dx = a.sx - b.sx;
          const dy = a.sy - b.sy;
          const distSq = dx * dx + dy * dy;
          const maxDist = sphereRadius * 0.48;
          if (distSq < maxDist * maxDist) {
            const alpha = (1 - Math.sqrt(distSq) / maxDist) * 0.22 * ((a.z + 1) * 0.5);
            ctx.strokeStyle = `rgba(56, 189, 248, ${alpha.toFixed(3)})`;
            ctx.beginPath();
            ctx.moveTo(a.sx, a.sy);
            ctx.lineTo(b.sx, b.sy);
            ctx.stroke();
          }
        }
      }

      // Draw back points first, then glass sphere shell, then front points
      projected.sort((a, b) => a.z - b.z);

      for (const p of projected) {
        if (p.z >= 0) continue;
        const depthAlpha = 0.18 + (p.z + 1) * 0.25;
        const color =
          p.hue === 'teal'
            ? `rgba(45, 212, 191, ${depthAlpha})`
            : p.hue === 'blue'
            ? `rgba(56, 189, 248, ${depthAlpha})`
            : `rgba(168, 85, 247, ${depthAlpha})`;
        ctx.fillStyle = color;
        ctx.beginPath();
        ctx.arc(p.sx, p.sy, p.size * p.scale * 0.85, 0, Math.PI * 2);
        ctx.fill();
      }

      // Translucent glass sphere core
      const glassBody = ctx.createRadialGradient(
        cx - sphereRadius * 0.34,
        cy - sphereRadius * 0.34,
        sphereRadius * 0.08,
        cx,
        cy,
        sphereRadius
      );
      glassBody.addColorStop(0, 'rgba(186, 230, 253, 0.22)');
      glassBody.addColorStop(0.35, 'rgba(20, 184, 166, 0.11)');
      glassBody.addColorStop(0.75, 'rgba(30, 58, 138, 0.18)');
      glassBody.addColorStop(1, 'rgba(139, 92, 246, 0.25)');

      ctx.beginPath();
      ctx.arc(cx, cy, sphereRadius, 0, Math.PI * 2);
      ctx.fillStyle = glassBody;
      ctx.fill();

      // Iridescent glass rim
      const rimGrad = ctx.createLinearGradient(
        cx - sphereRadius,
        cy - sphereRadius,
        cx + sphereRadius,
        cy + sphereRadius
      );
      rimGrad.addColorStop(0, 'rgba(94, 234, 212, 0.65)');
      rimGrad.addColorStop(0.5, 'rgba(56, 189, 248, 0.35)');
      rimGrad.addColorStop(1, 'rgba(168, 85, 247, 0.65)');
      ctx.strokeStyle = rimGrad;
      ctx.lineWidth = 1.5;
      ctx.stroke();

      // Specular crescent highlight on upper-left glass surface
      ctx.save();
      ctx.beginPath();
      ctx.ellipse(
        cx - sphereRadius * 0.35,
        cy - sphereRadius * 0.38,
        sphereRadius * 0.34,
        sphereRadius * 0.16,
        -Math.PI / 4,
        0,
        Math.PI * 2
      );
      const specGrad = ctx.createRadialGradient(
        cx - sphereRadius * 0.35,
        cy - sphereRadius * 0.38,
        1,
        cx - sphereRadius * 0.35,
        cy - sphereRadius * 0.38,
        sphereRadius * 0.34
      );
      specGrad.addColorStop(0, 'rgba(255, 255, 255, 0.42)');
      specGrad.addColorStop(1, 'rgba(255, 255, 255, 0)');
      ctx.fillStyle = specGrad;
      ctx.fill();
      ctx.restore();

      // Front-facing glowing nodes
      for (const p of projected) {
        if (p.z < 0) continue;
        const depthAlpha = 0.5 + p.z * 0.48;
        const color =
          p.hue === 'teal'
            ? `rgba(94, 234, 212, ${depthAlpha})`
            : p.hue === 'blue'
            ? `rgba(125, 211, 252, ${depthAlpha})`
            : `rgba(192, 132, 252, ${depthAlpha})`;
        ctx.fillStyle = color;
        ctx.beginPath();
        ctx.arc(p.sx, p.sy, p.size * p.scale, 0, Math.PI * 2);
        ctx.fill();
      }

      if (!prefersReducedMotion) {
        rafId = requestAnimationFrame(renderFrame);
      }
    };

    renderFrame();

    const handlePointerMove = (e: PointerEvent) => {
      const rect = canvas.getBoundingClientRect();
      const nx = ((e.clientX - rect.left) / Math.max(1, rect.width) - 0.5) * 2;
      const ny = ((e.clientY - rect.top) / Math.max(1, rect.height) - 0.5) * 2;
      pointerRef.current = { x: nx, y: ny };
    };

    window.addEventListener('pointermove', handlePointerMove, { passive: true });

    return () => {
      cancelAnimationFrame(rafId);
      resizeObserver.disconnect();
      window.removeEventListener('pointermove', handlePointerMove);
    };
  }, []);

  return (
    <div className="relative w-full max-w-[440px] aspect-square mx-auto flex items-center justify-center select-none">
      {/* Subtle tilted orbital CSS rings */}
      <div
        className="pointer-events-none absolute inset-[9%] rounded-full border border-cyan-400/20 animate-[spin_26s_linear_infinite]"
        style={{ transform: 'rotateX(68deg) rotateY(14deg)' }}
        aria-hidden="true"
      />
      <div
        className="pointer-events-none absolute inset-[3%] rounded-full border border-violet-400/20 animate-[spin_36s_linear_infinite_reverse]"
        style={{ transform: 'rotateX(72deg) rotateY(-24deg)' }}
        aria-hidden="true"
      />
      <canvas
        ref={canvasRef}
        className="relative z-10 w-full h-full"
        aria-label="Interactive 3D dimensional glass sphere visualization"
      />
    </div>
  );
};
