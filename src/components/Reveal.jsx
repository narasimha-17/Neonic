import { useEffect, useRef, useState } from 'react';

/* Fades its content in the first time it scrolls into view. */
export default function Reveal({ as: Tag = 'div', className = '', delay = 0, style, children, ...rest }) {
  const ref = useRef(null);
  const [state, setState] = useState('hidden');

  useEffect(() => {
    let timer;
    const observer = new IntersectionObserver(([entry]) => {
      if (!entry.isIntersecting) return;
      setState('entering');
      /* Drop the stagger delay afterwards so hover effects respond immediately. */
      timer = setTimeout(() => setState('done'), 900 + delay);
      observer.disconnect();
    }, { rootMargin: '0px 0px -8% 0px' });
    observer.observe(ref.current);
    return () => { observer.disconnect(); clearTimeout(timer); };
  }, [delay]);

  return (
    <Tag
      ref={ref}
      className={`${className} reveal${state === 'hidden' ? '' : ' in'}`}
      style={state === 'entering' ? { ...style, transitionDelay: `${delay}ms` } : style}
      {...rest}
    >
      {children}
    </Tag>
  );
}

/* Pointer-following highlight for cards. */
export function spotlight(event) {
  const card = event.currentTarget;
  const rect = card.getBoundingClientRect();
  card.style.setProperty('--mx', `${event.clientX - rect.left}px`);
  card.style.setProperty('--my', `${event.clientY - rect.top}px`);
}
