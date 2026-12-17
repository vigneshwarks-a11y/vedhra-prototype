import { useCallback, useState } from 'react';
import { Button } from '@/components/Button';
import { Icon } from '@/components/Icon';
import { Card } from '@/components/composites';
import { EmptyState, Input, PageHeader, Tabs, Toast } from '@/components/controls';
import { Badge, IconButton } from '@/components/primitives';
import { learningPlatforms, LIB_CATS, libItems, type LibCat, type LibItem } from '@/data/student/placementsPrep.sample';
import s from '@/screens/student/prep/prep.module.css';

type F = 'all' | LibCat | 'saved';
const TAG_TONE = { Required: 'danger', Recommended: 'info', Optional: 'neutral' } as const;

/** Resource Library (Ken42 · Placements › Resources): category tabs with counts, search, a card per resource (one line each), save and open in place. */
export function Resources() {
  const [saved, setSaved] = useState<Set<string>>(() => new Set(libItems.filter((r) => r.saved).map((r) => r.id)));
  const [f, setF] = useState<F>('all');
  const [q, setQ] = useState('');
  const [toast, setToast] = useState<string | null>(null);
  const closeToast = useCallback(() => setToast(null), []);
  const match = (r: LibItem) => !q.trim() || `${r.title} ${r.meta} ${r.about}`.toLowerCase().includes(q.trim().toLowerCase());
  const inTab = (r: LibItem) => f === 'all' || (f === 'saved' ? saved.has(r.id) : r.cat === f);
  const rows = libItems.filter((r) => inTab(r) && match(r));
  const toggle = (id: string) =>
    setSaved((cur) => {
      const next = new Set(cur);
      if (next.has(id)) next.delete(id);
      else next.add(id);
      return next;
    });
  const groups = LIB_CATS.map((c) => ({ ...c, items: rows.filter((r) => r.cat === c.id) })).filter((g) => g.items.length);

  return (
    <div className={s.page}>
      <PageHeader title="Resource library" />
      <div className={s.toolbar}>
        <Tabs<F>
          label="Category"
          value={f}
          onChange={setF}
          items={[
            { id: 'all', label: 'All', count: libItems.length },
            ...LIB_CATS.map((c) => ({ id: c.id as F, label: c.label, count: libItems.filter((r) => r.cat === c.id).length })),
            { id: 'saved', label: 'Saved', count: saved.size },
          ]}
        />
        <Input icon="search" className={s.search} value={q} onChange={(e) => setQ(e.target.value)} placeholder="Search resources" aria-label="Search resources" />
      </div>

      {groups.length === 0 ? (
        <EmptyState icon="bookmark" title={f === 'saved' ? 'Nothing saved yet' : 'No resources match'} />
      ) : (
        groups.map((g) => (
          <Card key={g.id} aria-labelledby={`lib-${g.id}`}>
            <div className={s.sectionHead}>
              <Icon name={g.icon} size={16} />
              <h2 id={`lib-${g.id}`}>{g.label}</h2>
              <span className={s.caption}>{g.items.length}</span>
            </div>
            <div className={s.grid3}>
              {g.items.map((r) => {
                const on = saved.has(r.id);
                return (
                  <article key={r.id} className={s.tile} aria-label={r.title}>
                    <div className={s.tileHead}>
                      {r.tag && <Badge tone={TAG_TONE[r.tag]}>{r.tag}</Badge>}
                      {on && <Badge tone="success">Saved</Badge>}
                      <IconButton icon={on ? 'bookmark-check' : 'bookmark'} iconSize={16} aria-pressed={on} aria-label={`${on ? 'Unsave' : 'Save'} ${r.title}`} onClick={() => toggle(r.id)} />
                    </div>
                    <h3 className={s.title} title={r.about}>
                      {r.title}
                    </h3>
                    <p className={s.meta}>{r.meta}</p>
                    <div className={s.tileFoot}>
                      <span className={s.meta}>{r.size}</span>
                      <span className={s.push}>
                        <Button size="sm" icon={r.link ? 'link' : 'eye'} onClick={() => setToast(`${r.title} opened`)}>
                          {r.link ? 'Open link' : 'Open'}
                        </Button>
                      </span>
                    </div>
                  </article>
                );
              })}
            </div>
          </Card>
        ))
      )}

      {(f === 'all' || f === 'external') && !q && (
        <Card aria-labelledby="lib-platforms">
          <div className={s.sectionHead}>
            <Icon name="globe" size={16} />
            <h2 id="lib-platforms">Learning platforms</h2>
          </div>
          <div className={s.grid4}>
            {learningPlatforms.map((p) => (
              <a key={p.name} className={s.platform} href="#" onClick={(e) => (e.preventDefault(), setToast(`${p.name} opens in a new tab`))}>
                <span>
                  {p.name} <Icon name="link" size={14} />
                </span>
              </a>
            ))}
          </div>
        </Card>
      )}
      {toast && <Toast tone="success" message={toast} onClose={closeToast} />}
    </div>
  );
}
