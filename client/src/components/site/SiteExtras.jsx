import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { ArrowUp } from 'lucide-react';

const store = {
  get(area, key) {
    try {
      return window[area].getItem(key);
    } catch {
      return null;
    }
  },
  set(area, key, value) {
    try {
      window[area].setItem(key, value);
    } catch {
      /* storage unavailable */
    }
  },
};

/** Keyboard users can jump straight past the navigation (WCAG 2.4.1). */
export function SkipLink() {
  return (
    <a className="vh-skip" href="#main-content">
      Skip to content
    </a>
  );
}

/** Thin reading-progress line under the header plus a back-to-top button. */
export function ScrollChrome() {
  const [show, setShow] = useState(false);
  useEffect(() => {
    let frame = 0;
    const update = () => {
      frame = 0;
      const max = document.documentElement.scrollHeight - window.innerHeight;
      const progress = max > 0 ? window.scrollY / max : 0;
      document.documentElement.style.setProperty('--vh-scroll', progress.toFixed(4));
      setShow(window.scrollY > window.innerHeight * 0.9);
    };
    const onScroll = () => {
      if (!frame) frame = requestAnimationFrame(update);
    };
    update();
    window.addEventListener('scroll', onScroll, { passive: true });
    window.addEventListener('resize', onScroll);
    return () => {
      cancelAnimationFrame(frame);
      window.removeEventListener('scroll', onScroll);
      window.removeEventListener('resize', onScroll);
    };
  }, []);
  return (
    <>
      <div className="vh-progress" aria-hidden="true" />
      <button
        type="button"
        className={`vh-top-btn${show ? ' is-visible' : ''}`}
        onClick={() => window.scrollTo({ top: 0, behavior: 'smooth' })}
        aria-label="Back to top"
        tabIndex={show ? 0 : -1}
      >
        <ArrowUp aria-hidden="true" />
      </button>
    </>
  );
}

/**
 * The site only uses essential browser storage (sign-in session, theme and
 * a few display preferences), so this is an informational notice rather than
 * a tracking-consent prompt.
 */
export function StorageNotice() {
  const [open, setOpen] = useState(() => !store.get('localStorage', 'lsh-storage-notice'));
  if (!open) return null;
  const close = () => {
    store.set('localStorage', 'lsh-storage-notice', 'ok');
    setOpen(false);
  };
  return (
    <div className="vh-notice" role="region" aria-label="Privacy notice">
      <p>
        We only use essential storage — your secure sign-in session and display preferences such as the theme. No
        advertising or tracking cookies. <Link to="/privacy">Privacy policy</Link>
      </p>
      <button type="button" className="vh-btn" onClick={close}>
        Understood
      </button>
    </div>
  );
}
