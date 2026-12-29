import SquareFace from './SquareFace.jsx';

/* An agent template's face: the colour comes from its category, and each template has its own outline. */
const HUES = { 'Front desk': 226, Appointments: 226, Support: 160, Orders: 22, 'Lead qualification': 100, Collections: 250, Reminders: 345, Recovery: 22 };
const LOOKS = {
  Receptionist: 'round',
  'Appointment booking': 'cog',
  'Customer support': 'soft',
  'Order enquiries': 'crown',
  'Sales discovery': 'round',
  'Payment reminders': 'cog',
  'Renewal reminders': 'crown',
  'Property enquiries': 'soft',
  'Cart recovery': 'cog'
};

export default function AgentMascot({ label, category, large = false }) {
  return (
    <span className={`va-mascot${large ? '' : ' va-mascot-small'}`} aria-hidden="true">
      <SquareFace name={label} hue={HUES[category] ?? HUES['Front desk']} shape={LOOKS[label] || 'round'} />
    </span>
  );
}
