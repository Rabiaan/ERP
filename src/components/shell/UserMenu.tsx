import { useRef, useState, type MouseEvent } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  ChevronDown,
  History,
  LogOut,
  Moon,
  ShieldCheck,
  Sun,
  UserRound,
} from 'lucide-react';
import { useAuth } from '../../context/AuthContext';
import { useApp } from '../../context/AppContext';
import { useTheme } from '../../context/ThemeContext';
import { useMotionOrigin } from '../../motion';
import { Popover } from '../../motion';
import type { UserRole } from '../../types';

const ROLES: UserRole[] = ['Super Admin', 'HR Admin', 'Manager', 'Employee'];

function initials(name: string): string {
  return name
    .split(/\s+/)
    .filter(Boolean)
    .slice(0, 2)
    .map((part) => part[0]?.toUpperCase())
    .join('');
}

function menuItemClass(): string {
  return 'flex w-full items-center gap-2.5 rounded-xl px-2.5 py-2 text-left text-xs text-ink-soft transition-colors hover:bg-violet-surface hover:text-ink';
}

export function UserMenu({ variant = 'avatar' }: { variant?: 'avatar' | 'card' }) {
  const auth = useAuth();
  const app = useApp();
  const navigate = useNavigate();
  const { theme, toggleTheme } = useTheme();
  const { setOriginFromEvent, setOriginFromElement } = useMotionOrigin();
  const anchorRef = useRef<HTMLButtonElement>(null);
  const [open, setOpen] = useState(false);

  const name = auth.user?.full_name ?? auth.platform?.user.full_name ?? auth.workspace?.user.email ?? 'User';
  const email = auth.user?.email ?? auth.platform?.user.email ?? auth.workspace?.user.email ?? '';
  const role = auth.workspace?.mode === 'platform'
    ? `Platform ${auth.workspace.reason ? 'support' : 'inspect'}`
    : auth.realm === 'platform'
      ? 'Super Admin'
      : auth.user?.memberships.find((item) => item.module_key === auth.workspace?.activeModule)?.role ?? 'Workspace user';
  const activeModule = auth.workspace?.activeModule ?? auth.user?.active_module ?? 'hr';
  const roleSwitchEnabled = import.meta.env.VITE_DEV_ROLE_SWITCH === 'true';

  function toggle(event: MouseEvent<HTMLButtonElement>) {
    if (event.detail === 0) setOriginFromElement(anchorRef.current);
    else setOriginFromEvent(event);
    setOpen((current) => !current);
  }

  async function signOut() {
    setOpen(false);
    await auth.logout();
    navigate('/login', { replace: true });
  }

  const trigger = variant === 'card' ? (
    <span className="flex min-w-0 flex-1 items-center gap-3 text-left">
      <span className="grid h-9 w-9 shrink-0 place-items-center rounded-full bg-brand-soft text-[10px] font-semibold text-brand">
        {initials(name)}
      </span>
      <span className="min-w-0 flex-1">
        <span className="block truncate text-xs font-medium text-ink">{name}</span>
        <span className="block truncate text-[10px] capitalize text-copy-muted">{role}</span>
      </span>
      <ChevronDown className="h-3.5 w-3.5 shrink-0 text-copy-faint" aria-hidden />
    </span>
  ) : (
    <span className="flex items-center gap-1.5">
      <span className="grid h-7 w-7 place-items-center rounded-full bg-brand-soft text-[10px] font-semibold text-brand">
        {initials(name)}
      </span>
      <ChevronDown className="h-3.5 w-3.5 text-copy-faint" aria-hidden />
    </span>
  );

  return (
    <>
      <button
        ref={anchorRef}
        type="button"
        onClick={toggle}
        aria-haspopup="menu"
        aria-expanded={open}
        aria-label={variant === 'card' ? `User menu for ${name}` : 'User menu'}
        className={variant === 'card'
          ? 'flex w-full items-center rounded-panel border border-line bg-soft p-2 text-left transition-colors hover:bg-violet-surface'
          : 'flex h-10 items-center gap-1 rounded-full border border-line bg-raised px-1.5 pr-2.5 text-ink transition-colors hover:bg-violet-surface'}
      >
        {trigger}
      </button>

      <Popover open={open} onClose={() => setOpen(false)} anchorRef={anchorRef} align="end" role="menu" className="min-w-64">
        <div className="border-b border-line px-2.5 py-2">
          <p className="truncate text-xs font-medium text-ink">{name}</p>
          <p className="truncate text-[11px] text-copy-muted">{email || role}</p>
        </div>
        <button
          type="button"
          role="menuitem"
          className={menuItemClass()}
          onClick={() => {
            setOpen(false);
            navigate(auth.realm === 'platform' ? '/platform/platform-users' : `/w/${activeModule}/administration/users`);
          }}
        >
          <UserRound className="h-4 w-4 text-copy-faint" aria-hidden />
          Profile
        </button>
        <button
          type="button"
          role="menuitem"
          className={menuItemClass()}
          onClick={() => {
            setOpen(false);
            navigate(auth.realm === 'platform' ? '/platform/access-log' : `/w/${activeModule}/administration/audit`);
          }}
        >
          <History className="h-4 w-4 text-copy-faint" aria-hidden />
          Sessions
        </button>
        <button type="button" role="menuitem" className={menuItemClass()} onClick={toggleTheme}>
          {theme === 'light' ? <Moon className="h-4 w-4 text-copy-faint" aria-hidden /> : <Sun className="h-4 w-4 text-copy-faint" aria-hidden />}
          {theme === 'light' ? 'Dark theme' : 'Light theme'}
        </button>
        <button type="button" role="menuitem" className={menuItemClass()} onClick={() => void signOut()}>
          <LogOut className="h-4 w-4 text-critical-strong" aria-hidden />
          Sign out
        </button>
        {roleSwitchEnabled ? (
          <div className="mt-1 border-t border-line px-2.5 py-2">
            <p className="mb-1.5 flex items-center gap-1.5 text-[10px] font-medium text-copy-faint">
              <ShieldCheck className="h-3 w-3" aria-hidden />
              Role simulator
            </p>
            <div className="grid grid-cols-2 gap-1">
              {ROLES.map((item) => (
                <button
                  key={item}
                  type="button"
                  onClick={() => {
                    app.setRole(item);
                    setOpen(false);
                  }}
                  className={`rounded-lg px-2 py-1.5 text-left text-[11px] transition-colors ${
                    app.role === item ? 'bg-brand-soft font-medium text-brand' : 'text-copy-muted hover:bg-violet-surface'
                  }`}
                >
                  {item}
                </button>
              ))}
            </div>
          </div>
        ) : null}
      </Popover>
    </>
  );
}
