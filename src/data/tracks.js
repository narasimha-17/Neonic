/* The library's loops. Each is only a set of settings: the sound is made in the browser when asked for. */
const track = (title, category, genre, mood, tempo, bars, drums = true, variation = 0) => ({ id: title.toLowerCase().replace(/[^a-z]+/g, '-'), title, category, genre, mood, tempo, bars, drums, variation });

export const TRACKS = [
  track('Long Road Home', 'Cinematic', 'Ambient', 'Dreamy', 68, 8, false),
  track('Before the Storm', 'Cinematic', 'Metal', 'Tense', 96, 12, true, 2),
  track('Late Night Talk', 'Podcasts', 'Jazz', 'Calm', 92, 12),
  track('Morning Briefing', 'Podcasts', 'Soul', 'Happy', 86, 12, true, 1),
  track('Doors Open Sale', 'Advertising', 'Latin', 'Happy', 112, 16),
  track('Bright New Thing', 'Advertising', 'Rock', 'Happy', 124, 16, true, 3),
  track('Scroll Stopper', 'Social', 'Hip Hop', 'Tense', 92, 8, true, 1),
  track('Weekend Reel', 'Social', 'Electronic', 'Happy', 128, 16),
  track('Quarterly Calm', 'Corporate', 'Acoustic', 'Calm', 96, 12, false, 1),
  track('Steady Growth', 'Corporate', 'Soul', 'Dreamy', 100, 12),
  track('One More Rep', 'Fitness', 'Electronic', 'Tense', 140, 16, true, 2),
  track('Hill Sprint', 'Fitness', 'Metal', 'Tense', 156, 16),
  track('Chai on the Porch', 'Lifestyle', 'Acoustic', 'Happy', 88, 12, false),
  track('Slow Sunday', 'Lifestyle', 'Jazz', 'Dreamy', 76, 12, true, 3)
];
export const seconds = ({ bars, tempo }) => (bars * 240) / tempo;
