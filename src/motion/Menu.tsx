/** Opens an accessible menu that fans out from its trigger. */
import { useRef, type ReactNode, type RefObject } from 'react';
import { Popover } from './Popover';

export interface MenuItem {
  id: string;
  label: string;
  description?: string;
  icon?: ReactNode;
  disabled?: boolean;
  danger?: boolean;
  onSelect: () => void;
}

export function Menu({
  open,
  onClose,
  anchorRef,
  items,
  align = 'end',
}: {
  open: boolean;
  onClose: () => void;
  anchorRef: RefObject<HTMLElement | null>;
  items: MenuItem[];
  align?: 'start' | 'end';
}) {
  const panelRef = useRef<HTMLDivElement>(null);

  function handleKeyDown(event: React.KeyboardEvent<HTMLDivElement>) {
    if (event.key !== 'ArrowDown' && event.key !== 'ArrowUp') return;
    event.preventDefault();
    const options = Array.from(
      panelRef.current?.querySelectorAll<HTMLButtonElement>('[data-menu-item]:not([disabled])') ?? [],
    );
    if (!options.length) return;
    const index = options.indexOf(document.activeElement as HTMLButtonElement);
    const next = event.key === 'ArrowDown' ? index + 1 : index - 1;
    options[(next + options.length) % options.length]?.focus();
  }

  return (
    <Popover open={open} onClose={onClose} anchorRef={anchorRef} align={align} role="menu" className="min-w-56">
      <div ref={panelRef} onKeyDown={handleKeyDown}>
        {items.map((item) => (
          <button
            key={item.id}
            type="button"
            data-menu-item
            role="menuitem"
            disabled={item.disabled}
            onClick={() => {
              item.onSelect();
              onClose();
            }}
            className={`flex w-full items-center gap-2.5 rounded-xl px-2.5 py-2 text-left text-xs transition-colors disabled:cursor-not-allowed disabled:opacity-40 ${
              item.danger ? 'text-critical-strong hover:bg-critical-soft' : 'text-ink-soft hover:bg-violet-surface hover:text-ink'
            }`}
          >
            {item.icon ? <span className="grid h-4 w-4 place-items-center text-copy-faint">{item.icon}</span> : null}
            <span className="min-w-0 flex-1">
              <span className="block truncate font-medium">{item.label}</span>
              {item.description ? <span className="block truncate text-[10px] text-copy-faint">{item.description}</span> : null}
            </span>
          </button>
        ))}
      </div>
    </Popover>
  );
}
