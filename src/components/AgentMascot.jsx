import { useId } from 'react';

/*
 * The agent's face: a round glassy body with a smile and little feet, with sound bars behind it.
 * It holds something that shows its job (a bill for payments, a calendar for bookings), and wears the
 * colours of its category.
 */
const LOOKS = {
  'Front desk': ['#e8f0ff', '#5b8def', '#4a64e8', '#22d3b5'],
  Appointments: ['#e3fbfb', '#22c1c3', '#2f7df0', '#10e0a8'],
  Support: ['#e6fbef', '#2fd47f', '#2b9fe6', '#12d9a0'],
  Orders: ['#fff3e0', '#ffa63d', '#f2711c', '#ffcf4a'],
  'Lead qualification': ['#f1eaff', '#9b7cf6', '#7c4ddb', '#ff7ac6'],
  Collections: ['#e9edff', '#6a7dff', '#3b3fd8', '#23d3c0'],
  Reminders: ['#ffeaea', '#ff7a6b', '#e5395a', '#ffb04a'],
  Recovery: ['#ffe9f2', '#ff7eb3', '#ff5c8a', '#ffb347']
};

/* What each template's agent holds, drawn in a 22 by 26 box and scaled up. Outlines use the category's edge colour, accents its second colour. */
const PAPER = 'var(--paper)';
const ACCENT = 'var(--phones)';
const PROPS = {
  /* a receipt with a total line */
  'Payment reminders': (
    <>
      <path d="M3 1h14a2 2 0 0 1 2 2v21l-3-2-3 2-3-2-3 2-3-2-2 1.500V3a2 2 0 0 1 2-2Z" fill={PAPER} />
      <path d="M6 6h9M6 10h9M6 14h5" />
      <rect x="6" y="17" width="9" height="3" rx="1" fill={ACCENT} stroke="none" />
    </>
  ),
  /* a service bell */
  Receptionist: (
    <>
      <path d="M2 18a9 9 0 0 1 18 0Z" fill={PAPER} />
      <rect x="0" y="18" width="22" height="4" rx="2" fill={ACCENT} stroke="none" />
      <path d="M11 7V4.500M8 4.500h6" />
    </>
  ),
  /* a calendar with a tick */
  'Appointment booking': (
    <>
      <rect x="1" y="3" width="20" height="20" rx="3.500" fill={PAPER} />
      <path d="M1 9V6.500A3.500 3.500 0 0 1 4.500 3h13A3.500 3.500 0 0 1 21 6.500V9Z" fill={ACCENT} stroke="none" />
      <path d="M6 1v4M16 1v4" />
      <path d="m7 16 3 3 6-6" stroke={ACCENT} />
    </>
  ),
  /* a speech bubble */
  'Customer support': (
    <>
      <path d="M4 2h14a3 3 0 0 1 3 3v9a3 3 0 0 1-3 3h-7l-5 5v-5H4a3 3 0 0 1-3-3V5a3 3 0 0 1 3-3Z" fill={PAPER} />
      <g fill={ACCENT} stroke="none"><circle cx="6.500" cy="9.500" r="1.400" /><circle cx="11" cy="9.500" r="1.400" /><circle cx="15.500" cy="9.500" r="1.400" /></g>
    </>
  ),
  /* a parcel */
  'Order enquiries': (
    <>
      <path d="M11 1 21 6v12l-10 6L1 18V6l10-5Z" fill={PAPER} />
      <path d="m1 6 10 5 10-5M11 11v13" />
      <path d="m6 3.500 10 5v4" stroke={ACCENT} />
    </>
  ),
  /* a target with an arrow */
  'Sales discovery': (
    <>
      <circle cx="11" cy="14" r="10" fill={PAPER} />
      <circle cx="11" cy="14" r="6" />
      <circle cx="11" cy="14" r="2.400" fill={ACCENT} stroke="none" />
      <path d="M11 14 20 4M16 3.500l4 .5.500 4" stroke={ACCENT} strokeWidth="1.900" />
    </>
  ),
  /* an alarm clock */
  'Renewal reminders': (
    <>
      <circle cx="11" cy="15" r="9" fill={PAPER} />
      <path d="M11 10v5l3.500 2" />
      <path d="M3 5.500a4.500 4.500 0 0 1 5.500-3M19 5.500a4.500 4.500 0 0 0-5.500-3" stroke={ACCENT} strokeWidth="2" />
    </>
  ),
  /* a house */
  'Property enquiries': (
    <>
      <path d="M4 12v12h14V12" fill={PAPER} />
      <path d="M1 13 11 3l10 10" stroke={ACCENT} strokeWidth="2" fill="none" />
      <rect x="9" y="16" width="4" height="8" rx="1" fill={ACCENT} stroke="none" />
    </>
  ),
  /* a shopping cart with an item left in it */
  'Cart recovery': (
    <>
      <path d="M1 3h3.500l3 14h11l2.500-10H6" fill={PAPER} />
      <rect x="10.500" y="8" width="5.500" height="5.500" rx="1.200" fill={ACCENT} stroke="none" />
      <g fill={ACCENT} stroke="none"><circle cx="9.500" cy="21.500" r="2" /><circle cx="17.500" cy="21.500" r="2" /></g>
    </>
  )
};

const BARS = [[5, 10], [10, 18], [15, 12]];

export default function AgentMascot({ label, category, large = false }) {
  const [tint, edge, phones, feet] = LOOKS[category] || LOOKS['Front desk'];
  const id = useId();
  return (
    <span className={`va-mascot${large ? '' : ' va-mascot-small'}`} style={{ '--tint': tint, '--edge': edge, '--phones': phones, '--feet': feet }} aria-hidden="true">
      <svg viewBox="0 0 100 80">
        <defs>
          <linearGradient id={`${id}b`} x1="0" y1="0" x2="0" y2="1">
            <stop offset="0" stopColor="var(--body-top)" />
            <stop offset="1" stopColor="var(--tint)" />
          </linearGradient>
        </defs>
        {BARS.map(([x, h]) => <rect key={x} x={x - 1} y={42 - h / 2} width="2" height={h} rx="1" fill="var(--edge)" opacity=".28" />)}
        <ellipse cx="40" cy="72" rx="18" ry="3.500" fill="var(--feet)" opacity=".22" />
        <ellipse cx="33" cy="68.500" rx="5.500" ry="3.800" fill="var(--feet)" />
        <ellipse cx="47" cy="68.500" rx="5.500" ry="3.800" fill="var(--feet)" />
        <circle cx="40" cy="42" r="22" fill={`url(#${id}b)`} stroke="var(--edge)" strokeWidth="2.200" />
        <circle cx="33.500" cy="41" r="2.300" fill="var(--face)" />
        <circle cx="46.500" cy="41" r="2.300" fill="var(--face)" />
        <path d="M33 48c2 3.200 12 3.200 14 0" fill="none" stroke="var(--face)" strokeWidth="2.400" strokeLinecap="round" />
        {/* what it holds, with its hand on top */}
        <g transform="translate(63 12) rotate(7) scale(1.45)" stroke="var(--edge)" strokeWidth="1.300" strokeLinecap="round" strokeLinejoin="round" fill="none">
          {PROPS[label]}
        </g>
        <circle cx="63.500" cy="47" r="4.600" fill={`url(#${id}b)`} stroke="var(--edge)" strokeWidth="2" />
      </svg>
    </span>
  );
}
