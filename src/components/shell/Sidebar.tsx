import { useId, type MouseEvent } from 'react';
import { NavLink, useLocation } from 'react-router-dom';
import { motion } from 'motion/react';
import { LogOut, PanelLeftClose, PanelLeftOpen } from 'lucide-react';
import { useApp } from '../../context/AppContext';
import { useAuth } from '../../context/AuthContext';
import { useMotionOrigin, motionTransition } from '../../motion';
import type { NavItem, NavSection } from '../../lib/nav';
import { UserMenu } from './UserMenu';

function isActive(item: NavItem, pathname: string): boolean {
  if (item.end) return pathname === item.to;
  return pathname === item.to || pathname.startsWith(`${item.to}/`);
}

function tooltip(label: string) {
  return (
    <span
      role="tooltip"
      className="pointer-events-none absolute left-full top-1/2 z-50 ml-2 -translate-y-1/2 whitespace-nowrap rounded-lg bg-ink px-2 py-1 text-[10px] font-medium text-canvas opacity-0 shadow-floating transition-opacity group-hover/link:opacity-100 group-focus/link:opacity-100"
    >
      {label}
    </span>
  );
}

export function Sidebar({
  kind,
  sections,
  variant = 'full',
  onNavigate,
  onToggleCollapse,
}: {
  kind: 'platform' | 'workspace';
  sections: NavSection[];
  variant?: 'full' | 'rail' | 'drawer';
  onNavigate?: () => void;
  onToggleCollapse?: () => void;
}) {
  const { pathname } = useLocation();
  const app = useApp();
  const auth = useAuth();
  const { setOriginFromEvent, setOriginFromElement } = useMotionOrigin();
  const scope = useId().replace(/:/g, '');
  const rail = variant === 'rail';
  const platform = kind === 'platform';
  const pendingLeaves = app.leaveRequests.filter((item) => item.status === 'Pending').length;

  function rememberOrigin(event: MouseEvent<HTMLAnchorElement>) {
    if (event.detail === 0) setOriginFromElement(event.currentTarget);
    else setOriginFromEvent(event);
    onNavigate?.();
  }

  return (
    <aside
      className={[
        'sticky top-4 flex h-full flex-col rounded-card border shadow-elevated backdrop-blur',
        platform ? 'platform-sidebar' : 'border-line bg-surface/95',
        rail ? 'w-[72px] px-2 py-4' : variant === 'drawer' ? 'w-full p-4' : 'w-[272px] p-4 xl:w-[280px]',
      ].join(' ')}
      aria-label="Primary navigation"
    >
      {platform && !rail ? (
        <div className="px-1 pb-2">
          <span
            data-testid="platform-ribbon"
            className="platform-ribbon inline-flex items-center rounded-full px-2.5 py-1 text-[10px] font-semibold"
          >
            Platform
          </span>
        </div>
      ) : null}
      <div className={`flex items-center ${rail ? 'justify-center' : 'justify-between gap-3 px-1 pb-4 pt-1'}`}>
        {rail ? (
          <div className="grid h-9 w-9 place-items-center rounded-xl bg-gradient-to-br from-primary-lilac to-brand text-sm font-semibold text-canvas">
            L
          </div>
        ) : (
          <>
            <div className="flex min-w-0 items-center gap-3">
              <div className="grid h-9 w-9 shrink-0 place-items-center rounded-xl bg-gradient-to-br from-primary-lilac to-brand text-sm font-semibold text-canvas">
                L
              </div>
              <div className="min-w-0">
                <p className="truncate font-display text-[15px] font-medium text-ink">Lilac Office</p>
                <p className="mt-0.5 truncate text-[10px] text-copy-faint">
                  {kind === 'platform' ? 'Control plane' : (auth.workspace?.client?.name ?? 'Workspace')}
                </p>
              </div>
            </div>
            {variant === 'full' ? (
              <button
                type="button"
                onClick={onToggleCollapse}
                aria-label="Collapse sidebar"
                className="grid h-7 w-7 shrink-0 place-items-center rounded-full text-copy-faint transition-colors hover:bg-violet-surface hover:text-ink"
              >
                <PanelLeftClose className="h-4 w-4" aria-hidden />
              </button>
            ) : null}
          </>
        )}
      </div>

      <div className={`shell-nav-scroll min-h-0 flex-1 overflow-y-auto ${rail ? 'px-0' : 'px-0.5 pb-3'}`}>
        {sections.map((section) => (
          <div key={section.title} className={rail ? 'mb-2' : 'mb-5'}>
            <p className={`${rail ? 'sr-only' : 'mb-2 px-3'} text-[11px] text-copy-faint`}>{section.title}</p>
            {rail ? <div className="mx-auto mb-2 h-px w-7 bg-line" aria-hidden /> : null}
            <ul className="space-y-0.5" aria-label={section.title}>
              {section.items.map((item) => {
                const Icon = item.icon;
                const active = isActive(item, pathname);
                const count = item.badge === 'leave' ? pendingLeaves : undefined;
                return (
                  <li key={item.to} className="relative">
                    <NavLink
                      to={item.to}
                      end={item.end}
                      onClick={rememberOrigin}
                      aria-current={active ? 'page' : undefined}
                      aria-label={rail ? item.label : undefined}
                      className={`group/link relative isolate flex h-10 items-center rounded-full text-[13px] transition-colors ${
                        rail ? 'justify-center' : 'gap-3 px-3.5'
                      } ${active ? 'font-medium text-ink' : 'text-copy-muted hover:bg-violet-surface hover:text-ink'}`}
                    >
                      {active ? (
                        <motion.span
                          layoutId={`nav-active-${scope}`}
                          className="-z-10 absolute inset-0 rounded-full bg-violet-surface"
                          transition={motionTransition('snappy')}
                        />
                      ) : null}
                      <Icon className="h-[18px] w-[18px] shrink-0" strokeWidth={1.6} aria-hidden />
                      {rail ? null : <span className="min-w-0 flex-1 truncate">{item.label}</span>}
                      {!rail && count !== undefined ? (
                        <span className="rounded-full bg-primary-50 px-2 py-0.5 text-[10px] font-medium text-brand">
                          {count}
                        </span>
                      ) : null}
                      {rail ? tooltip(item.label) : null}
                    </NavLink>
                  </li>
                );
              })}
            </ul>
          </div>
        ))}
      </div>

      <div className={`border-t border-line pt-3 ${rail ? 'mt-2' : ''}`}>
        {rail ? (
          <div className="flex flex-col items-center gap-2">
            <UserMenu />
            <button
              type="button"
              onClick={onToggleCollapse}
              aria-label="Expand sidebar"
              className="grid h-8 w-8 place-items-center rounded-full text-copy-faint transition-colors hover:bg-violet-surface hover:text-ink"
            >
              <PanelLeftOpen className="h-4 w-4" aria-hidden />
            </button>
          </div>
        ) : (
          <div className="flex items-center gap-2">
            <div className="min-w-0 flex-1">
              <UserMenu variant="card" />
            </div>
            <button
              type="button"
              onClick={() => void auth.logout()}
              aria-label="Logout"
              title="Logout"
              className="grid h-8 w-8 shrink-0 place-items-center rounded-full text-copy-faint transition-colors hover:bg-violet-surface hover:text-ink"
            >
              <LogOut className="h-4 w-4" aria-hidden />
            </button>
          </div>
        )}
      </div>
    </aside>
  );
}
