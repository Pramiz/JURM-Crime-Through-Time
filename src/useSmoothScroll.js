import { useCallback, useEffect, useRef } from 'react';
import Lenis from 'lenis';
import 'lenis/dist/lenis.css';

const SCROLL_OPTIONS = {
  duration: 1.2,
  easing: t => t === 1 ? 1 : 1 - Math.pow(2, -10 * t),
  smoothWheel: true,
  autoRaf: false,
  anchors: false,
};

export default function useSmoothScroll() {
  const instance = useRef(null);

  const scrollTo = useCallback(target => {
    const element = typeof target === 'string'
      ? document.getElementById(target.replace(/^#/, ''))
      : target;
    if (!element) return;
    if (instance.current) {
      instance.current.scrollTo(element);
    } else {
      element.scrollIntoView({ behavior: 'auto' });
    }
  }, []);

  useEffect(() => {
    const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)');
    let rafId = null;

    function stop() {
      if (rafId !== null) cancelAnimationFrame(rafId);
      rafId = null;
      instance.current?.destroy();
      instance.current = null;
    }

    function updateMotionPreference() {
      if (reducedMotion.matches) {
        stop();
        return;
      }
      if (instance.current) return;

      const lenis = new Lenis(SCROLL_OPTIONS);
      instance.current = lenis;
      const frame = time => {
        lenis.raf(time);
        rafId = requestAnimationFrame(frame);
      };
      rafId = requestAnimationFrame(frame);
    }

    function onAnchorClick(event) {
      if (!instance.current || event.defaultPrevented || event.button !== 0 ||
          event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;
      const link = event.target instanceof Element ? event.target.closest('a[href^="#"]') : null;
      if (!link || link.hasAttribute('download') || (link.target && link.target !== '_self')) return;
      const hash = link.getAttribute('href');
      if (!hash || hash === '#') return;
      let id;
      try { id = decodeURIComponent(hash.slice(1)); } catch { return; }
      const target = document.getElementById(id);
      if (!target) return;

      event.preventDefault();
      if (window.location.hash !== hash) window.history.pushState(null, '', hash);
      scrollTo(target);
    }

    updateMotionPreference();
    reducedMotion.addEventListener('change', updateMotionPreference);
    document.addEventListener('click', onAnchorClick);
    return () => {
      document.removeEventListener('click', onAnchorClick);
      reducedMotion.removeEventListener('change', updateMotionPreference);
      stop();
    };
  }, [scrollTo]);

  return scrollTo;
}
