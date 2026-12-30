/*
 * The banner and quickstart tiles under the workspace home. Each one opens something that works:
 * `view` a page, `prompt` the message box, `template` a new Genie agent.
 */
import teapot from '../assets/photos/teapot.webp';
import tiger from '../assets/photos/tiger.webp';
import typewriter from '../assets/photos/typewriter.webp';
import frontdesk from '../assets/photos/frontdesk.webp';
import workspace from '../assets/photos/workspace.webp';
import goldenhour from '../assets/photos/goldenhour.webp';
import book from '../assets/photos/book.webp';
import studioKit from '../assets/photos/studio-kit.webp';
import cars from '../assets/photos/cars.webp';
import camera from '../assets/photos/camera.webp';
import redcup from '../assets/photos/redcup.webp';
import turntable from '../assets/photos/turntable.webp';
import notebook from '../assets/photos/notebook.webp';
import singer from '../assets/photos/singer.webp';
import canyon from '../assets/photos/canyon.webp';
import sparkler from '../assets/photos/sparkler.webp';
import concert from '../assets/photos/concert.webp';
import desk from '../assets/photos/desk.webp';
import station from '../assets/photos/station.webp';
import bar from '../assets/photos/bar.webp';
import cafe from '../assets/photos/cafe.webp';


/* "Start from a template" and "Learn". Photos are credited in assets/photos/SOURCES.md. */
export const PHOTO_TEMPLATES = [
  { title: 'Product shot library', photo: camera, view: 'studio', brief: 'A clean studio product shot of an unbranded vintage camera on warm wood' },
  { title: 'Beverage campaign studio', photo: redcup, view: 'studio', brief: 'A bold campaign picture of an unbranded coffee drink on a deep red background' },
  { title: 'Compare voices', photo: turntable, view: 'voice' },
  { title: 'Answer café calls', photo: cafe, template: 'Receptionist' }
];
export const LESSON = { title: 'Getting started with Neonic', photo: notebook, tour: true };

export const BANNERS = [
  { photo: turntable, title: 'Give your agent a voice', text: 'Browse voice styles in Genie, or design one from a description', action: 'Try it', view: 'voice', hue: 345 },
  { photo: canyon, title: 'Design studio', text: 'Describe a picture and keep what you make in one gallery', action: 'Open studio', view: 'studio', hue: 255 },
  { photo: station, title: 'Put work on Autonomy', text: 'Workflows and agents that carry jobs through', action: 'See workflows', view: 'workflows', hue: 170 },
  { photo: bar, title: 'Think together', text: 'Group chat keeps the room, and Neonic answers when mentioned', action: 'Open group chat', view: 'group', hue: 25 }
];

const tile = (title, photo, run) => ({ title, photo, ...run });

export const QUICKSTARTS = [
  tile('Product poster', teapot, { view: 'studio', brief: 'A clean product poster for a cold coffee on a marble table' }),
  tile('Character sheet', tiger, { view: 'studio', brief: 'A character sheet of an original cartoon explorer, front, side and back views' }),
  tile('Explainer script', typewriter, { prompt: 'Write a one minute explainer video script about ' }),
  tile('Receptionist agent', frontdesk, { template: 'Receptionist' }),
  tile('Landing page', workspace, { prompt: 'Write the HTML for a landing page for ' }),
  tile('Editorial portrait', goldenhour, { view: 'studio', brief: 'An editorial portrait collage of an imaginary model in a bright blue shirt' }),
  tile('Study plan', book, { prompt: 'Make a study plan for ' }),
  tile('Brainstorm board', studioKit, { view: 'brainstorm' }),
  tile('Compare answers', cars, { view: 'compare' })
];

/* The picture cards: what you can do, and ready examples to try. */
const card = (title, text, photo, run) => ({ title, text, photo, ...run });

export const TOOLS = [
  card('Voice styles', 'Hear and pick a voice for your agent', singer, { view: 'voice' }),
  card('Design studio', 'Turn a description into a picture', canyon, { view: 'studio' }),
  card('Voice agent', 'A receptionist you can test by talking', frontdesk, { template: 'Receptionist' }),
  card('Brainstorm', 'Put ideas on a board and star the best', sparkler, { view: 'brainstorm' }),
  card('Compare answers', 'See responses side by side', cars, { view: 'compare' })
];

export const EXAMPLES = [
  card('Podcast intro', 'A short, warm opening script', turntable, { prompt: 'Write a 20 second podcast intro for a show about ' }),
  card('Retro gig poster', 'A neon stage among old screens', concert, { view: 'studio', brief: 'A retro concert poster of a musician surrounded by glowing old television screens' }),
  card('Portfolio page', 'HTML for a one-page site', desk, { prompt: 'Write the HTML for a one-page portfolio for ' }),
  card('Sales summary', 'Turn numbers into plain words', notebook, { prompt: 'Summarise these sales figures in plain words: ' })
];
