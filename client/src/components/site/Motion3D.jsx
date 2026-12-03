import { useEffect, useRef } from 'react';

const clamp01 = (value) => Math.min(1, Math.max(0, value));
const reducedMotion = () =>
  typeof window !== 'undefined' && window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;

/**
 * Writes a 0–1 scroll progress into the CSS variable `--p` on the element.
 * No React re-renders: CSS does all the animating from that one number.
 */
export function useScrollVar(ref, compute) {
  useEffect(() => {
    const el = ref.current;
    if (!el) return undefined;
    if (reducedMotion()) {
      el.style.setProperty('--p', '1');
      return undefined;
    }
    let frame = 0;
    const update = () => {
      frame = 0;
      const rect = el.getBoundingClientRect();
      el.style.setProperty('--p', clamp01(compute(rect, window.innerHeight)).toFixed(4));
    };
    const schedule = () => {
      if (!frame) frame = requestAnimationFrame(update);
    };
    update();
    window.addEventListener('scroll', schedule, { passive: true });
    window.addEventListener('resize', schedule);
    return () => {
      cancelAnimationFrame(frame);
      window.removeEventListener('scroll', schedule);
      window.removeEventListener('resize', schedule);
    };
  }, [ref, compute]);
}

const wordsProgress = (rect, vh) => (vh * 0.85 - rect.top) / (rect.height + vh * 0.3);
export const stickyProgress = (rect, vh) => -rect.top / Math.max(1, rect.height - vh);
/** 0 while the element's top is at the top of the screen, 1 once it has scrolled fully away. */
export const leaveProgress = (rect) => -rect.top / Math.max(1, rect.height);

/**
 * A statement whose words light up one after another while it scrolls
 * through the viewport. Wrap words in *asterisks* to emphasise them.
 */
export function ScrollWords({ eyebrow, text }) {
  const ref = useRef(null);
  useScrollVar(ref, wordsProgress);
  // *Emphasis* may span several words, so track it across tokens.
  let inside = false;
  const words = text
    .split(/\s+/)
    .filter(Boolean)
    .map((token) => {
      if (token.startsWith('*')) inside = true;
      const strong = inside;
      if (/\*[.,!?]?$/.test(token)) inside = false;
      return { word: token.replace(/\*/g, ''), strong };
    });
  return (
    <section className="vh-section vh-words-section">
      <div className="vh-wrap">
        {eyebrow && <span className="vh-eyebrow vh-words-eyebrow">{eyebrow}</span>}
        <p ref={ref} className="vh-words" style={{ '--n': words.length }} aria-label={text.replace(/\*/g, '')}>
          {words.map(({ word, strong }, index) => (
            <span key={`${word}-${index}`} aria-hidden="true" className={strong ? 'is-strong' : undefined} style={{ '--i': index }}>
              {word}{' '}
            </span>
          ))}
        </p>
      </div>
    </section>
  );
}

/**
 * Sticky scroll scene: a small image tilted back in 3D grows into a
 * full-bleed frame as you scroll, then the headline resolves on top.
 */
export function ExpandShowcase({ image, eyebrow, title, children }) {
  const ref = useRef(null);
  useScrollVar(ref, stickyProgress);
  return (
    <section ref={ref} className="vh-expand">
      <div className="vh-expand-sticky">
        <div className="vh-expand-frame">
          <img src={image} alt="" loading="lazy" />
          <div className="vh-expand-copy">
            {eyebrow && <span className="vh-eyebrow">{eyebrow}</span>}
            <h2>{title}</h2>
            {children}
          </div>
        </div>
      </div>
    </section>
  );
}

/**
 * Pointer-driven 3D: elements marked `data-tilt` lean toward the cursor and
 * the hero gets a gentle depth parallax. Mounted once in the public layout.
 */
export function useTilt3D() {
  useEffect(() => {
    if (reducedMotion() || !window.matchMedia?.('(pointer: fine)').matches) return undefined;
    let active = null;
    let frame = 0;
    let last = null;

    const reset = (el) => {
      el.style.transform = '';
      el.style.removeProperty('--gx');
      el.style.removeProperty('--gy');
      el.classList.remove('is-tilting');
    };

    const apply = () => {
      frame = 0;
      if (!last) return;
      const { target, x, y } = last;
      const tilt = target.closest?.('[data-tilt]');
      if (active && active !== tilt) reset(active);
      active = tilt || null;
      if (tilt) {
        const r = tilt.getBoundingClientRect();
        const px = (x - r.left) / r.width - 0.5;
        const py = (y - r.top) / r.height - 0.5;
        const max = Number(tilt.dataset.tilt) || 8;
        tilt.classList.add('is-tilting');
        tilt.style.transform = `perspective(1100px) rotateX(${(-py * max).toFixed(2)}deg) rotateY(${(px * max).toFixed(2)}deg) translateZ(0)`;
        tilt.style.setProperty('--gx', `${((px + 0.5) * 100).toFixed(1)}%`);
        tilt.style.setProperty('--gy', `${((py + 0.5) * 100).toFixed(1)}%`);
      }
      const hero = target.closest?.('.vh-hero');
      document.querySelectorAll('.vh-hero').forEach((section) => {
        if (section !== hero) return;
        const r = section.getBoundingClientRect();
        section.style.setProperty('--mx', ((x - r.left) / r.width - 0.5).toFixed(3));
        section.style.setProperty('--my', ((y - r.top) / r.height - 0.5).toFixed(3));
      });
    };

    const onMove = (event) => {
      last = { target: event.target, x: event.clientX, y: event.clientY };
      if (!frame) frame = requestAnimationFrame(apply);
    };
    const onLeave = () => {
      if (active) reset(active);
      active = null;
    };
    document.addEventListener('pointermove', onMove, { passive: true });
    document.addEventListener('pointerleave', onLeave);
    return () => {
      cancelAnimationFrame(frame);
      document.removeEventListener('pointermove', onMove);
      document.removeEventListener('pointerleave', onLeave);
      if (active) reset(active);
    };
  }, []);
}
