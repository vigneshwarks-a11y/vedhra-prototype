import { useEffect, useState } from 'react';

/**
 * When the page is wider than the screen (a desktop layout on a phone), fixed elements anchor to the wider layout
 * viewport. Pin the Ask KAI layer to what is actually visible instead.
 */
export function useVisibleBox() {
  const [box, setBox] = useState<{ left: number; top: number; width: number; height: number } | null>(null);
  useEffect(() => {
    const vv = window.visualViewport;
    if (!vv) return;
    const update = () =>
      setBox(Math.abs(window.innerWidth - vv.width) > 1 || Math.abs(window.innerHeight - vv.height) > 1 ? { left: vv.offsetLeft, top: vv.offsetTop, width: vv.width, height: vv.height } : null);
    update();
    vv.addEventListener('resize', update);
    vv.addEventListener('scroll', update);
    return () => {
      vv.removeEventListener('resize', update);
      vv.removeEventListener('scroll', update);
    };
  }, []);
  return box;
}
