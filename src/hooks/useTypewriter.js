import { useEffect, useState } from 'react';

/*
 * Types each line out, holds it, erases it and moves to the next.
 * Returns null while it is off (so the caller can show its normal text), otherwise the text typed so far.
 * `lines` should be a stable array (declared outside the component).
 */
export default function useTypewriter(lines, enabled) {
  const [text, setText] = useState(null);

  useEffect(() => {
    const still = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    if (!enabled || still || !lines.length) { setText(null); return undefined; }
    let line = 0;
    let count = 0;
    let erasing = false;
    let timer = 0;

    const tick = () => {
      const full = lines[line];
      if (!erasing) {
        count += 1;
        setText(full.slice(0, count));
        if (count === full.length) { erasing = true; timer = setTimeout(tick, 1900); return; }
        timer = setTimeout(tick, 42 + Math.random() * 38);
      } else {
        count -= 1;
        setText(full.slice(0, count));
        if (count === 0) { erasing = false; line = (line + 1) % lines.length; timer = setTimeout(tick, 350); return; }
        timer = setTimeout(tick, 18);
      }
    };

    timer = setTimeout(tick, 900);
    return () => clearTimeout(timer);
  }, [lines, enabled]);

  return text;
}
