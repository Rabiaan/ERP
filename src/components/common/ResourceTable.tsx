import React from 'react';
import { DataGrid, StatePanel, type GridColumn } from './Ui';

export interface ResourceTableProps<T> {
  columns: GridColumn<T>[];
  rows: T[];
  keyFor?: (row: T, index: number) => string;
  onRowClick?: (row: T, index: number, event: React.MouseEvent<HTMLTableRowElement>) => void;
  sort?: { key: string; dir: 'asc' | 'desc' };
  onSort?: (key: string) => void;
  loading?: boolean;
  emptyTitle?: string;
  emptyMessage?: string;
  testId?: string;
}

export function ResourceTable<T>({
  columns,
  rows,
  keyFor,
  onRowClick,
  sort,
  onSort,
  loading = false,
  emptyTitle = 'Nothing here yet',
  emptyMessage = 'New records will appear here once they are added.',
  testId,
}: ResourceTableProps<T>) {
  if (loading) {
    return (
      <div className="rounded-panel bg-muted-surface p-4" role="status" aria-label="Loading table">
        {Array.from({ length: 6 }, (_, index) => (
          <div key={index} className="flex items-center gap-4 border-b border-line py-3 last:border-0">
            <div className="skeleton h-3 w-[18%] rounded" />
            <div className="skeleton h-3 w-[26%] rounded" />
            <div className="skeleton h-3 w-[16%] rounded" />
            <div className="skeleton ml-auto h-3 w-[12%] rounded" />
          </div>
        ))}
      </div>
    );
  }

  if (!rows.length) return <StatePanel title={emptyTitle} message={emptyMessage} />;

  return (
    <div data-testid={testId}>
      <DataGrid
        columns={columns}
        rows={rows}
        keyFor={keyFor}
        onRowClick={onRowClick}
        sort={sort}
        onSort={onSort}
        emptyTitle={emptyTitle}
        emptyMessage={emptyMessage}
      />
    </div>
  );
}
