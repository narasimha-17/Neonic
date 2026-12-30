/*
 * Genie's voice library. There are no voice models behind these: each one is a pitch and a speed laid
 * over whichever voice the browser has for the language, so how it sounds differs from device to device.
 */

export const VOICE_CATEGORIES = [
  { id: 'Conversational', icon: 'chat' },
  { id: 'Narration', icon: 'book' },
  { id: 'Characters', icon: 'smile' },
  { id: 'Social media', icon: 'share' },
  { id: 'Educational', icon: 'cap' },
  { id: 'Advertisement', icon: 'target' }
];

/* What a voice says when you listen to it. Written without a native speaker's review. */
export const SAMPLES = {
  en: 'Hello, thank you for calling. How can I help you today?',
  te: 'నమస్కారం, కాల్ చేసినందుకు ధన్యవాదాలు. నేను మీకు ఎలా సహాయం చేయగలను?',
  hi: 'नमस्ते, कॉल करने के लिए धन्यवाद। मैं आपकी क्या मदद कर सकती हूँ?',
  ta: 'வணக்கம், அழைத்ததற்கு நன்றி. நான் உங்களுக்கு எப்படி உதவலாம்?',
  kn: 'ನಮಸ್ಕಾರ, ಕರೆ ಮಾಡಿದ್ದಕ್ಕೆ ಧನ್ಯವಾದಗಳು. ನಾನು ನಿಮಗೆ ಹೇಗೆ ಸಹಾಯ ಮಾಡಲಿ?',
  ml: 'നമസ്കാരം, വിളിച്ചതിന് നന്ദി. ഞാൻ എങ്ങനെ സഹായിക്കണം?',
  mr: 'नमस्कार, कॉल केल्याबद्दल धन्यवाद. मी तुमची कशी मदत करू?',
  or: 'ନମସ୍କାର, ଫୋନ୍ କରିଥିବାରୁ ଧନ୍ୟବାଦ। ମୁଁ କିପରି ସାହାଯ୍ୟ କରିପାରିବି?'
};

/* The last value is whether the character is a man ('m') or a woman ('f'). */
const voice = (id, name, mood, category, language, pitch, rate, hue, gender) => ({ id, name, mood, category, language, pitch, rate, hue, gender });

export const LIBRARY = [
  voice('kiran', 'Kiran', 'Calm and steady', 'Narration', 'hi', 0.8, 0.9, 18, 'm'),
  voice('meera', 'Meera', 'Warm and cheerful', 'Educational', 'hi', 1.2, 1, 158, 'f'),
  voice('arjun', 'Arjun', 'Confident and clear', 'Advertisement', 'en', 0.9, 1.1, 340, 'm'),
  voice('noor', 'Noor', 'Soft and friendly', 'Conversational', 'en', 1, 0.9, 130, 'm'),
  voice('tara', 'Tara', 'Bright and quick', 'Social media', 'te', 1.3, 1.2, 210, 'f'),
  voice('dev', 'Dev', 'Deep and slow', 'Characters', 'ta', 0.6, 0.8, 12, 'm'),
  voice('lila', 'Lila', 'Patient teacher', 'Educational', 'kn', 1.1, 0.8, 265, 'f'),
  voice('ravi', 'Ravi', 'Easy and natural', 'Conversational', 'te', 0.9, 1, 190, 'm'),
  voice('anu', 'Anu', 'Gentle storyteller', 'Narration', 'ml', 1.2, 0.9, 48, 'f'),
  voice('sahil', 'Sahil', 'Lively promoter', 'Advertisement', 'mr', 1, 1.3, 30, 'm'),
  voice('pixie', 'Pixie', 'Playful cartoon', 'Characters', 'en', 1.7, 1.1, 310, 'f'),
  voice('isha', 'Isha', 'Polite front desk', 'Conversational', 'or', 1.1, 1, 95, 'f')
];

/* Ready-picked sets for the four kinds of agent. */
export const USE_CASES = [
  { id: 'Receptionist', note: 'Polite and unhurried', ids: ['noor', 'isha', 'meera', 'ravi'], hue: 158 },
  { id: 'Appointment booking', note: 'Clear about days and times', ids: ['lila', 'noor', 'kiran'], hue: 265 },
  { id: 'Customer support', note: 'Calm when a caller is upset', ids: ['kiran', 'ravi', 'anu'], hue: 18 },
  { id: 'Order enquiries', note: 'Brisk and to the point', ids: ['arjun', 'tara', 'sahil'], hue: 210 }
];

/* What each library voice is like, for the card that shows when you point at it. */
export const ABOUT = {
  kiran: "A low, unhurried delivery that gives every sentence room. It suits narration and calls where someone needs to follow each word, such as directions or a claim being explained.",
  meera: "A higher, lively tone at a natural pace. Good for lessons and welcome messages, where it helps to sound pleased to be asked.",
  arjun: "A slightly lower voice that moves briskly. Made for announcements and offers that should sound sure of themselves without dragging.",
  noor: "A gentle, slower style for everyday conversation. Works well at a front desk, where callers may need a moment to think.",
  tara: "High and quick, with plenty of energy. Made for short social clips and reminders that have to be over fast.",
  dev: "Very low and very slow. A character voice for trailers, villains and dramatic openings more than for phone calls.",
  lila: "A patient pace with a light lift. Good for explaining steps one at a time and for spelling out dates and numbers.",
  ravi: "Close to a plain speaking voice, a touch lower. A safe choice when you want the call to sound ordinary and relaxed.",
  anu: "A soft, higher style that takes its time. Suits stories, gentle updates and calls where someone is upset.",
  sahil: "The fastest style here. Meant for promotions and short notices; too quick for detailed instructions.",
  pixie: "A very high, bouncy style. Made for cartoon characters and games rather than business calls.",
  isha: "A polite, slightly higher voice at a normal pace. Made for greeting callers and passing them to the right person."
};
