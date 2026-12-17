import { Button } from '@/components/Button';
import { AttentionRow, Card } from '@/components/composites';
import { PageHeader } from '@/components/controls';
import { sampleHome as data } from '@/data/home.sample';
import s from './Home.module.css';

/** Full "Needs attention" list (Home → Open all). No dedicated Figma screen; built from the Home card. */
export function NeedsAttention() {
  return (
    <>
      <PageHeader title="Needs attention" subtitle={`${data.attention.length} items waiting on you · ranked by urgency`} />
      <Card aria-label="Needs attention">
        <ul className={s.rowList}>
          {data.attention.map((item) => (
            <AttentionRow
              key={item.id}
              icon={item.icon}
              title={item.title}
              meta={item.meta}
              status={item.status}
              action={
                <Button to={item.action.to} size="sm" icon={null} width={132}>
                  {item.action.label}
                </Button>
              }
            />
          ))}
        </ul>
      </Card>
    </>
  );
}
