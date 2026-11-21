import { useEffect, useRef, useState, type MouseEvent, type ReactNode } from 'react';
import { useNavigate } from 'react-router-dom';
import { ArrowLeft, ArrowRight, Layers3 } from 'lucide-react';
import {
  CountUp,
  DrawPath,
  ExpandFromOrigin,
  Menu,
  Modal,
  Popover,
  PresenceList,
  RouteTransition,
  SideDrawer,
  SlidingIndicator,
  StackedList,
  useMotionOrigin,
} from '../../motion';

const VIEWS = ['Overview', 'Activity', 'Reports'];
const STACK_ITEMS = [
  { id: 'stack-1', title: 'Leave request', meta: 'Awaiting approval' },
  { id: 'stack-2', title: 'Pay run', meta: 'Ready to review' },
  { id: 'stack-3', title: 'Onboarding', meta: '3 new joiners' },
];
const LIST_ITEMS = [
  { id: 'list-1', label: 'Sarah Chen · Leave request' },
  { id: 'list-2', label: 'Bilal Ahmed · Asset return' },
  { id: 'list-3', label: 'Ayesha Khan · Goal update' },
];

function Section({ title, description, children }: { title: string; description: string; children: ReactNode }) {
  return (
    <section className="motion-stage" data-testid={`section-${title.toLowerCase().replace(/\s+/g, '-')}`}>
      <div className="mb-4 flex flex-wrap items-start justify-between gap-3">
        <div>
          <h2 className="font-display text-sm font-medium text-ink">{title}</h2>
          <p className="mt-0.5 max-w-xl text-xs text-copy-muted">{description}</p>
        </div>
      </div>
      {children}
    </section>
  );
}

export default function MotionGallery() {
  const navigate = useNavigate();
  const { setOriginFromEvent, setOriginFromElement, reduced } = useMotionOrigin();
  const popoverRef = useRef<HTMLButtonElement>(null);
  const menuRef = useRef<HTMLButtonElement>(null);
  const [drawerOpen, setDrawerOpen] = useState(false);
  const [modalOpen, setModalOpen] = useState(false);
  const [expanded, setExpanded] = useState(false);
  const [popoverOpen, setPopoverOpen] = useState(false);
  const [menuOpen, setMenuOpen] = useState(false);
  const [stackOpen, setStackOpen] = useState(true);
  const [tab, setTab] = useState('panels');
  const [count, setCount] = useState(16850);
  const [view, setView] = useState(VIEWS[0]);

  useEffect(() => {
    const onPop = () => {
      const next = new URLSearchParams(window.location.search).get('view');
      setView(VIEWS.includes(next ?? '') ? next! : VIEWS[0]);
    };
    window.addEventListener('popstate', onPop);
    return () => window.removeEventListener('popstate', onPop);
  }, []);

  function origin(event: MouseEvent<HTMLButtonElement>) {
    if (event.detail === 0) setOriginFromElement(event.currentTarget);
    else setOriginFromEvent(event);
  }

  function nextView() {
    const index = VIEWS.indexOf(view);
    const next = VIEWS[(index + 1) % VIEWS.length];
    window.history.pushState({ view: next }, '', `?view=${next.toLowerCase()}`);
    setView(next);
  }

  return (
    <div className="app-canvas min-h-screen p-4 sm:p-6">
      <div className="mx-auto max-w-6xl">
        <div className="mb-6 flex flex-wrap items-end justify-between gap-3">
          <div>
            <button type="button" onClick={() => navigate('/')} className="text-xs text-copy-muted hover:text-ink">
              Back to app
            </button>
            <h1 className="mt-1 font-display text-2xl font-medium text-ink">Motion gallery</h1>
            <p className="mt-1 text-sm text-copy-muted">
              Origin-aware primitives, interruptible transitions and reduced-motion fallback. Reduced motion: {reduced ? 'on' : 'off'}.
            </p>
          </div>
          <span className="rounded-full border border-line bg-raised px-3 py-1.5 text-[11px] text-copy-muted">
            Dev only · /dev/motion
          </span>
        </div>

        <div className="grid gap-4 lg:grid-cols-2">
          <Section title="Expand from origin" description="Content opens from the last pointer or keyboard origin.">
            <button
              type="button"
              data-testid="expand-open"
              onMouseDown={origin}
              onClick={() => setExpanded((open) => !open)}
              className="h-10 rounded-full bg-ink px-4 text-xs font-medium text-canvas"
            >
              {expanded ? 'Fold away' : 'Expand card'}
            </button>
            <ExpandFromOrigin open={expanded}>
              <div className="mt-3 rounded-panel border border-line bg-soft p-4 text-xs text-ink-soft">
                This card expands from and folds back into the trigger.
              </div>
            </ExpandFromOrigin>
          </Section>

          <Section title="Side drawer" description="Rapid open/close, focus return and resize are stress-tested here.">
            <button
              type="button"
              data-testid="drawer-open"
              onMouseDown={origin}
              onClick={() => setDrawerOpen(true)}
              className="h-10 rounded-full bg-ink px-4 text-xs font-medium text-canvas"
            >
              Open drawer
            </button>
          </Section>

          <Section title="Modal" description="Centered dialog with focus trap and origin-aware scale.">
            <button
              type="button"
              data-testid="modal-open"
              onMouseDown={origin}
              onClick={() => setModalOpen(true)}
              className="h-10 rounded-full border border-line bg-raised px-4 text-xs font-medium text-ink"
            >
              Open modal
            </button>
          </Section>

          <Section title="Popover" description="Anchored surface with outside-click and Escape handling.">
            <button
              ref={popoverRef}
              type="button"
              data-testid="popover-open"
              onMouseDown={origin}
              onClick={() => setPopoverOpen((open) => !open)}
              className="h-10 rounded-full border border-line bg-raised px-4 text-xs font-medium text-ink"
            >
              Open popover
            </button>
            <Popover open={popoverOpen} onClose={() => setPopoverOpen(false)} anchorRef={popoverRef} className="min-w-56">
              <p className="px-2.5 py-2 text-xs text-ink-soft">Anchored to the trigger.</p>
            </Popover>
          </Section>

          <Section title="Menu" description="Keyboard-navigable menu with arrow keys.">
            <button
              ref={menuRef}
              type="button"
              data-testid="menu-open"
              onMouseDown={origin}
              onClick={() => setMenuOpen((open) => !open)}
              className="h-10 rounded-full border border-line bg-raised px-4 text-xs font-medium text-ink"
            >
              Open menu
            </button>
            <Menu
              open={menuOpen}
              onClose={() => setMenuOpen(false)}
              anchorRef={menuRef}
              items={[
                { id: 'duplicate', label: 'Duplicate', onSelect: () => undefined },
                { id: 'archive', label: 'Archive', onSelect: () => undefined },
                { id: 'delete', label: 'Delete', danger: true, onSelect: () => undefined },
              ]}
            />
          </Section>

          <Section title="Stacked list" description="Cards fan from the click origin and fold back on close.">
            <button
              type="button"
              onMouseDown={origin}
              onClick={() => setStackOpen((open) => !open)}
              className="mb-3 h-9 rounded-full border border-line bg-raised px-3 text-xs font-medium text-ink"
            >
              {stackOpen ? 'Fold stack' : 'Fan stack'}
            </button>
            <StackedList items={STACK_ITEMS} open={stackOpen} renderItem={(item) => (
              <div className="flex items-center justify-between gap-3">
                <div>
                  <p className="text-xs font-medium text-ink">{item.title}</p>
                  <p className="text-[11px] text-copy-muted">{item.meta}</p>
                </div>
                <Layers3 className="h-4 w-4 text-copy-faint" aria-hidden />
              </div>
            )} />
          </Section>

          <Section title="Sliding indicator" description="One pill moves between tabs without layout jumps.">
            <SlidingIndicator
              label="Gallery panels"
              items={[{ id: 'panels', label: 'Panels' }, { id: 'states', label: 'States' }, { id: 'timing', label: 'Timing' }]}
              activeId={tab}
              onSelect={setTab}
            />
            <p className="mt-3 text-xs text-copy-muted">Selected: {tab}</p>
          </Section>

          <Section title="Presence list" description="Rows close their gaps; Undo restores the original index.">
            <PresenceList
              label="Demo queue"
              items={LIST_ITEMS}
              getKey={(item) => item.id}
              renderItem={(item) => <span>{item.label}</span>}
            />
          </Section>

          <Section title="Count up" description="Interruptible numeric transition with reduced-motion fallback.">
            <div className="flex flex-wrap items-center gap-3">
              <input
                type="number"
                value={count}
                onChange={(event) => setCount(Number(event.target.value))}
                aria-label="Count target"
                className="h-10 w-32 rounded-xl border border-line bg-soft px-3 text-xs text-ink"
              />
              <button
                type="button"
                onClick={() => setCount((current) => current + 1250)}
                className="h-10 rounded-full border border-line bg-raised px-3 text-xs font-medium text-ink"
              >
                Add 1,250
              </button>
              <span className="font-display text-2xl font-medium text-ink">
                Rs <CountUp value={count} />
              </span>
            </div>
          </Section>

          <Section title="Route transition" description="Use browser back and forward while the view crossfades.">
            <div className="flex gap-2">
              <button
                type="button"
                data-testid="route-next"
                onClick={nextView}
                className="h-9 rounded-full bg-ink px-3 text-xs font-medium text-canvas"
              >
                Next view
              </button>
              <button
                type="button"
                onClick={() => window.history.back()}
                className="grid h-9 w-9 place-items-center rounded-full border border-line bg-raised text-ink"
                aria-label="Previous view"
              >
                <ArrowLeft className="h-4 w-4" aria-hidden />
              </button>
              <button
                type="button"
                onClick={() => window.history.forward()}
                className="grid h-9 w-9 place-items-center rounded-full border border-line bg-raised text-ink"
                aria-label="Next history view"
              >
                <ArrowRight className="h-4 w-4" aria-hidden />
              </button>
            </div>
            <RouteTransition routeKey={view}>
              <div data-testid="route-view" className="mt-3 rounded-panel bg-soft p-4 text-xs text-ink-soft">
                {view}
              </div>
            </RouteTransition>
          </Section>

          <Section title="Draw path" description="SVG line drawing on mount; instant under reduced motion.">
            <DrawPath d="M4 60 C 48 8, 96 8, 140 44 S 240 76, 316 18" className="h-20 w-full text-brand" />
          </Section>
        </div>
      </div>

      <SideDrawer
        open={drawerOpen}
        onClose={() => setDrawerOpen(false)}
        title="Stress-test drawer"
        description="Rapid toggles keep one final state."
        footer={<button type="button" className="h-10 rounded-full bg-ink px-4 text-xs font-medium text-canvas">Continue</button>}
      >
        <p className="text-xs text-copy-muted">
          Resize the viewport or press Escape, then reopen. Focus returns to the trigger.
        </p>
      </SideDrawer>

      <Modal open={modalOpen} onClose={() => setModalOpen(false)} title="Stress-test modal" description="Focus is trapped and restored.">
        <p className="text-xs text-copy-muted">Try rapid Escape and reopen cycles.</p>
      </Modal>
    </div>
  );
}
