import laptopCode from '../assets/photos/laptop-code.webp';
import typingDesk from '../assets/photos/typing-desk.webp';
import notepadLaptop from '../assets/photos/notepad-laptop.webp';
import gearDesk from '../assets/photos/gear-desk.webp';
import canyon from '../assets/photos/canyon.webp';
import camera from '../assets/photos/camera.webp';
import typewriter from '../assets/photos/typewriter.webp';
import studioKit from '../assets/photos/studio-kit.webp';
import book from '../assets/photos/book.webp';
import ereader from '../assets/photos/ereader.webp';
import planner from '../assets/photos/planner.webp';
import cafe from '../assets/photos/cafe.webp';
import desk from '../assets/photos/desk.webp';
import cars from '../assets/photos/cars.webp';
import wallet from '../assets/photos/wallet.webp';
import openRoad from '../assets/photos/open-road.webp';

/*
 * The four cards under the message box, for each section that shows the home screen. Chat has its own
 * upload and recording cards in Workspace.jsx. A card fills the message box (`prompt`), opens a page
 * (`view` or `href`) or asks for a file (`action`).
 */
export const HOME_CARDS = {
  build: [
    { title: 'Explain code', text: 'Paste code and get it in plain words', photo: laptopCode, prompt: 'Explain what this code does: ' },
    { title: 'Fix a bug', text: 'Share the error and find the cause', photo: typingDesk, prompt: 'Find the cause of this error and fix it: ' },
    { title: 'Write a function', text: 'Describe it and get working code', photo: notepadLaptop, prompt: 'Write a function that ' },
    { title: 'Buson Dev', text: 'Open the editor with a live preview', photo: gearDesk, href: 'dev.html' }
  ],
  create: [
    { title: 'Generate images', text: 'Describe an idea and turn it into a picture', photo: canyon, prompt: 'Generate an image of ' },
    { title: 'Design studio', text: 'Keep your pictures in one gallery', photo: camera, view: 'studio' },
    { title: 'Write a draft', text: 'Emails, posts and stories to edit', photo: typewriter, prompt: 'Write a first draft of ' },
    { title: 'Brainstorm ideas', text: 'Ten directions to push further', photo: studioKit, prompt: 'Brainstorm ten ideas for ' }
  ],
  learn: [
    { title: 'Explain a topic', text: 'From the basics, with an example', photo: book, prompt: 'Explain this to me simply: ' },
    { title: 'Quiz me', text: 'Practice questions, one at a time', photo: ereader, prompt: 'Quiz me on ' },
    { title: 'Study plan', text: 'Break a goal into weeks and days', photo: planner, prompt: 'Make a study plan for ' },
    { title: 'Ask a question', text: 'Anything you are curious about', photo: cafe, prompt: 'I have a question: ' }
  ],
  work: [
    { title: 'Summarise a document', text: 'Attach a file to work from', photo: desk, action: 'files' },
    { title: 'Compare responses', text: 'See two answers side by side', photo: cars, view: 'compare' },
    { title: 'Integrations', text: 'Preview the apps you could connect', photo: wallet, view: 'integrations' },
    { title: 'Think through a decision', text: 'Weigh the options and risks', photo: openRoad, prompt: 'Help me think through this decision: ' }
  ]
};
