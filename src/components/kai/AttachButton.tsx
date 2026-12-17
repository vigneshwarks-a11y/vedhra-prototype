import { useRef } from 'react';
import { Icon } from '@/components/Icon';
import a from './attachButton.module.css';

export type Attachment = { name: string; size: number };

/** What the composer sends: the message plus the names of the attached files (KAI reads them with the message) */
export function withAttachments(text: string, files: Attachment[]) {
  if (!files.length) return text.trim();
  const names = files.map((f) => f.name).join(', ');
  return text.trim() ? `${text.trim()} (attached: ${names})` : `Use the attached ${files.length === 1 ? 'file' : 'files'}: ${names}`;
}

const sizeText = (n: number) => (n >= 1_000_000 ? `${(n / 1_000_000).toFixed(1)} MB` : `${Math.max(1, Math.round(n / 1000))} KB`);

/**
 * Attach in every KAI composer: a “+” that opens the file picker (documents, spreadsheets, images, scans), and a chip
 * per attached file with a remove button. Nothing is uploaded by the button itself; the files go with the next message.
 */
export function AttachButton({ files, onChange, disabled }: { files: Attachment[]; onChange: (files: Attachment[]) => void; disabled?: boolean }) {
  const input = useRef<HTMLInputElement>(null);
  return (
    <>
      {files.length > 0 && (
        <span className={a.chips}>
          {(files.length > 2 ? [] : files).map((f, i) => (
            <span key={`${f.name}${i}`} className={`body-xs ${a.chip}`} title={`${f.name} · ${sizeText(f.size)}`}>
              <Icon name="file" size={14} />
              <span className={a.name}>{f.name}</span>
              <button type="button" className={a.remove} aria-label={`Remove ${f.name}`} onClick={() => onChange(files.filter((_, j) => j !== i))}>
                <Icon name="close" size={12} />
              </button>
            </span>
          ))}
          {files.length > 2 && (
            <span className={`body-xs ${a.chip}`} title={files.map((f) => f.name).join('\n')}>
              <Icon name="file" size={14} />
              <span className={a.name}>{files.length} files</span>
              <button type="button" className={a.remove} aria-label="Remove all files" onClick={() => onChange([])}>
                <Icon name="close" size={12} />
              </button>
            </span>
          )}
        </span>
      )}
      <button type="button" className={a.add} aria-label="Attach files or documents" title="Attach files or documents" disabled={disabled} onClick={() => input.current?.click()}>
        <Icon name="plus" size={16} />
      </button>
      <input
        ref={input}
        type="file"
        multiple
        hidden
        accept=".pdf,.doc,.docx,.xls,.xlsx,.csv,.ppt,.pptx,.txt,.md,image/*"
        onChange={(e) => {
          const picked = [...(e.target.files ?? [])].map((f) => ({ name: f.name, size: f.size }));
          if (picked.length) onChange([...files, ...picked]);
          e.target.value = '';
        }}
      />
    </>
  );
}
