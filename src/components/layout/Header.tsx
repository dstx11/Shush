import {lockPageScroll} from '../../hooks/useModalDialog';
import { ArrowIcon } from '../ui/ArrowIcon';
import { useEffect, useRef, useState, type CSSProperties } from 'react';
import { useLocation } from 'react-router-dom';
import { navItems } from '../../data/nav';
import '../../styles/luxury-navigation.css';
import { AppLink } from '../ui/AppLink';

export function Header() {
  const [isOpen, setIsOpen] = useState(false);
  const location = useLocation();
  const activePath = normalizePath(location.pathname);
  const navRef = useRef<HTMLElement>(null);
  const menuButtonRef = useRef<HTMLButtonElement>(null);
  const mobilePanelRef = useRef<HTMLDivElement>(null);
  const focusContentOnClose = useRef(false);

  useEffect(() => {
    setIsOpen(false);
  }, [activePath]);

  useEffect(() => {
    const toggle = menuButtonRef.current;
    if (!isOpen || !toggle) return;

    // CSS also responds to enlarged text. Observe the actual menu control,
    // so the scroll lock follows the rendered navigation at any breakpoint.
    const resize = new ResizeObserver(() => {
      if (!toggle.getClientRects().length) {
        setIsOpen(false);
        navRef.current?.querySelector<HTMLAnchorElement>('.lux-desktop [aria-current="page"]')?.focus({ preventScroll: true });
      }
    });
    resize.observe(toggle);
    const unlock = lockPageScroll();
    const background = [document.getElementById('main-content'), document.querySelector<HTMLElement>('.shush-footer'), document.querySelector<HTMLElement>('.season-preview-toolbar'), document.querySelector<HTMLElement>('.skip-link')];
    const inertStates = background.map((element) => element?.inert ?? false);
    background.forEach((element) => { if (element) element.inert = true; });
    // The panel has committed: focus it now so a queued frame cannot override
    // a visitor who has already started tabbing through the open menu.
    mobilePanelRef.current?.querySelector<HTMLAnchorElement>('a')?.focus();

    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Tab') {
        const links = Array.from(mobilePanelRef.current?.querySelectorAll<HTMLAnchorElement | HTMLButtonElement>('a, button:not([disabled])') ?? []);
        const controls = [menuButtonRef.current, ...links].filter((element): element is HTMLButtonElement | HTMLAnchorElement => Boolean(element));
        const index = controls.indexOf(document.activeElement as HTMLButtonElement | HTMLAnchorElement);
        if (event.shiftKey && index <= 0) { event.preventDefault(); controls[controls.length - 1]?.focus(); }
        else if (!event.shiftKey && (index === controls.length - 1 || index === -1)) { event.preventDefault(); controls[0]?.focus(); }
      }
      if (event.key !== 'Escape') return;
      setIsOpen(false);
      menuButtonRef.current?.focus();
    };

    const onPointerDown = (event: PointerEvent) => {
      if (event.target instanceof Node && !navRef.current?.contains(event.target)) {
        setIsOpen(false);
        menuButtonRef.current?.focus({preventScroll:true});
      }
    };

    window.addEventListener('keydown', onKeyDown);
    document.addEventListener('pointerdown', onPointerDown);

    return () => {
      resize.disconnect();
      unlock();
      background.forEach((element, index) => { if (element) element.inert = inertStates[index]; });
      if (focusContentOnClose.current) {
        focusContentOnClose.current = false;
        document.getElementById('main-content')?.focus({ preventScroll: true });
      }
      window.removeEventListener('keydown', onKeyDown);
      document.removeEventListener('pointerdown', onPointerDown);
    };
  }, [isOpen]);

  const isActive = (href: string) => {
    const normalized = normalizePath(href);
    if (normalized === '/') return activePath === '/';
    return activePath === normalized || activePath.startsWith(`${normalized}/`);
  };

  return (
    <header className={`lux-header ${isOpen ? 'menu-open' : ''}`}>
      <nav ref={navRef} className="lux-navigation shell" aria-label="Navegação principal"
        onBlur={(event) => {
          if (isOpen && !event.currentTarget.contains(event.relatedTarget)) setIsOpen(false);
        }}>
        <AppLink href="/" className="lux-brand" aria-label="SHUSH">
          <img src="/assets/brand/shush-logo-small.webp" alt="" width="1167" height="647" className="h-8 w-auto" />
          <span>SHUSH</span>
        </AppLink>

        <div className="lux-desktop" id="primary-navigation">
          {navItems.map((item) => (
            <AppLink
              key={item.href}
              href={item.href}
              aria-current={isActive(item.href) ? 'page' : undefined}
              className="lux-nav-link"
            >
              {item.label}
            </AppLink>
          ))}
        </div>

        <div className="lux-utilities"><AppLink href="/esports/valorant/premier" className="lux-competition" aria-label="Ver partidas do Premier">
          <span>Premier / Arquivo</span>
          <strong>Ver partidas ↗</strong>
        </AppLink></div>

        <button
          ref={menuButtonRef}
          className="lux-menu-toggle"
          type="button"
          aria-label={isOpen ? 'Fechar navegação' : 'Menu de navegação'}
          aria-expanded={isOpen}
          aria-controls="mobile-navigation"
          onClick={() => setIsOpen((value) => !value)}
        >
          <span aria-hidden="true">{isOpen ? 'Fechar' : 'Menu'}</span><span aria-hidden="true" className="menu-bars" />
        </button>

        {isOpen ? (
          <div
            ref={mobilePanelRef}
            id="mobile-navigation"
            className="lux-menu-panel"
          >
            <div className="lux-menu-links">
              {navItems.map((item, index) => (
                <AppLink
                  key={item.href}
                  href={item.href}
                  aria-current={isActive(item.href) ? 'page' : undefined}
                  onClick={(event) => {
                    if (event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;
                    focusContentOnClose.current = true;
                    setIsOpen(false);
                  }}
                  className="lux-menu-link"
                  style={{ '--menu-order': index } as CSSProperties}
                >
                  <span className="mono" aria-hidden="true">0{index + 1}</span><span>{item.label}</span><span aria-hidden="true"><ArrowIcon /></span>
                </AppLink>
              ))}
            </div>
            <div className="lux-menu-foot"><span>Sem barulho. Só rounds.</span><small>SHUSH / Gaming + Creators</small></div>
          </div>
        ) : null}
      </nav>
    </header>
  );
}

function normalizePath(pathname: string) {
  if (!pathname || pathname === '/index.html') return '/';
  return pathname.endsWith('/') && pathname !== '/' ? pathname.slice(0, -1) : pathname;
}
