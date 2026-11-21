import { useMemo, useRef, useState, type MouseEvent } from 'react';
import { useLocation, useNavigate } from 'react-router-dom';
import {
  Bell,
  Building2,
  CalendarPlus,
  Check,
  Menu as MenuIcon,
  Plus,
  Search,
  UserPlus,
  Wallet,
} from 'lucide-react';
import { useApp } from '../../context/AppContext';
import { useAuth } from '../../context/AuthContext';
import { Menu, Popover, useMotionOrigin } from '../../motion';
import type { NavSection } from '../../lib/nav';
import { UserMenu } from './UserMenu';

function titleFromPath(pathname: string): string {
  const segment = pathname.split('/').filter(Boolean).pop() ?? 'Overview';
  return segment.replace(/-/g, ' ').replace(/\b\w/g, (letter) => letter.toUpperCase());
}

function matchesPath(to: string, pathname: string, end?: boolean): boolean {
  if (end) return pathname === to;
  return pathname === to || pathname.startsWith(`${to}/`);
}

export function TopBar({
  kind,
  sections,
  onOpenNav,
  onOpenSwitch,
}: {
  kind: 'platform' | 'workspace';
  sections: NavSection[];
  onOpenNav: () => void;
  onOpenSwitch: () => void;
}) {
  const app = useApp();
  const auth = useAuth();
  const navigate = useNavigate();
  const { pathname } = useLocation();
  const { setOriginFromEvent, setOriginFromElement } = useMotionOrigin();
  const searchRef = useRef<HTMLButtonElement>(null);
  const quickRef = useRef<HTMLButtonElement>(null);
  const notifRef = useRef<HTMLButtonElement>(null);
  const [quickOpen, setQuickOpen] = useState(false);
  const [notifOpen, setNotifOpen] = useState(false);
  const [read, setRead] = useState<Set<string>>(() => new Set());

  const breadcrumb = useMemo(() => {
    let sectionTitle = '';
    let itemTitle = '';
    for (const section of sections) {
      for (const item of section.items) {
        if (matchesPath(item.to, pathname, item.end)) {
          sectionTitle = section.title;
          itemTitle = item.label;
        }
      }
    }
    return { sectionTitle, itemTitle: itemTitle || titleFromPath(pathname) };
  }, [pathname, sections]);

  const announcements = app.announcements.slice(0, 4);
  const unread = announcements.filter((item) => !read.has(item.id)).length;
  const rootLabel = kind === 'platform'
    ? 'Platform'
    : (auth.workspace?.client?.name ?? `${auth.workspace?.activeModule ?? 'workspace'} workspace`);

  function openPalette(event: MouseEvent<HTMLButtonElement>) {
    if (event.detail === 0) setOriginFromElement(searchRef.current);
    else setOriginFromEvent(event);
    app.setIsCommandPaletteOpen(true);
  }

  function openQuick(event: MouseEvent<HTMLButtonElement>) {
    if (event.detail === 0) setOriginFromElement(quickRef.current);
    else setOriginFromEvent(event);
    setQuickOpen((current) => !current);
  }

  function openNotifications(event: MouseEvent<HTMLButtonElement>) {
    if (event.detail === 0) setOriginFromElement(notifRef.current);
    else setOriginFromEvent(event);
    setNotifOpen((current) => !current);
  }

  const quickItems = kind === 'platform'
    ? [
        {
          id: 'new-client',
          label: 'New client',
          icon: <Building2 className="h-4 w-4" aria-hidden />,
          onSelect: () => navigate('/platform/clients/new'),
        },
      ]
    : [
        ...(auth.workspace?.activeModule === 'hr'
          ? [{
              id: 'new-employee',
              label: 'New employee',
              icon: <UserPlus className="h-4 w-4" aria-hidden />,
              onSelect: () => app.setIsAddEmployeeDrawerOpen(true),
            }]
          : []),
        {
          id: 'new-leave',
          label: 'Request leave',
          icon: <CalendarPlus className="h-4 w-4" aria-hidden />,
          onSelect: () => navigate(`/w/${auth.workspace?.activeModule ?? 'hr'}/leave`),
        },
        {
          id: 'new-pay-run',
          label: 'Create pay run',
          icon: <Wallet className="h-4 w-4" aria-hidden />,
          onSelect: () => navigate(`/w/${auth.workspace?.activeModule ?? 'hr'}/payroll`),
        },
      ];

  return (
    <header className="flex min-h-14 shrink-0 items-center gap-2 sm:gap-3">
      <button
        type="button"
        onClick={onOpenNav}
        aria-label="Open navigation"
        className="grid h-10 w-10 shrink-0 place-items-center rounded-full border border-line bg-raised text-ink shadow-elevated lg:hidden"
      >
        <MenuIcon className="h-4 w-4" aria-hidden />
      </button>

      <div className="flex min-w-0 flex-1 flex-col">
        <div className="flex min-w-0 items-center gap-1.5 text-[10px] text-copy-faint">
          {kind === 'workspace' ? (
            <button
              type="button"
              onClick={onOpenSwitch}
              className="max-w-40 truncate rounded-full px-1 text-left text-[10px] text-copy-muted transition-colors hover:bg-violet-surface hover:text-ink"
            >
              {rootLabel}
            </button>
          ) : (
            <span className="truncate">{rootLabel}</span>
          )}
          {breadcrumb.sectionTitle ? (
            <>
              <span aria-hidden>/</span>
              <span className="truncate">{breadcrumb.sectionTitle}</span>
            </>
          ) : null}
        </div>
        <h1 className="truncate font-display text-[15px] font-medium text-ink">{breadcrumb.itemTitle}</h1>
      </div>

      <button
        ref={searchRef}
        type="button"
        onClick={openPalette}
        className="hidden h-10 items-center gap-2 rounded-full border border-line bg-raised px-3 text-xs text-copy-muted shadow-elevated transition-colors hover:bg-violet-surface hover:text-ink sm:flex"
      >
        <span className="sr-only">Search or jump to… ⌘K</span>
        <Search className="h-4 w-4" aria-hidden />
        <span className="hidden lg:inline">Search or jump to…</span>
        <kbd className="rounded-md border border-line bg-soft px-1.5 py-0.5 text-[9px] text-copy-faint">⌘K</kbd>
      </button>

      <div className="relative">
        <button
          ref={quickRef}
          type="button"
          onClick={openQuick}
          aria-haspopup="menu"
          aria-expanded={quickOpen}
          aria-label="Quick actions"
          className="grid h-10 w-10 place-items-center rounded-full bg-ink text-canvas shadow-elevated transition-transform hover:scale-[1.02]"
        >
          <Plus className="h-4 w-4" aria-hidden />
        </button>
        <Menu
          open={quickOpen}
          onClose={() => setQuickOpen(false)}
          anchorRef={quickRef}
          items={quickItems}
          align="end"
        />
      </div>

      <div className="relative">
        <button
          ref={notifRef}
          type="button"
          onClick={openNotifications}
          aria-label={`Notifications, ${unread} unread`}
          aria-expanded={notifOpen}
          className="relative grid h-10 w-10 place-items-center rounded-full border border-line bg-raised text-ink shadow-elevated transition-colors hover:bg-violet-surface"
        >
          <Bell className="h-4 w-4" aria-hidden />
          {unread > 0 ? (
            <span className="absolute -right-0.5 -top-0.5 grid h-4 min-w-4 place-items-center rounded-full bg-critical px-1 text-[9px] font-semibold text-canvas">
              {unread}
            </span>
          ) : null}
        </button>
        <Popover open={notifOpen} onClose={() => setNotifOpen(false)} anchorRef={notifRef} align="end" className="min-w-72">
          <div className="flex items-center justify-between px-2.5 py-2">
            <p className="text-xs font-medium text-ink">Notifications</p>
            <button
              type="button"
              onClick={() => setRead(new Set(announcements.map((item) => item.id)))}
              className="text-[10px] font-medium text-brand hover:underline"
            >
              Mark all read
            </button>
          </div>
          <div className="max-h-72 overflow-y-auto">
            {announcements.length === 0 ? (
              <p className="px-2.5 py-6 text-center text-xs text-copy-muted">You are all caught up.</p>
            ) : (
              announcements.map((item) => (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => setRead((current) => new Set(current).add(item.id))}
                  className="flex w-full gap-2 rounded-xl px-2.5 py-2 text-left transition-colors hover:bg-violet-surface"
                >
                  <span className={`mt-1 h-1.5 w-1.5 shrink-0 rounded-full ${read.has(item.id) ? 'bg-line-strong' : 'bg-brand'}`} />
                  <span className="min-w-0 flex-1">
                    <span className="block truncate text-xs font-medium text-ink">{item.title}</span>
                    <span className="block truncate text-[11px] text-copy-muted">{item.body}</span>
                    <span className="block text-[10px] text-copy-faint">{item.published_at}</span>
                  </span>
                  {read.has(item.id) ? <Check className="h-3.5 w-3.5 text-copy-faint" aria-hidden /> : null}
                </button>
              ))
            )}
          </div>
        </Popover>
      </div>

      <UserMenu />
    </header>
  );
}
