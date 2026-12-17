import { KaiBuilder, type BuilderAnswers } from '@/components/kai/KaiBuilder';
import { allQs, schemeFor, type Paper } from './paperGen';
import { PaperPreview } from './PaperPreview';

/** "Draft marking scheme with KAI" for a paper draft. Confirm attaches the scheme to the paper. */
export function MarkSchemeBuilder({ open, onClose, paper, onSave }: { open: boolean; onClose: () => void; paper: Paper | null; onSave: (scheme: Record<string, string[]>) => void }) {
  const build = (a: BuilderAnswers) =>
    Object.fromEntries(paper ? allQs(paper).map((q) => [q.id, schemeFor(q, a.depth?.[0], a.partial?.[0], a.keywords?.[0] !== 'no')]) : []);
  return (
    <KaiBuilder
      open={open && !!paper}
      onClose={onClose}
      title="Draft a marking scheme"
      context={paper ? `${paper.courseLabel} · ${paper.exam} · uses your answer key and material` : ''}
      pulled={
        paper
          ? {
              lead: 'Here’s what I pulled from the paper:',
              bullets: [`${allQs(paper).length} questions across ${paper.parts.length} ${paper.parts.length === 1 ? 'part' : 'parts'} · ${paper.marks} marks · ${paper.minutes} minutes`, `Course outcomes ${paper.cos.join(', ')}`, 'Your answer key, published material and the university’s partial-credit guideline'],
            }
          : undefined
      }
      rail={
        paper
          ? {
              source: `${paper.courseLabel} · ${paper.exam} paper, answer key and published material`,
              tiles: [
                { value: allQs(paper).length, label: 'questions' },
                { value: paper.marks, label: 'total marks' },
                { value: paper.parts.length, label: 'parts' },
                { value: paper.cos.length, label: 'outcomes' },
              ],
              rules: [
                { tag: 'Always', text: 'Every question gets a scheme that adds up to its marks' },
                { tag: 'Always', text: 'Model answers only from your answer key and material' },
                { tag: 'Your OK', tone: 'ai', text: 'Attached to the paper only when you confirm' },
              ],
            }
          : undefined
      }
      intro="Three choices and I’ll write a scheme for every question. You can still change any line after."
      steps={[
        {
          id: 'depth',
          label: 'Answer depth',
          ask: 'How detailed should model answers be?',
          options: [
            { value: 'brief', label: 'Key points only' },
            { value: 'standard', label: 'Standard', hint: 'Points plus explanation' },
            { value: 'detailed', label: 'Detailed', hint: 'Adds example or diagram mark' },
          ],
          suggest: ['standard'],
          why: 'Enough for a second examiner to mark the same way.',
        },
        {
          id: 'partial',
          label: 'Partial credit',
          ask: 'How should partial credit work?',
          options: [
            { value: 'steps', label: 'Per step', hint: 'Carry forward slips' },
            { value: 'half', label: 'Half marks for idea only' },
            { value: 'none', label: 'No partial credit' },
          ],
          suggest: ['steps'],
          why: 'University guideline for long answers.',
        },
        {
          id: 'keywords',
          label: 'Keyword list',
          ask: 'Add a keyword list to each question?',
          options: [
            { value: 'yes', label: 'Yes' },
            { value: 'no', label: 'No' },
          ],
          suggest: ['yes'],
        },
      ]}
      working={() => ['Read the answer key', 'Split marks into points', 'Added partial-credit rules']}
      renderResult={(a) => (paper ? <PaperPreview paper={paper} schemes={build(a)} /> : null)}
      confirmLabel={() => 'Add scheme to the paper'}
      onConfirm={(a) => onSave(build(a))}
      footnote="Draft only. Nothing goes to the exam cell until you submit."
    />
  );
}
