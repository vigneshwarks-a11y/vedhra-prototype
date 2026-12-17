import { useEffect, useRef, useState } from 'react';
import { Button } from '@/components/Button';
import { Icon } from '@/components/Icon';
import { Alert } from '@/components/composites';
import { Input } from '@/components/controls';
import { InlinePanel } from '@/components/InlinePanel';
import { proofCertificate } from '@/data/payroll.sample';
import { rupees } from './PayrollFiles';
import d from './dialogs.module.css';

const cx = (...c: (string | false | undefined | null)[]) => c.filter(Boolean).join(' ');

/**
 * F10.1 Payroll · Upload proof dialog (Figma 101:14902).
 * Drop zone or browse, KAI reads the interest amount from the certificate (simulated), the faculty member checks it,
 * then "Upload and submit". Nothing is sent to HR before that click. Sample, in-browser only.
 */
export function PayrollProofDialog({ open, onClose, onSubmit }: { open: boolean; onClose: () => void; onSubmit: (fileName: string, amount: number) => void }) {
  const fileRef = useRef<HTMLInputElement>(null);
  const [file, setFile] = useState<string | null>(null);
  const [over, setOver] = useState(false);
  const [reading, setReading] = useState(false);
  const [amount, setAmount] = useState('');
  const [kaiFilled, setKaiFilled] = useState(false);
  const [tried, setTried] = useState(false);

  const value = Number(amount.replace(/[^\d]/g, ''));
  const errors = { file: !file, amount: !value };
  const invalid = errors.file || errors.amount;

  /* KAI "reads" the amount from the certificate (simulated) */
  useEffect(() => {
    if (!reading) return;
    const t = setTimeout(() => {
      setReading(false);
      setAmount((cur) => (cur.trim() ? cur : String(proofCertificate.interestRead)));
      setKaiFilled(true);
    }, 1200);
    return () => clearTimeout(t);
  }, [reading]);

  const reset = () => {
    setFile(null);
    setOver(false);
    setReading(false);
    setAmount('');
    setKaiFilled(false);
    setTried(false);
  };
  const close = () => {
    reset();
    onClose();
  };
  const pick = (f: File | undefined) => {
    if (!f) return;
    setFile(f.name);
    setKaiFilled(false);
    setReading(true);
  };
  const submit = () => {
    setTried(true);
    if (invalid || !file) return;
    onSubmit(file, value);
    reset();
  };

  return (
    <InlinePanel
      open={open}
      onClose={close}
      width={520}
      title={<span className="heading-lg">Upload proof of home-loan interest</span>}
      description="Upload the lender’s interest certificate for FY 2026-27. HR checks it before December payroll runs on 15 Dec."
      footer={
        <>
          <Button onClick={close}>Cancel</Button>
          <Button icon="upload" variant="primary" onClick={submit} disabled={reading}>
            Upload and submit
          </Button>
        </>
      }
    >
      <form
        className={d.slot}
        onSubmit={(e) => {
          e.preventDefault();
          submit();
        }}
      >
        {tried && invalid && (
          <Alert tone="danger" title="Add the missing details">
            {[errors.file && 'Attach the interest certificate', errors.amount && 'enter the interest paid this year'].filter(Boolean).join(' and ')}.
          </Alert>
        )}

        <button
          type="button"
          className={cx(d.dropzone, over && d.dropzoneOver, file && d.dropzoneFilled, tried && errors.file && d.invalid)}
          onClick={() => fileRef.current?.click()}
          onDragOver={(e) => {
            e.preventDefault();
            setOver(true);
          }}
          onDragLeave={() => setOver(false)}
          onDrop={(e) => {
            e.preventDefault();
            setOver(false);
            pick(e.dataTransfer.files?.[0]);
          }}
        >
          {file ? (
            <>
              <span className={cx('label-md', d.fileName)}>
                <Icon name="file" size={16} />
                {file}
              </span>
              <span className="body-xs text-secondary">Click to choose a different file</span>
            </>
          ) : (
            <>
              <span className="label-md">Drop the certificate here or browse</span>
              <span className="body-xs text-secondary">PDF or image · up to 10 MB</span>
            </>
          )}
        </button>
        <input
          ref={fileRef}
          type="file"
          accept=".pdf,.jpg,.jpeg,.png"
          className={d.hiddenInput}
          aria-label="Choose the interest certificate"
          onChange={(e) => {
            pick(e.target.files?.[0]);
            e.target.value = '';
          }}
        />

        <div className={d.field}>
          <label htmlFor="proof-amount" className="label-md">
            Interest paid this year
          </label>
          <Input
            id="proof-amount"
            aria-label="Interest paid this year"
            inputMode="numeric"
            placeholder="₹ Amount from the certificate"
            value={amount ? rupees(value) : ''}
            onChange={(e) => {
              setAmount(e.target.value.replace(/[^\d]/g, ''));
              setKaiFilled(false);
            }}
            className={tried && errors.amount ? d.invalid : undefined}
          />
        </div>

        <div className={d.kaiNote} aria-live="polite">
          <p className="body-xs">
            {reading
              ? 'KAI is reading the amount from the certificate…'
              : kaiFilled
                ? `KAI read ${rupees(proofCertificate.interestRead)} from ${file}. Check it matches the certificate before you submit.`
                : 'KAI reads the amount from the certificate so you only check it.'}
          </p>
        </div>
      </form>
    </InlinePanel>
  );
}
