import { useEffect, useRef } from 'react';
import { paintLines } from '../lib/lines.js';

/* Thin flowing lines behind the hero. Decoration only. */
export default function BackLines({ className = '', pattern }) {
  const hostRef = useRef(null);
  const canvasRef = useRef(null);
  useEffect(() => paintLines(hostRef.current, canvasRef.current, pattern), [pattern]);
  return (
    <div className={`hero-lines ${className}`} ref={hostRef} aria-hidden="true">
      <canvas ref={canvasRef} />
    </div>
  );
}
