import { useEffect, useRef } from 'react';
import { startAurora } from '../lib/aurora.js';

export default function Aurora() {
  const ref = useRef(null);
  useEffect(() => startAurora(ref.current), []);
  return <canvas ref={ref} className="aurora" aria-hidden="true" />;
}
