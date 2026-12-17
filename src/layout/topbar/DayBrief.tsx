import { useEffect, useId, useRef, useState, useSyncExternalStore } from "react";
import { createPortal } from "react-dom";
import { useLocation, useNavigate } from "react-router-dom";
import { Button } from "@/components/Button";
import { Checkbox } from "@/components/Checkbox";
import { Icon } from "@/components/Icon";
import { Badge, IconButton } from "@/components/primitives";
import { dayBrief } from "@/data/student/home.sample";
import { STUDENT_FIRST } from "@/data/student/home.sample";
import s from "./dayBrief.module.css";

const cx = (...c: (string | false | undefined | null)[]) =>
  c.filter(Boolean).join(" ");
const KEY = "vedhra.student.daybrief.v1";
type Saved = { showOnLogin: boolean; done: string[] };
const read = (): Saved => {
  try {
    return {
      showOnLogin: true,
      done: [],
      ...JSON.parse(localStorage.getItem(KEY) ?? "{}"),
    };
  } catch {
    return { showOnLogin: true, done: [] };
  }
};
const write = (v: Saved) => {
  try {
    localStorage.setItem(KEY, JSON.stringify(v));
  } catch {
    /* private mode */
  }
};

/* Shared done-state for the pill, the pop-up and the inline brief on Home */
let store: Saved = read();
const subs = new Set<() => void>();
const useSaved = (): [Saved, (v: Saved) => void] => [
  useSyncExternalStore((f) => (subs.add(f), () => subs.delete(f)), () => store),
  (v: Saved) => {
    store = v;
    write(v);
    subs.forEach((f) => f());
  },
];


/**
 * Student Day brief (S01 pill "Your day · 3" + S01.1 popup 173:1472). Same pattern as the faculty
 * morning brief: solid bg/brand header, chips, 3-segment progress, numbered items (first highlighted
 * with the one Primary), "Also today", Show on login · Tune brief · Got it. Pill on every student screen; pops up on login (Home) only.
 */
export function DayBrief() {
  const { pathname } = useLocation();
  const navigate = useNavigate();
  const [saved, update] = useSaved();
  const [open, setOpen] = useState(false);
  const pillRef = useRef<HTMLButtonElement>(null);
  const dialogRef = useRef<HTMLDivElement>(null);
  const titleId = useId();
  const onHome = pathname === "/student";

  // No pop-up: the brief lives on Home. The pill takes you there and highlights it.
  // Close when leaving the page (not on first render, or the login pop-up would never show)
  const lastPath = useRef(pathname);
  useEffect(() => {
    if (lastPath.current === pathname) return;
    lastPath.current = pathname;
    setOpen(false);
  }, [pathname]);

  const close = () => {
    setOpen(false);
    pillRef.current?.focus();
  };
  useEffect(() => {
    if (!open) return;
    dialogRef.current?.querySelector<HTMLElement>("[data-autofocus]")?.focus();
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && close();
    document.addEventListener("keydown", onKey);
    document.body.dataset.overlay = "1";
    return () => {
      document.removeEventListener("keydown", onKey);
      delete document.body.dataset.overlay;
    };
  }, [open]);

  const left = dayBrief.items.filter((i) => !saved.done.includes(i.id)).length;

  const firstOpen = dayBrief.items.find((i) => !saved.done.includes(i.id))?.id;

  return (
    <>
      <button
        ref={pillRef}
        type="button"
        className={s.pill}
                aria-expanded={open}
        onClick={() => {
          const go = () => {
            const el = document.getElementById("day-brief");
            el?.scrollIntoView({ behavior: "smooth", block: "start" });
            el?.focus({ preventScroll: true });
          };
          if (onHome) go();
          else {
            navigate("/student");
            setTimeout(go, 400);
          }
        }}
      >
        <Icon name="sparkles" size={14} />
        <span className="label-sm">Your day</span>
        <span className={cx("label-sm", s.count)} aria-label={`${left} left`}>
          {left}
        </span>
      </button>
      {open &&
        createPortal(
          <div
            className={s.scrim}
            onMouseDown={(e) => e.target === e.currentTarget && close()}
          >
            <div
              ref={dialogRef}
              className={s.popup}
              role="dialog"
              aria-modal="true"
              aria-labelledby={titleId}
            >
              <div className={s.head}>
                <div className={s.headTop}>
                  <p className={cx("caption-overline", s.eyebrow)}>
                    <Icon name="sparkles" size={14} />
                    {dayBrief.eyebrow}
                  </p>
                  <IconButton
                    icon="close"
                    iconSize={20}
                    className={s.close}
                    aria-label="Close day brief"
                    onClick={close}
                  />
                </div>
                <h2 id={titleId} className={cx("heading-xl", s.title)}>
                  Good morning, {STUDENT_FIRST}
                </h2>
                <p className="body-sm">{dayBrief.summary}</p>
                <ul className={s.chips}>
                  {dayBrief.chips.map((c) => (
                    <li key={c.label} className={cx("label-sm", s.chip)}>
                      <Icon name={c.icon} size={14} />
                      {c.label}
                    </li>
                  ))}
                </ul>
                <div className={s.progress} aria-hidden="true">
                  {dayBrief.items.map((i) => (
                    <span
                      key={i.id}
                      className={cx(
                        s.seg,
                        saved.done.includes(i.id) && s.segDone,
                      )}
                    />
                  ))}
                </div>
                <p className="body-xs">
                  {dayBrief.items.length - left} of {dayBrief.items.length} done
                </p>
              </div>

              <div className={s.body}>
                <ol className={s.items}>
                  {dayBrief.items.map((it, i) => {
                    const done = saved.done.includes(it.id);
                    const first = it.id === firstOpen;
                    return (
                      <li
                        key={it.id}
                        className={cx(
                          s.item,
                          first && s.itemFirst,
                          done && s.itemDone,
                        )}
                      >
                        <span
                          className={cx("label-md", s.num, first && s.numFirst)}
                          aria-hidden="true"
                        >
                          {done ? <Icon name="check" size={14} /> : i + 1}
                        </span>
                        <span className={s.itemText}>
                          <span className={s.itemTitle}>
                            <span className="label-md text-primary">
                              {it.title}
                            </span>
                            {it.status && !done && (
                              <Badge tone="warning">{it.status}</Badge>
                            )}
                            {done && <Badge tone="success">Done</Badge>}
                          </span>
                          <span className="body-xs text-tertiary">
                            {it.meta}
                            {it.kai && (
                              <span className={cx("text-ai", s.kai)}>
                                <Icon name="sparkles" size={12} />
                                {it.kai}
                              </span>
                            )}
                          </span>
                        </span>
                        <Button
                          size="sm"
                          variant={first ? "primary" : "secondary"}
                          width={112}
                          onClick={() => {
                            if (!done)
                              update({
                                ...saved,
                                done: [...saved.done, it.id],
                              });
                            setOpen(false);
                            navigate(it.to);
                          }}
                        >
                          {it.action}
                        </Button>
                      </li>
                    );
                  })}
                </ol>
                <p className={cx("body-xs text-secondary", s.also)}>
                  <span className="label-sm text-primary">Also today</span>
                  {dayBrief.alsoToday}
                </p>
                <p className="body-xs text-tertiary">
                  KAI {dayBrief.source}. Suggestions only.
                </p>
              </div>

              <div className={s.foot}>
                <label className={s.check}>
                  <Checkbox
                    checked={saved.showOnLogin}
                    onChange={(e) =>
                      update({ ...saved, showOnLogin: e.target.checked })
                    }
                    aria-label="Show on login"
                  />
                  <span className="body-sm text-secondary">Show on login</span>
                </label>
                <Button
                  icon="settings"
                  onClick={() => {
                    setOpen(false);
                    navigate("/student/settings/kai");
                  }}
                >
                  Tune brief
                </Button>
                <Button onClick={close} data-autofocus>
                  Got it
                </Button>
              </div>
            </div>
          </div>,
          document.body,
        )}
    </>
  );
}

