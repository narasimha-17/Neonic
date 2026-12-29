import frontdesk from '../assets/photos/frontdesk.webp';
import planner from '../assets/photos/planner.webp';
import touch from '../assets/photos/touch.webp';
import van from '../assets/photos/van.webp';
import cafe from '../assets/photos/cafe.webp';
import wallet from '../assets/photos/wallet.webp';
import clock from '../assets/photos/clock.webp';
import house from '../assets/photos/house.webp';
import rail from '../assets/photos/rail.webp';
import '../mascot.css';

/* The photo for each agent template, credited in assets/photos/SOURCES.md. */
const PICTURES = {
  Receptionist: frontdesk,
  'Appointment booking': planner,
  'Customer support': touch,
  'Order enquiries': van,
  'Sales discovery': cafe,
  'Payment reminders': wallet,
  'Renewal reminders': clock,
  'Property enquiries': house,
  'Cart recovery': rail
};

export default function AgentMascot({ label, large = false }) {
  return (
    <span className={`va-mascot${large ? '' : ' va-mascot-small'}`} aria-hidden="true">
      <img src={PICTURES[label] || frontdesk} alt="" loading="lazy" />
    </span>
  );
}
