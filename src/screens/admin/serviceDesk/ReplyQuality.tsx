import { Pager, usePaged } from '@/components/Pager';
import { Link } from 'react-router-dom';
import { Button } from '@/components/Button';
import { Icon } from '@/components/Icon';
import { PageHeader } from '@/components/controls';
import type { Origin } from '@/data/admin/serviceDesk.sample';
import { useDesk, type Ticket } from './store';
import { OriginTag, PortalTag, cx } from './parts';
import s from './serviceDesk.module.css';

type Row = { t: Ticket; o: Origin };
const kindOf = (o: Origin) => (o.kind === 'manual' ? 'man' : o.change ? 'edit' : 'ai');
const pct = (n: number, d: number) => (d ? Math.round((n / d) * 100) : 0);

function Split({ rows, compact }: { rows: Row[]; compact?: boolean }) {
  const n = { ai: 0, edit: 0, man: 0 };
  rows.forEach((r) => n[kindOf(r.o)]++);
  const total = rows.length;
  return (
    <>
      <div className={s.bar} role="img" aria-label={`${pct(n.ai, total)}% KAI replies sent as is, ${pct(n.edit, total)}% edited, ${pct(n.man, total)}% written by staff`}>
        {n.ai > 0 && <span className={s.barAi} style={{ flex: n.ai }} />}
        {n.edit > 0 && <span className={s.barEdit} style={{ flex: n.edit }} />}
        {n.man > 0 && <span className={s.barMan} style={{ flex: n.man }} />}
      </div>
      {compact ? (
        <span className="body-xs text-secondary">
          {n.ai} as is · {n.edit} edited · {n.man} by staff
        </span>
      ) : (
      <div className={s.legend}>
        <span><i className={s.barAi} />KAI, sent as is · {n.ai} ({pct(n.ai, total)}%)</span>
        <span><i className={s.barEdit} />KAI, edited · {n.edit} ({pct(n.edit, total)}%)</span>
        <span><i className={s.barMan} />Written by staff · {n.man} ({pct(n.man, total)}%)</span>
      </div>
      )}
    </>
  );
}

export function ReplyQuality() {
  const { list, kaiClosed } = useDesk();
  const rows: Row[] = list.flatMap((t) => t.meta.origins.map((o) => ({ t, o })));
  const kai = rows.filter((r) => r.o.kind !== 'manual');
  const edits = kai.filter((r) => r.o.change).map((r) => r.o.change!);
  const avgEdit = edits.length ? Math.round(edits.reduce((a, b) => a + b, 0) / edits.length) : 0;
  const rated = list
    .map((t) => {
      const chat = t.c.thread.find((i) => i.k === 'chat' && i.rating) as { rating?: number; comment?: string } | undefined;
      const f = t.meta.feedback ?? (chat?.rating ? { rating: chat.rating, comment: chat.comment ?? '' } : undefined);
      return f ? { t, f } : null;
    })
    .filter(Boolean) as { t: Ticket; f: { rating: number; comment: string } }[];
  const ratedPage = usePaged([...rated].sort((a, b) => a.f.rating - b.f.rating));
  const avgRating = rated.length ? (rated.reduce((a, r) => a + r.f.rating, 0) / rated.length).toFixed(1) : '–';
  const teams = [...new Set(rows.map((r) => r.t.team.name))]
    .map((name) => ({ name, rows: rows.filter((r) => r.t.team.name === name) }))
    .sort((a, b) => b.rows.length - a.rows.length);

  return (
    <div className={s.page}>
      <PageHeader
        title="Reply quality"
        subtitle="Replies to Psychology requests: how much starts as a KAI draft, how much staff change it, and how requesters rate the result."
        kaiLine={false}
        actions={
          <Button variant="ai" icon="sparkles" to="/admin/kai/quality">
            Improve KAI’s replies with KAI
          </Button>
        }
      />

      <div className={s.kpis}>
        <Tile n={String(rows.length)} label="Replies sent by the desk" />
        <Tile n={`${pct(kai.length, rows.length)}%`} label="Started as a KAI draft" />
        <Tile n={`${avgEdit}%`} label="Average change when edited" />
        <Tile n={String(avgRating)} label={`Average rating · ${rated.length} rated`} />
      </div>

      <div className={s.card}>
        <div className={s.cardHead}>
          <Icon name="chart" size={16} />
          <span className="label-md">Where replies came from</span>
          <span className="body-xs text-tertiary">All teams · plus {kaiClosed} requests KAI closed itself, which never reached the desk</span>
        </div>
        <div className={s.cardBody}>
          <Split rows={rows} />
        </div>
      </div>

      <div className={s.card}>
        <div className={s.cardHead}>
          <Icon name="users" size={16} />
          <span className="label-md">By team</span>
        </div>
        <table className={s.table}>
          <thead>
            <tr>
              <th>Team</th>
              <th>Replies</th>
              <th style={{ width: '45%' }}>Where they came from</th>
              <th>Avg change</th>
            </tr>
          </thead>
          <tbody>
            {teams.map((g) => {
              const ch = g.rows.filter((r) => r.o.change).map((r) => r.o.change!);
              return (
                <tr key={g.name}>
                  <td className={s.reqTitle}>{g.name}</td>
                  <td className="body-sm">{g.rows.length}</td>
                  <td>
                    <Split rows={g.rows} compact />
                  </td>
                  <td className="body-sm">{ch.length ? `${Math.round(ch.reduce((a, b) => a + b, 0) / ch.length)}%` : '–'}</td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>

      <div className={s.card}>
        <div className={s.cardHead}>
          <Icon name="star" size={16} />
          <span className="label-md">Ratings on requests that reached a person</span>
          <span className="body-xs text-tertiary">Lowest first</span>
        </div>
        {rated.length ? (
          <table className={s.table}>
            <thead>
              <tr>
                <th>Request</th>
                <th>Rating</th>
                <th>What they said</th>
                <th>Last reply</th>
              </tr>
            </thead>
            <tbody>
              {ratedPage.rows.map(({ t, f }) => (
                <tr key={t.id}>
                  <td>
                    <Link to={`/admin/requests/${t.id}`} className={s.idText}>
                      {t.id}
                    </Link>
                    <div className={s.reqTitle}>{t.c.title}</div>
                    <div className={cx('body-xs', s.row)}>
                      {t.req.name} <PortalTag p={t.portal} />
                    </div>
                  </td>
                  <td>
                    <span className={s.stars} aria-label={`${f.rating} of 5 stars`}>
                      {[1, 2, 3, 4, 5].map((n) => (
                        <Icon key={n} name="star" size={16} className={n <= f.rating ? '' : s.starOff} />
                      ))}
                    </span>
                  </td>
                  <td className="body-sm">{f.comment || <span className="text-tertiary">No comment</span>}</td>
                  <td>
                    <OriginTag o={t.meta.origins[t.meta.origins.length - 1]} />
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        ) : (
          <p className={s.empty}>No ratings yet.</p>
        )}
        {rated.length > 0 && <Pager paged={ratedPage} noun="ratings" />}
      </div>
    </div>
  );
}

const Tile = ({ n, label }: { n: string; label: string }) => (
  <div className={s.kpi} style={{ cursor: 'default' }}>
    <span className={s.kpiN}>{n}</span>
    <span className="body-sm text-secondary">{label}</span>
  </div>
);
