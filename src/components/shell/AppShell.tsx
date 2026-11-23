import { useEffect, useMemo, useRef, useState, type FormEvent, type ReactNode } from 'react';
import { Outlet, useLocation, useNavigate } from 'react-router-dom';
import { ShieldCheck } from 'lucide-react';
import { useAuth } from '../../context/AuthContext';
import { useApp } from '../../context/AppContext';
import { usePlatformOverride } from '../../context/PlatformOverrideContext';
import { useMotionOrigin, Modal, RouteTransition, SideDrawer } from '../../motion';
import { MODULE_CATALOG } from '../../data/provider';
import { OverrideBanner, OverrideWriteGuard } from '../platform/OverrideBanners';
import type { ModuleKey } from '../../api/types';
import type { NavItem, NavSection } from '../../lib/nav';
import { Sidebar } from './Sidebar';
import { TopBar } from './TopBar';
import { CommandPalette } from './CommandPalette';
import { AddEmployeeDrawer } from '../layout/AddEmployeeDrawer';

interface ShellProps {
  kind: 'platform' | 'workspace';
  sections: NavSection[];
  children?: ReactNode;
}

const FIELD_CLASS = 'h-10 w-full rounded-xl border border-line bg-soft px-3 text-xs text-ink outline-none transition-colors focus:border-brand';

function permissionVisible(item: NavItem, can: (permission: string) => boolean): boolean {
  if (item.permission && !can(item.permission)) return false;
  if (!item.children) return true;
  return item.children.some((child) => permissionVisible(child, can));
}

export function AppShell({ kind, sections, children }: ShellProps) {
  const auth = useAuth();
  const app = useApp();
  const override = usePlatformOverride();
  const navigate = useNavigate();
  const { pathname } = useLocation();
  const { setIsMobileNavOpen } = app;
  const { setOriginFromElement } = useMotionOrigin();
  const mainRef = useRef<HTMLElement>(null);
  const [switchOpen, setSwitchOpen] = useState(false);
  const [switchModule, setSwitchModule] = useState<string>('');
  const [switchMode, setSwitchMode] = useState<'inspect' | 'support'>('inspect');
  const [switchReason, setSwitchReason] = useState('');
  const [switchError, setSwitchError] = useState<string | null>(null);
  const [isWide, setIsWide] = useState(() => window.innerWidth >= 1280);

  useEffect(() => {
    const onResize = () => setIsWide(window.innerWidth >= 1280);
    window.addEventListener('resize', onResize);
    return () => window.removeEventListener('resize', onResize);
  }, []);

  useEffect(() => {
    mainRef.current?.focus();
    setIsMobileNavOpen(false);
  }, [pathname, setIsMobileNavOpen]);

  useEffect(() => {
    const handle = (event: KeyboardEvent) => {
      if ((event.metaKey || event.ctrlKey) && event.key.toLowerCase() === 'k') {
        event.preventDefault();
        setOriginFromElement(null);
        app.setIsCommandPaletteOpen(true);
      }
    };
    window.addEventListener('keydown', handle);
    return () => window.removeEventListener('keydown', handle);
  }, [app, setOriginFromElement]);

  const visibleSections = useMemo<NavSection[]>(() => {
    if (kind === 'platform') {
      const allowed = (item: NavItem) => {
        if (item.to.endsWith('/audit') && !auth.can('platform.audit.view')) return false;
        if (item.to.endsWith('/access-log') && !auth.can('platform.modules.access')) return false;
        if (item.to.endsWith('/platform-users') && !auth.can('platform.users.manage')) return false;
        if (item.to.endsWith('/plans') && !auth.can('platform.plans.manage')) return false;
        if (item.to.endsWith('/provisioning') && !auth.can('platform.provisioning.manage')) return false;
        if (item.to.endsWith('/modules') && !auth.can('platform.modules.manage')) return false;
        if (item.to.endsWith('/clients') && !auth.can('platform.clients.view')) return false;
        return true;
      };
      return sections
        .map((section) => ({ ...section, items: section.items.filter(allowed) }))
        .filter((section) => section.items.length > 0);
    }

    const enabledModules = new Set(
      (auth.workspace?.modules ?? [])
        .filter((item) => item.status === 'active' || item.status === 'enabled')
        .map((item) => item.module_key),
    );
    const activePathModule = pathname.split('/')[2];
    if (enabledModules.size > 0 && activePathModule && !enabledModules.has(activePathModule)) return [];

    return sections
      .map((section) => ({
        ...section,
        items: section.items
          .filter((item) => permissionVisible(item, auth.can))
          .map((item) =>
            item.children
              ? { ...item, children: item.children.filter((child) => permissionVisible(child, auth.can)) }
              : item,
          ),
      }))
      .filter((section) => section.items.length > 0);
  }, [auth, kind, pathname, sections]);

  const switchModules = (auth.workspace?.modules ?? []).length
    ? (auth.workspace?.modules ?? []).filter((item) =>
        auth.workspace?.mode === 'platform' || auth.can(`${item.module_key}.dashboard.view`))
    : MODULE_CATALOG.map((item) => ({ module_key: item.key, name: item.name, status: 'active' }));

  async function switchSubmit(event: FormEvent) {
    event.preventDefault();
    setSwitchError(null);
    const moduleKey = switchModule as ModuleKey;
    if (!moduleKey) return;
    if (override.state) {
      if (switchMode === 'support' && !switchReason.trim()) {
        setSwitchError('A reason is required for support mode.');
        return;
      }
      await override.start({
        clientId: override.state.clientId,
        clientName: override.state.clientName,
        moduleKey,
        mode: switchMode,
        reason: switchMode === 'support' ? switchReason.trim() : 'Platform inspection',
      });
      setSwitchOpen(false);
      navigate(`/w/${moduleKey}/dashboard`);
      return;
    }
    if (auth.workspace?.mode === 'platform' && auth.workspace.client) {
      try {
        await auth.enterAccess({
          clientId: auth.workspace.client.id,
          moduleKey,
          mode: switchMode,
          reason: switchReason,
        });
        setSwitchOpen(false);
        navigate(`/w/${moduleKey}/dashboard`);
      } catch (reason) {
        setSwitchError(reason instanceof Error ? reason.message : 'Unable to switch module.');
      }
      return;
    }
    await auth.logout();
    const params = new URLSearchParams({
      realm: 'tenant',
      module: moduleKey,
      email: auth.user?.email ?? '',
    });
    navigate(`/login?${params.toString()}`, { replace: true });
  }

  const shellSidebar = (variant: 'full' | 'rail') => (
    <Sidebar
      kind={kind}
      sections={visibleSections}
      variant={variant}
      onToggleCollapse={() => app.setIsSidebarCollapsed((current) => !current)}
    />
  );

  return (
    <div className="app-canvas min-h-screen">
      <a
        href="#main-content"
        className="sr-only focus:not-sr-only focus:fixed focus:left-4 focus:top-4 focus:z-[100] focus:rounded-full focus:bg-ink focus:px-4 focus:py-2 focus:text-xs focus:font-medium focus:text-canvas"
      >
        Skip to main content
      </a>
      <div role="status" aria-live="polite" aria-atomic="true" className="sr-only" data-testid="live-status" />

      <div className="mx-auto flex w-full max-w-[1680px] gap-4 p-4">
        {app.isSidebarCollapsed || !isWide ? (
          <div className="sticky top-4 hidden h-[calc(100vh-2rem)] lg:block">{shellSidebar('rail')}</div>
        ) : (
          <div className="sticky top-4 hidden h-[calc(100vh-2rem)] xl:block">{shellSidebar('full')}</div>
        )}

        <main id="main-content" ref={mainRef} tabIndex={-1} className="min-w-0 flex-1 pb-24 outline-none lg:pb-0">
          <TopBar
            kind={kind}
            sections={visibleSections}
            onOpenNav={() => app.setIsMobileNavOpen(true)}
            onOpenSwitch={() => {
              setOriginFromElement(null);
              setSwitchModule(auth.workspace?.activeModule ?? switchModules[0]?.module_key ?? '');
              setSwitchOpen(true);
            }}
          />

          {kind === 'workspace' && override.state ? <OverrideBanner /> : null}

          {kind === 'workspace' && !override.state && auth.workspace?.mode === 'platform' ? (
            <div className={`mt-4 flex flex-col gap-3 rounded-panel border border-dashed p-4 sm:flex-row sm:items-center sm:justify-between ${
              auth.workspace.reason ? 'border-caution bg-caution-soft' : 'border-brand bg-brand-soft'
            }`}>
              <div className="flex items-start gap-3">
                <ShieldCheck className={`mt-0.5 h-5 w-5 shrink-0 ${auth.workspace.reason ? 'text-caution-strong' : 'text-brand'}`} aria-hidden />
                <div>
                  <p className="text-sm font-medium text-ink">
                    Platform {auth.workspace.reason ? 'support' : 'inspect'} mode
                  </p>
                  <p className="mt-0.5 text-xs text-copy-muted">
                    {auth.workspace.reason ?? 'Read-only access. Mutations are blocked.'}
                  </p>
                </div>
              </div>
              <button
                type="button"
                onClick={async () => {
                  await auth.exitAccess();
                  navigate('/platform');
                }}
                className="h-9 shrink-0 rounded-full border border-line bg-raised px-4 text-xs font-medium text-ink transition-colors hover:bg-violet-surface"
              >
                Exit access
              </button>
            </div>
          ) : null}

          <div className="mt-4">
            {kind === 'workspace' && override.state ? (
              <OverrideWriteGuard>
                <RouteTransition routeKey={pathname}>{children ?? <Outlet />}</RouteTransition>
              </OverrideWriteGuard>
            ) : (
              <RouteTransition routeKey={pathname}>{children ?? <Outlet />}</RouteTransition>
            )}
          </div>
        </main>
      </div>

      <SideDrawer
        open={app.isMobileNavOpen}
        onClose={() => app.setIsMobileNavOpen(false)}
        title="Navigation"
        side="left"
        width="304px"
      >
        <Sidebar
          kind={kind}
          sections={visibleSections}
          variant="drawer"
          onNavigate={() => app.setIsMobileNavOpen(false)}
        />
      </SideDrawer>

      <CommandPalette
        open={app.isCommandPaletteOpen}
        onClose={() => app.setIsCommandPaletteOpen(false)}
        sections={visibleSections}
      />

      <Modal
        open={switchOpen}
        onClose={() => setSwitchOpen(false)}
        title="Switch module"
        description="Move to another enabled module for this client."
      >
        <form onSubmit={(event) => void switchSubmit(event)} className="space-y-4">
          <label className="block space-y-1.5">
            <span className="text-xs font-medium text-ink-soft">Module</span>
            <select value={switchModule} onChange={(event) => setSwitchModule(event.target.value)} className={FIELD_CLASS}>
              {switchModules.map((item) => (
                <option key={item.module_key} value={item.module_key}>{item.name}</option>
              ))}
            </select>
          </label>
          {auth.workspace?.mode === 'platform' ? (
            <>
              <label className="block space-y-1.5">
                <span className="text-xs font-medium text-ink-soft">Mode</span>
                <select
                  value={switchMode}
                  onChange={(event) => setSwitchMode(event.target.value as 'inspect' | 'support')}
                  className={FIELD_CLASS}
                >
                  <option value="inspect">Inspect (read-only)</option>
                  <option value="support">Support (write access)</option>
                </select>
              </label>
              <label className="block space-y-1.5">
                <span className="text-xs font-medium text-ink-soft">Reason</span>
                <input
                  value={switchReason}
                  onChange={(event) => setSwitchReason(event.target.value)}
                  placeholder="Ticket or incident reference"
                  className={FIELD_CLASS}
                />
              </label>
            </>
          ) : (
            <p className="rounded-panel bg-brand-soft p-3 text-xs text-copy-muted">
              Switching tenant modules requires signing in again to reissue a scoped session.
            </p>
          )}
          {switchError ? <p role="alert" className="text-xs text-critical-strong">{switchError}</p> : null}
          <div className="flex justify-end gap-2">
            <button
              type="button"
              onClick={() => setSwitchOpen(false)}
              className="h-10 rounded-full border border-line px-4 text-xs font-medium text-copy-muted transition-colors hover:bg-violet-surface"
            >
              Cancel
            </button>
            <button type="submit" className="h-10 rounded-full bg-ink px-5 text-xs font-medium text-canvas">
              Switch
            </button>
          </div>
        </form>
      </Modal>

      {kind === 'workspace' && auth.workspace?.activeModule === 'hr' ? <AddEmployeeDrawer /> : null}
    </div>
  );
}
