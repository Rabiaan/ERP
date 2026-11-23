import React, { useState } from 'react';
import { Upload } from 'lucide-react';
import { Card, Field, PermissionGate, PillBadge, toneForStatus } from '../common/Ui';
import { ResourceTable } from '../common/ResourceTable';
import { useAccounts } from '../../context/AccountsContext';
import { useAuth } from '../../context/AuthContext';
import { accountsProvider, type AdminUpload } from '../../data/accountsModel';

export function UploadsPanel() {
  const { model, scope, run } = useAccounts();
  const auth = useAuth();
  const [file, setFile] = useState<File | null>(null);
  const [message, setMessage] = useState<{ kind: 'ok' | 'error'; text: string } | null>(null);
  const canCreate = auth.can('admin.uploads.create');

  const submit = () => {
    if (!file) return;
    setMessage(null);
    try {
      const result = run(() =>
        accountsProvider.addUpload(
          {
            fileName: file.name,
            type: file.type || 'application/octet-stream',
            sizeBytes: file.size,
            uploadedBy: auth.user?.full_name,
          },
          scope,
        ),
      );
      setMessage({
        kind: result.validation === 'valid' ? 'ok' : 'error',
        text: `${result.fileName}: ${result.validationMessage}`,
      });
      setFile(null);
    } catch (caught) {
      setMessage({ kind: 'error', text: caught instanceof Error ? caught.message : 'Upload failed.' });
    }
  };

  return (
    <div className="space-y-4">
      <Card>
        <h2 className="mb-3 text-sm font-medium text-ink">Upload a document</h2>
        <div className="grid gap-4 sm:grid-cols-[minmax(0,1fr)_auto] sm:items-end">
          <Field label="File" htmlFor="upload-file" hint="CSV, PDF, XLSX, PNG or JPEG. The provider validates type and size.">
            <input
              id="upload-file"
              data-testid="upload-file"
              type="file"
              onChange={(event) => {
                setFile(event.target.files?.[0] ?? null);
                setMessage(null);
              }}
              className="block w-full text-xs text-copy-muted file:mr-3 file:rounded-full file:border-0 file:bg-[var(--color-accounts,var(--color-accounts))] file:px-4 file:py-2 file:text-xs file:font-medium file:text-on-brand"
            />
          </Field>
          <PermissionGate permission="admin.uploads.create" fallback={<span className="text-[11px] text-copy-faint">Uploading needs admin.uploads.create.</span>}>
            <button
              type="button"
              data-testid="upload-submit"
              disabled={!file || !canCreate}
              onClick={submit}
              className="inline-flex items-center gap-1.5 rounded-full bg-[var(--color-accounts,var(--color-accounts))] px-5 py-2.5 text-xs font-medium text-on-brand transition hover:opacity-90 disabled:opacity-50"
            >
              <Upload className="h-3.5 w-3.5" aria-hidden />
              Upload
            </button>
          </PermissionGate>
        </div>
        {file ? <p className="mt-2 text-[11px] text-copy-faint">{file.name} · {(file.size / 1024).toFixed(0)} KB · {file.type || 'unknown type'}</p> : null}
        {message ? (
          <p
            role={message.kind === 'error' ? 'alert' : 'status'}
            data-testid="upload-message"
            className={`mt-3 rounded-[14px] px-4 py-3 text-xs ${message.kind === 'error' ? 'bg-critical-soft text-critical-strong' : 'bg-ok-soft text-ok'}`}
          >
            {message.text}
          </p>
        ) : null}
      </Card>
      <ResourceTable
        columns={[
          { key: 'fileName', header: 'File' },
          { key: 'type', header: 'Type' },
          { key: 'size', header: 'Size', render: (row: AdminUpload) => `${(row.sizeBytes / 1024).toFixed(0)} KB` },
          { key: 'validation', header: 'Validation', render: (row: AdminUpload) => <PillBadge tone={toneForStatus(row.validation)}>{row.validation}</PillBadge> },
          { key: 'validationMessage', header: 'Message' },
          { key: 'uploadedBy', header: 'Uploaded by' },
        ]}
        rows={model.uploads}
        keyFor={(row) => row.id}
        testId="uploads-table"
        emptyTitle="No uploads"
        emptyMessage="Uploaded documents will appear here."
      />
    </div>
  );
}
