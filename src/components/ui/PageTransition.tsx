import { useEffect, useLayoutEffect, useRef, type ReactNode } from 'react';
import { useLocation, useNavigationType } from 'react-router-dom';

const scrollPositions = new Map<string, number>();

export function PageTransition({ children }: { children: ReactNode }) {
  const { pathname, hash, key } = useLocation();
  const navigationType = useNavigationType();
  // Native fragment navigation can reuse Router's default history key.
  const entryKey = key + hash;
  const previous = useRef<{ pathname: string; hash: string } | null>(null);
  const frameRef = useRef<HTMLDivElement>(null);

  useLayoutEffect(() => {
    const restoration = window.history.scrollRestoration;
    window.history.scrollRestoration = 'manual';
    return () => { window.history.scrollRestoration = restoration; };
  }, []);

  useLayoutEffect(() => {
    let departing = false;
    const remember = () => {
      if (departing) return;
      // History entries can be replaced repeatedly while editing shared URLs.
      scrollPositions.delete(entryKey);
      scrollPositions.set(entryKey, window.scrollY);
      if (scrollPositions.size > 64) scrollPositions.delete(scrollPositions.keys().next().value!);
    };
    // Freeze the outgoing position before a lazy-route fallback can shrink
    // the document and emit a scroll event at the clamped position.
    const navigate = (event: MouseEvent) => {
      if (event.button !== 0 || event.metaKey || event.ctrlKey || event.shiftKey || event.altKey || event.defaultPrevented) return;
      const link = event.target instanceof Element ? event.target.closest('a[href]') : null;
      if (!(link instanceof HTMLAnchorElement) || link.target || link.hasAttribute('download')) return;
      const destination = new URL(link.href);
      if (destination.origin === window.location.origin && destination.pathname !== pathname) {
        remember();
        departing = true;
      }
    };
    window.addEventListener('scroll', remember, { passive: true });
    document.addEventListener('click', navigate, true);
    return () => {
      window.removeEventListener('scroll', remember);
      document.removeEventListener('click', navigate, true);
    };
  }, [entryKey, pathname]);

  // The new route has committed. Settle its position before the first paint
  // so a long page never flashes behind the menu at the previous scroll offset.
  useLayoutEffect(() => {
    const from = previous.current;
    previous.current = { pathname, hash };
    if (from && from.pathname !== pathname) {
      // The frame is keyed by pathname. Query and hash updates keep this node.
      frameRef.current?.classList.add('route-enter');
    } else if (from?.hash === hash && navigationType !== 'POP') {
      return;
    }

    const focused = document.activeElement;
    if (focused && frameRef.current?.contains(focused) &&
        focused.matches('input, textarea, select, button, [contenteditable="true"]')) return;
    const restored = navigationType === 'POP' ? scrollPositions.get(entryKey) : undefined;
    if (restored !== undefined) {
      window.scrollTo({ top: restored, left: 0, behavior: 'instant' });
      document.getElementById('main-content')?.focus({ preventScroll: true });
      return;
    }
    // On startup the parent will restore focus from the static document.
    // Only an explicit fragment should move focus before that handoff.
    if (!from && (!hash || (focused !== document.body && focused !== document.getElementById('main-content')))) return;
    let anchor = hash.slice(1);
    try {
      anchor = decodeURIComponent(anchor);
    } catch {
      // A malformed URL fragment should never break navigation.
    }
    const target = anchor ? document.getElementById(anchor) : null;
    if (target) {
      target.scrollIntoView({ behavior: 'instant', block: 'start' });
      if (!target.hasAttribute('tabindex')) target.tabIndex = -1;
      target.focus({ preventScroll: true });
    } else {
      window.scrollTo({ top: 0, left: 0, behavior: 'instant' });
      document.getElementById('main-content')?.focus({ preventScroll: true });
    }
  }, [pathname, hash, entryKey, navigationType]);

  useEffect(() => {
    const frame = frameRef.current;
    if (!frame || !('IntersectionObserver' in window)) return;
    const items = frame.querySelectorAll<HTMLElement>(
      '.motion-section, .section-index, .lux-roster-gallery, .lux-records, .lux-people, .lux-closing, .verified-match, .creator-feature, .story-origin, .story-team, .story-chapters article, .story-paths, .story-partner, .story-download, .drop-layout, .signal-panel'
    );
    const revealFocused = (event: FocusEvent) => {
      if (!(event.target instanceof Element)) return;
      event.target.closest(".motion-in")?.classList.add("motion-visible");
    };
    frame.addEventListener("focusin", revealFocused);
    const observer = new IntersectionObserver(entries => {
      for (const entry of entries) {
        if (!entry.isIntersecting) continue;
        entry.target.classList.add('motion-visible');
        observer.unobserve(entry.target);
      }
    }, { threshold: .08, rootMargin: '0px 0px -24px 0px' });
    items.forEach((element, index) => {
      element.classList.add('motion-in');
      element.style.setProperty('--motion-delay', `${(index % 4) * 36}ms`);
      observer.observe(element);
    });
    return () => {
      observer.disconnect();
      frame.removeEventListener("focusin", revealFocused);
      items.forEach(element => element.classList.remove('motion-in'));
    };
  }, [pathname]);

  return <div ref={frameRef} key={pathname} className="route-frame">{children}</div>;
}
