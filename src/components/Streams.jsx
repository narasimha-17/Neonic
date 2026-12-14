import { useEffect, useRef } from 'react';
import { paintStreams } from '../lib/streams.js';

export default function Streams({ anchorRef }) {
  const hostRef = useRef(null);
  const baseRef = useRef(null);
  const glowRef = useRef(null);

  useEffect(
    () => paintStreams(hostRef.current, baseRef.current, glowRef.current, anchorRef.current),
    [anchorRef]
  );

  return (
    <div className="streams" ref={hostRef}>
      <canvas ref={baseRef} />
      <canvas ref={glowRef} />
    </div>
  );
}
