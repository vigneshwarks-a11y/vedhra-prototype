import { Fragment, useState } from 'react';
import { Button } from '@/components/Button';
import { Badge } from '@/components/primitives';
import { KaiBullets } from '@/components/kai/AgentWorkspace';
import { useKai } from '@/layout/KaiContext';
import { KaiChat } from '@/screens/student/kai/KaiChat';
import { Dialog, EmptyState, Tabs } from '@/components/controls';
import { SlotPicker } from '@/components/kai/SlotPicker';
import t from '@/components/table.module.css';
import { PAST_ROUNDS_SOURCE, goldmanSlots, pastRounds, stageGuide, type Interview } from '@/data/student/placements.sample';
import { appDrive, placementStore, stageShort, usePlacements } from './store';
import { Logo, SuccessBlock, cx } from './parts';
import type { Notify } from './StudentPlacements';
import s from './placements.module.css';

/** Interviews: Upcoming / Past. Join opens 15 minutes before; rounds without a time need a slot booked. */
export function Interviews({ notify }: { notify: Notify }) {
  const st = usePlacements();
  const [view, setView] = useState<'up' | 'past'>('up');
  const { ask } = useKai();
  const [prepOpen, setPrepOpen] = useState<string | null>(null);
  const [booking, setBooking] = useState<Interview | null>(null);
  const [picked, setPicked] = useState<string | undefined>();
  const [booked, setBooked] = useState(false);

  const up = st.interviews.filter((i) => !i.past);
  const past = st.interviews.filter((i) => i.past);
  const rows = view === 'up' ? up : past;
  const appOf = (i: Interview) => st.apps.find((a) => a.id === i.appId)!;

  return (
    <section aria-labelledby="pl-iv" className={s.stack}>
      <div className={s.toolbar}>
        <div className={s.stack4}>
          <h2 id="pl-iv" className="heading-sm text-primary">
            Interviews and assessments
          </h2>
          <p className="body-xs text-tertiary">Times in IST</p>
        </div>
        <Tabs
          label="Interviews"
          value={view}
          onChange={setView}
          items={[
            { id: 'up', label: `Upcoming · ${up.filter((i) => !i.cancelled).length}` },
            { id: 'past', label: `Past · ${past.length}` },
          ]}
        />
      </div>
      {rows.length === 0 ? (
        <EmptyState icon="calendar" title="No upcoming interviews" body="Open an application to see its full stage timeline." />
      ) : (
        <div className={`${t.wrap} ${s.tableScroll}`}>
          <table className={t.table}>
            <thead>
              <tr>
                <th scope="col">Job</th>
                <th scope="col">Round</th>
                <th scope="col">Date</th>
                <th scope="col">Time</th>
                <th scope="col">Action</th>
              </tr>
            </thead>
            <tbody>
              {rows.map((i) => {
                const d = appDrive(appOf(i));
                return (
                  <Fragment key={i.id}>
                    <tr className={i.cancelled ? s.muted : undefined}>
                      <th scope="row" style={{ fontWeight: 'inherit' }}>
                        <span className={s.cellCo}>
                          <Logo text={d.logo} size="sm" />
                          <span className={s.stack4}>
                            <span className="label-md text-primary">{d.role}</span>
                            <span className="body-xs text-tertiary">{d.company}</span>
                          </span>
                        </span>
                      </th>
                      <td>
                        <span className={s.stack4}>
                          <span>{i.round}</span>
                          <span className="body-xs text-tertiary">{i.mode}</span>
                        </span>
                      </td>
                      <td className="tabular">{i.date ?? <span className="text-tertiary">Not booked</span>}</td>
                      <td className="tabular">{i.time ?? '—'}</td>
                      <td>
                        {i.past ? (
                          i.outcome && <Badge tone={i.outcome.tone}>{i.outcome.label}</Badge>
                        ) : i.cancelled ? (
                          <Badge tone="neutral">Cancelled · tier freeze</Badge>
                        ) : i.needsSlot ? (
                          <span className={s.stack4}>
                            <Button
                              size="sm"
                              icon="calendar"
                              onClick={() => {
                                setBooking(i);
                                setPicked(undefined);
                                setBooked(false);
                              }}
                            >
                              Book slot
                            </Button>
                            <span className="body-xs text-warning">Book by {i.bookBy}</span>
                          </span>
                        ) : (
                          <span className={s.stack4}>
                            <span className={s.row}>
                              {/Video call/.test(i.mode) ? (
                                <Button size="sm" icon="video" variant="primary" to={`/student/placements/interviews/${i.id}/room`} aria-describedby={`join-${i.id}`}>
                                  Join
                                </Button>
                              ) : (
                                <Button size="sm" icon="video" disabled aria-describedby={`join-${i.id}`}>
                                  Join
                                </Button>
                              )}
                            </span>
                            <span id={`join-${i.id}`} className="body-xs text-tertiary">
                              {i.joinNote}
                            </span>
                          </span>
                        )}
                      </td>
                    </tr>
                  </Fragment>
                );
              })}
            </tbody>
          </table>
        </div>
      )}

      {(() => {
        const iv = st.interviews.find((x) => x.id === prepOpen);
        if (!iv) return null;
        const d = appDrive(appOf(iv));
        const tips = pastRounds[d.id]?.[iv.round];
        const stage = stageShort(iv.round);
        return (
          <KaiChat
            open
            onClose={() => setPrepOpen(null)}
            title={`Prep for ${d.company} · ${stage}`}
            context={`Placements · uses ${tips ? PAST_ROUNDS_SOURCE : 'the stage description'} · suggestions only`}
            intro={`Let’s get you ready for the ${d.company} ${iv.round.toLowerCase()} on ${iv.date}. ${tips ? 'I have notes from seniors who sat this round.' : 'I don’t have notes from past rounds for this one, so I’ll go from what this stage usually checks.'}`}
            steps={[
              {
                id: 'focus',
                ask: 'What would help most right now?',
                label: 'Focus',
                options: [
                  ...(tips ? [{ value: 'past', label: 'What came up in past rounds', hint: `${tips.length} notes from seniors` }] : []),
                  { value: 'stage', label: 'What this round checks', hint: 'From the stage description' },
                  { value: 'both', label: 'Both' },
                ],
                suggest: [tips ? 'both' : 'stage'],
              },
            ]}
            working={() => [tips ? `Read ${tips.length} notes from past ${d.company} rounds` : 'Read the stage description', 'Kept only what fits this round', 'Wrote your prep list']}
            resultTitle={`${d.company} · ${stage}: prep tips`}
            renderResult={(a) => {
              const f = a.focus?.[0] ?? 'both';
              const items = [...(f !== 'stage' && tips ? tips : []), ...(f !== 'past' || !tips ? [stageGuide(iv.round)] : [])];
              return <KaiBullets items={items} />;
            }}
            followUps={[
              {
                label: 'How should I use the time before it?',
                reply: 'Do one timed practice set the day before, review your own project in detail, and check the invitation for the platform and rules. Keep the last evening light.',
              },
              {
                label: 'Where do these tips come from?',
                reply: tips ? `${PAST_ROUNDS_SOURCE}. They are seniors’ notes, so the real round may differ.` : 'From the stage description the recruiter shared. They are suggestions only.',
              },
            ]}
            confirmLabel="Make a practice set"
            confirmIcon="quiz"
            onConfirm={() => {
              setPrepOpen(null);
              ask(`Make me a practice set for ${d.company}’s ${stage} round, from the placement archive.`);
            }}
            footnote="Suggestions only. The practice set opens in Ask KAI and is never shared with recruiters."
          />
        );
      })()}
      <Dialog
        open={!!booking}
        onClose={() => setBooking(null)}
        width={520}
        title={booked ? 'Slot booked' : `Book a slot · ${booking ? appDrive(appOf(booking)).company : ''}`}
        description={booked ? undefined : `${booking?.round} · ${booking?.mode}. Pick one time; the recruiter’s calendar holds it for you.`}
        footer={
          booked ? (
            <Button variant="primary" onClick={() => setBooking(null)}>
              Done
            </Button>
          ) : (
            <>
              <Button onClick={() => setBooking(null)}>Cancel</Button>
              <Button
                variant="primary"
                disabled={!picked}
                onClick={() => {
                  placementStore.bookSlot(booking!.id, picked!);
                  setBooked(true);
                  notify(`${booking ? appDrive(appOf(booking)).company : ''} interview booked for ${picked}`);
                }}
              >
                Book {picked ?? 'slot'}
              </Button>
            </>
          )
        }
      >
        {booked ? (
          <SuccessBlock title={`${picked} is confirmed`}>
            <ul className={cx('body-sm text-secondary', s.bullets)}>
              <li>In Upcoming · join link opens 15 minutes before.</li>
            </ul>
          </SuccessBlock>
        ) : (
          <SlotPicker label="Available slots" source="KAI · checked against your timetable and the recruiter’s open slots · you choose" slots={goldmanSlots} picked={picked} onPick={(sl) => setPicked(sl.label)} />
        )}
        {!booked && picked && (
          <button type="button" className={cx('label-sm', s.textBtn)} onClick={() => setPicked(undefined)}>
            Choose another time
          </button>
        )}
      </Dialog>
    </section>
  );
}
