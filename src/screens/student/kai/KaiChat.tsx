import type { ComponentProps } from 'react';
import { KaiBuilder } from '@/components/kai/KaiBuilder';

type Props = ComponentProps<typeof KaiBuilder>;

/**
 * Student KAI chat for small tasks: the KAI agent workspace with KAI's opening line, questions one at a time
 * (answer chips), KAI's checks as a ticking list, the draft, follow-up chips and one confirm. Same as KaiBuilder
 * with task defaults: no summary step, nothing kept on close, ticks loader.
 */
export function KaiChat(props: Omit<Props, 'confirmLabel'> & { confirmLabel: Props['confirmLabel'] | string }) {
  const { confirmLabel, ...rest } = props;
  return (
    <KaiBuilder
      skipSummary
      persist={false}
      loader="ticks"
      draftLead="Here’s the draft. Check it, then confirm below."
      stages={props.steps.length ? ['Your choices', 'KAI checks', 'Draft and confirm'] : ['Your ask', 'KAI checks', 'Draft and confirm']}
      {...rest}
      confirmLabel={typeof confirmLabel === 'string' ? () => confirmLabel : confirmLabel}
    />
  );
}
