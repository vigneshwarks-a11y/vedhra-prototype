import { useState } from 'react';
import { Button } from '@/components/Button';
import { Checkbox } from '@/components/Checkbox';
import { SelectField } from '@/components/controls';
import { InlinePanel } from '@/components/InlinePanel';
import type { FacultyEvent, RegisterForm } from '@/data/events.sample';
import d from './dialogs.module.css';

export type RegisterOptionId = RegisterForm['options'][number]['id'];
export type RegisterChoice = { role: string; abstract: 'none' | 'draft' | 'later' | null; options: Set<RegisterOptionId> };

/**
 * F11.1 Events · Register dialog (Figma 101:15258). Attending as, abstract (for presenters), follow-up options.
 * "Register" hands the choices back; the page keeps today's result (toast + Undo). Nothing leaves the browser.
 */
export function EventRegisterDialog({
  event,
  savedAbstractWords,
  onClose,
  onRegister,
}: {
  event: FacultyEvent & { register: RegisterForm };
  /** Word count of the abstract the faculty member reviewed and saved, or null when there is none yet */
  savedAbstractWords: number | null;
  onClose: () => void;
  onRegister: (choice: RegisterChoice) => void;
}) {
  const form = event.register;
  const [role, setRole] = useState(form.roles[0]);
  const [abstract, setAbstract] = useState<'none' | 'draft' | 'later'>('none');
  const [options, setOptions] = useState(() => new Set<RegisterOptionId>(form.options.filter((o) => o.on).map((o) => o.id)));
  const needsAbstract = !!form.abstractFor?.includes(role);

  const abstractOptions = [
    { value: 'none' as const, label: 'Attach the KAI draft after you review it' },
    ...(savedAbstractWords !== null ? [{ value: 'draft' as const, label: `My reviewed abstract · ${savedAbstractWords} words` }] : []),
    { value: 'later' as const, label: 'I will submit the abstract later (due 18 Dec)' },
  ];

  const toggle = (id: RegisterOptionId) =>
    setOptions((cur) => {
      const n = new Set(cur);
      if (n.has(id)) n.delete(id);
      else n.add(id);
      return n;
    });

  return (
    <InlinePanel
      open
      onClose={onClose}
      width={520}
      title={<span className="heading-lg">Register for {event.title}</span>}
      description={form.description}
      footer={
        <>
          <Button onClick={onClose}>Cancel</Button>
          <Button variant="primary" onClick={() => onRegister({ role, abstract: needsAbstract ? abstract : null, options })}>
            Register
          </Button>
        </>
      }
    >
      <div className={d.slot}>
        <div className={d.field}>
          <span className="label-md">Attending as</span>
          <SelectField label="Attending as" value={role} onChange={setRole} className={d.fullSelect} options={form.roles.map((r) => ({ value: r, label: r }))} />
        </div>
        {needsAbstract && (
          <div className={d.field}>
            <span className="label-md">Abstract</span>
            <SelectField label="Abstract" value={abstract} onChange={setAbstract} className={`${d.fullSelect} ${abstract === 'none' ? d.placeholderSelect : ''}`} options={abstractOptions} />
          </div>
        )}
        {form.options.map((o) => (
          <label key={o.id} className={d.check}>
            <Checkbox aria-label={o.label} checked={options.has(o.id)} onChange={() => toggle(o.id)} />
            <span className="body-sm text-primary">{o.label}</span>
          </label>
        ))}
      </div>
    </InlinePanel>
  );
}
