import { useEffect, useState } from 'react';
import { IconButton } from './primitives';
import s from './Pager.module.css';

/**
 * Table pagination (HOD tables): `usePaged` slices a list into pages and goes back to page 1 when `resetOn`
 * changes (tab, search, filters). `<Pager>` renders “1–10 of 18 …”, previous/next and “Page 1 of 2” under the
 * table, and nothing when everything fits on one page.
 */
export function usePaged<T>(list: T[], resetOn: unknown[] = [], size = 10) {
  const [page, setPage] = useState(0);
  // eslint-disable-next-line react-hooks/exhaustive-deps
  useEffect(() => setPage(0), resetOn);
  const pages = Math.max(1, Math.ceil(list.length / size));
  const cur = Math.min(page, pages - 1);
  const from = cur * size;
  return { rows: list.slice(from, from + size), page: cur, pages, from, total: list.length, size, setPage };
}

export function Pager({ paged, noun = 'rows' }: { paged: ReturnType<typeof usePaged<unknown>>; noun?: string }) {
  const { page, pages, from, rows, total, setPage } = paged;
  if (pages <= 1) return null;
  return (
    <div className={s.pager}>
      <span className="body-sm text-secondary tabular">
        {from + 1}–{from + rows.length} of {total} {noun}
      </span>
      <span className={s.btns}>
        <IconButton icon="chevron-left" iconSize={16} appearance="secondary" aria-label="Previous page" disabled={page === 0} onClick={() => setPage(page - 1)} />
        <span className="body-sm text-secondary tabular" aria-live="polite">
          Page {page + 1} of {pages}
        </span>
        <IconButton icon="chevron-right" iconSize={16} appearance="secondary" aria-label="Next page" disabled={page >= pages - 1} onClick={() => setPage(page + 1)} />
      </span>
    </div>
  );
}
