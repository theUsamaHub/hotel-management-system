import { useEffect, useState } from 'react';
import { flushSync } from 'react-dom';
import { Moon, Sun } from 'lucide-react';

const KEY = 'luxurystay-theme';
const LEGACY_KEY = 'theme';
const EVENT = 'luxurystay-theme-change';

function readTheme() {
  try {
    const saved = localStorage.getItem(KEY) || localStorage.getItem(LEGACY_KEY);
    return saved === 'dark' || saved === 'light' ? saved : 'dark';
  } catch {
    return 'dark';
  }
}

function applyTheme(next) {
  document.documentElement.dataset.theme = next;
  try {
    localStorage.setItem(KEY, next);
    localStorage.setItem(LEGACY_KEY, next);
  } catch {
    /* storage unavailable — theme still applies for this session */
  }
}

/**
 * Paints a ragged ink blot (solid core, torn edge, splatter and drips) on a
 * canvas and returns it as a data URL. It is used as a CSS mask that grows
 * from the toggle button, so the new theme "bleeds" across the page.
 */
function inkMask(size = 640) {
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d');
  if (!ctx) return '';
  const c = size / 2;
  const rand = (min, max) => min + Math.random() * (max - min);
  ctx.fillStyle = '#000';

  const blob = (cx, cy, radius, roughness, points = 72) => {
    const phase = [rand(0, 6.28), rand(0, 6.28), rand(0, 6.28)];
    ctx.beginPath();
    for (let i = 0; i <= points; i += 1) {
      const a = (i / points) * Math.PI * 2;
      const wobble =
        Math.sin(a * 3 + phase[0]) * 0.08 + Math.sin(a * 7 + phase[1]) * 0.05 + Math.sin(a * 13 + phase[2]) * 0.03;
      const r = radius * (1 + wobble + rand(-roughness, roughness));
      const x = cx + Math.cos(a) * r;
      const y = cy + Math.sin(a) * r;
      if (i === 0) ctx.moveTo(x, y);
      else ctx.lineTo(x, y);
    }
    ctx.closePath();
    ctx.fill();
  };

  blob(c, c, size * 0.34, 0.05, 140);
  // Torn lobes around the edge.
  for (let i = 0; i < 16; i += 1) {
    const a = rand(0, Math.PI * 2);
    const d = size * rand(0.3, 0.38);
    blob(c + Math.cos(a) * d, c + Math.sin(a) * d, size * rand(0.03, 0.08), 0.18, 36);
  }
  // Drips / streaks shooting out.
  for (let i = 0; i < 9; i += 1) {
    const a = rand(0, Math.PI * 2);
    const from = size * 0.3;
    const to = size * rand(0.4, 0.48);
    ctx.lineCap = 'round';
    ctx.lineWidth = size * rand(0.008, 0.022);
    ctx.beginPath();
    ctx.moveTo(c + Math.cos(a) * from, c + Math.sin(a) * from);
    ctx.lineTo(c + Math.cos(a) * to, c + Math.sin(a) * to);
    ctx.stroke();
    blob(c + Math.cos(a) * to, c + Math.sin(a) * to, ctx.lineWidth * 0.9, 0.2, 18);
  }
  // Fine splatter.
  for (let i = 0; i < 60; i += 1) {
    const a = rand(0, Math.PI * 2);
    const d = size * rand(0.36, 0.49);
    blob(c + Math.cos(a) * d, c + Math.sin(a) * d, size * rand(0.002, 0.009), 0.25, 12);
  }
  return canvas.toDataURL('image/png');
}

export function useTheme() {
  const [theme, setThemeState] = useState(readTheme);

  useEffect(() => {
    // Apply whatever index.html restored (or the default) on mount.
    applyTheme(theme);

    const onThemeEvent = (e) => setThemeState(e.detail);
    const onStorage = (e) => {
      if (e.key === KEY || e.key === LEGACY_KEY) setThemeState(readTheme());
    };
    window.addEventListener(EVENT, onThemeEvent);
    window.addEventListener('storage', onStorage);
    return () => {
      window.removeEventListener(EVENT, onThemeEvent);
      window.removeEventListener('storage', onStorage);
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  /** `origin` is the viewport point ({ x, y }) the ink spreads from. */
  const setTheme = (next, origin) => {
    const root = document.documentElement;
    const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

    const commitTheme = () => {
      applyTheme(next);
      flushSync(() => {
        setThemeState(next);
        window.dispatchEvent(new CustomEvent(EVENT, { detail: next }));
      });
    };

    if (!reducedMotion && typeof document.startViewTransition === 'function') {
      const x = origin?.x ?? window.innerWidth - 40;
      const y = origin?.y ?? 40;
      const reach = Math.hypot(Math.max(x, window.innerWidth - x), Math.max(y, window.innerHeight - y));
      const mask = inkMask();
      if (mask) {
        root.style.setProperty('--ink-mask', `url(${mask})`);
        root.style.setProperty('--ink-x', `${x}px`);
        root.style.setProperty('--ink-y', `${y}px`);
        // The blot's solid core is ~34% of the image, so scale until it covers the far corner.
        root.style.setProperty('--ink-size', `${Math.ceil(reach * 3.2)}px`);
        root.classList.add('vh-ink');
      }
      const transition = document.startViewTransition(commitTheme);
      transition.finished.finally(() => root.classList.remove('vh-ink'));
      return;
    }

    if (!reducedMotion) root.classList.add('theme-transitioning');
    commitTheme();
    if (!reducedMotion) {
      window.setTimeout(() => root.classList.remove('theme-transitioning'), 950);
    }
  };

  return [theme, setTheme];
}

export default function ThemeToggle({ className = '' }) {
  const [theme, setTheme] = useTheme();
  const isLight = theme === 'light';
  const label = isLight ? 'Switch to dark mode' : 'Switch to light mode';

  function toggle(event) {
    const rect = event.currentTarget.getBoundingClientRect();
    setTheme(isLight ? 'dark' : 'light', { x: rect.left + rect.width / 2, y: rect.top + rect.height / 2 });
  }

  return (
    <button type="button" className={`theme-toggle ${className}`.trim()} onClick={toggle} aria-label={label} title={label}>
      <span key={theme} className="theme-toggle-icon" aria-hidden="true">
        {isLight ? <Moon size={17} /> : <Sun size={17} />}
      </span>
    </button>
  );
}
