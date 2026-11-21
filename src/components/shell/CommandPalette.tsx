import { useEffect, useMemo, useRef, useState, type KeyboardEvent, type ReactNode } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  ArrowRight,
  Building2,
  CalendarPlus,
  CreditCard,
  Search,
  UserPlus,
} from 'lucide-react';
import { useApp } from '../../context/AppContext';
import { useAuth } from '../../context/AuthContext';
import { Modal } from '../../motion';
import type { NavItem, NavSection } from '../../lib/nav';

interface CommandEntry {
  id: string;
  label: string;
  subtitle: string;
  category: 'Go to page' | 'Create record' | 'Find person';
  icon: ReactNode;
  action: () => void;
}

function flatten(items: NavItem[]): NavItem[] {
  return items.flatMap((item) => [item, ...(item.children ? flatten(item.children) : [])]);
}

export function CommandPalette({
  open,
  onClose,
  sections,
}: {
  open: boolean;
  onClose: () => void;
  sections: NavSection[];
}) {
  const app = useApp();
  const auth = useAuth();
  const navigate = useNavigate();
  const inputRef = useRef<HTMLInputElement>(null);
  const [query, setQuery] = useState('');
  const [selected, setSelected] = useState(0);
  const activeModule = auth.workspace?.activeModule ?? 'hr';

  useEffect(() => {
    if (!open) return;
    setQuery('');
    setSelected(0);
    const frame = requestAnimationFrame(() => inputRef.current?.focus());
    return () => cancelAnimationFrame(frame);
  }, [open]);

  const entries = useMemo<CommandEntry[]>(() => {
    const term = query.trim().toLowerCase();
    const pages: CommandEntry[] = sections.flatMap((section) =>
      flatten(section.items).map((item) => {
        const Icon = item.icon;
        return {
          id: `page-${item.to}`,
          label: item.label,
          subtitle: `${section.title} · ${item.to}`,
          category: 'Go to page' as const,
          icon: <Icon className="h-4 w-4 text-brand" aria-hidden />,
          action: () => navigate(item.to),
        };
      }),
    );

    const actions: CommandEntry[] = auth.realm === 'platform'
      ? [
          {
            id: 'create-client',
            label: 'Create client',
            subtitle: 'Platform · new tenant',
            category: 'Create record',
            icon: <Building2 className="h-4 w-4 text-brand" aria-hidden />,
            action: () => navigate('/platform/clients/new'),
          },
        ]
      : [
          ...(activeModule === 'hr' && auth.can('hr.employees.create')
            ? [{
                id: 'create-employee',
                label: 'Add new employee',
                subtitle: 'People · new record',
                category: 'Create record' as const,
                icon: <UserPlus className="h-4 w-4 text-brand" aria-hidden />,
                action: () => app.setIsAddEmployeeDrawerOpen(true),
              }]
            : []),
          {
            id: 'create-leave',
            label: 'Request leave',
            subtitle: 'Time · new request',
            category: 'Create record',
            icon: <CalendarPlus className="h-4 w-4 text-brand" aria-hidden />,
            action: () => navigate(`/w/${activeModule}/leave`),
          },
          {
            id: 'create-pay-run',
            label: 'Create pay run',
            subtitle: 'Payroll · new batch',
            category: 'Create record',
            icon: <CreditCard className="h-4 w-4 text-brand" aria-hidden />,
            action: () => navigate(`/w/${activeModule}/payroll`),
          },
        ];

    const people: CommandEntry[] = term
      ? app.employees
          .filter((employee) =>
            [employee.first_name, employee.last_name, employee.title, employee.department_name, employee.employee_no]
              .join(' ')
              .toLowerCase()
              .includes(term),
          )
          .slice(0, 6)
          .map((employee) => ({
            id: `person-${employee.id}`,
            label: `${employee.first_name} ${employee.last_name}`,
            subtitle: `${employee.title} · ${employee.department_name}`,
            category: 'Find person' as const,
            icon: (
              <span className="grid h-6 w-6 place-items-center rounded-full bg-brand-soft text-[9px] font-semibold text-brand">
                {employee.first_name[0]}{employee.last_name[0]}
              </span>
            ),
            action: () => navigate(`/w/hr/employees/${employee.id}`),
          }))
      : [];

    const all = [...actions, ...people, ...pages];
    if (!term) return [...actions, ...pages];
    return all.filter((entry) => `${entry.label} ${entry.subtitle}`.toLowerCase().includes(term));
  }, [activeModule, app.employees, app.setIsAddEmployeeDrawerOpen, auth.can, auth.realm, navigate, query, sections]);

  function run(entry: CommandEntry | undefined) {
    if (!entry) return;
    onClose();
    entry.action();
  }

  function handleKeyDown(event: KeyboardEvent<HTMLInputElement>) {
    if (event.key === 'ArrowDown') {
      event.preventDefault();
      setSelected((current) => (current + 1) % Math.max(entries.length, 1));
    } else if (event.key === 'ArrowUp') {
      event.preventDefault();
      setSelected((current) => (current - 1 + Math.max(entries.length, 1)) % Math.max(entries.length, 1));
    } else if (event.key === 'Enter') {
      event.preventDefault();
      run(entries[selected]);
    }
  }

  return (
    <Modal open={open} onClose={onClose} title="Command palette" description="Search pages, actions and people" size="lg">
      <div className="flex items-center gap-3 rounded-panel border border-line bg-soft px-3 py-2.5">
        <Search className="h-4 w-4 text-copy-faint" aria-hidden />
        <input
          ref={inputRef}
          value={query}
          onChange={(event) => {
            setQuery(event.target.value);
            setSelected(0);
          }}
          onKeyDown={handleKeyDown}
          placeholder="Type a page, action or person…"
          aria-label="Command search"
          className="min-w-0 flex-1 bg-transparent text-sm text-ink outline-none placeholder:text-copy-faint"
        />
        <kbd className="rounded-md border border-line bg-raised px-1.5 py-0.5 text-[9px] text-copy-faint">ESC</kbd>
      </div>
      <div className="mt-3 max-h-[52vh] overflow-y-auto" role="listbox" aria-label="Command results">
        {entries.length === 0 ? (
          <p className="py-10 text-center text-xs text-copy-muted">No results for “{query}”.</p>
        ) : (
          entries.map((entry, index) => (
            <button
              key={entry.id}
              type="button"
              role="option"
              aria-selected={index === selected}
              onMouseMove={() => setSelected(index)}
              onClick={() => run(entry)}
              className={`flex w-full items-center gap-3 rounded-xl px-3 py-2.5 text-left transition-colors ${
                index === selected ? 'bg-violet-surface text-ink' : 'text-ink-soft hover:bg-soft'
              }`}
            >
              <span className="grid h-7 w-7 shrink-0 place-items-center rounded-full bg-raised">{entry.icon}</span>
              <span className="min-w-0 flex-1">
                <span className="block truncate text-xs font-medium">{entry.label}</span>
                <span className="block truncate text-[11px] text-copy-muted">{entry.subtitle}</span>
              </span>
              <span className="shrink-0 rounded-full border border-line px-2 py-0.5 text-[10px] text-copy-faint">
                {entry.category}
              </span>
              {index === selected ? <ArrowRight className="h-3.5 w-3.5 text-brand" aria-hidden /> : null}
            </button>
          ))
        )}
      </div>
      <p className="mt-3 border-t border-line pt-2 text-[10px] text-copy-faint">↑↓ to navigate · Enter to select</p>
    </Modal>
  );
}
