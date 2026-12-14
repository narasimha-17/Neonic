/*
 * A finished conversation to look through, added once to Recent chats. The answers are written by
 * hand, like every reply in this preview. `demo` keeps it out of Activity, Insights and Sessions
 * until you carry it on yourself.
 */
import { demos, showcase } from './content.js';
import { replyFor } from '../lib/reply.js';

/* Raise this when the conversation changes, so browsers holding the old one get the new one. */
export const DEMO_VERSION = 3;

/* The home page examples already have their answers. */
const example = (id) => {
  const { prompt } = [...demos, ...showcase].find((item) => item.id === id);
  return [prompt, replyFor(prompt)];
};

const p = (text) => ({ type: 'p', text });
const ul = (...items) => ({ type: 'ul', items });
const ol = (...items) => ({ type: 'ol', items });
const think = (...items) => ({ type: 'think', label: 'How I worked it out', items });
const code = (lang, ...lines) => ({ type: 'code', lang, code: lines.join('\n') });
const table = (head, ...rows) => ({ type: 'table', head, rows });
const image = (art, label) => ({ type: 'image', art, label, note: 'Sample drawn for this demo. No image model is connected.' });

const TURNS = () => [
  /* Everyday */
  example('everyday'),
  ['I’m out of eggs. What can I use instead?', [
    p('Chickpeas or cubed tofu work well. Fry them until golden **before** the rice goes in, so they stay crisp.'),
    ul('**Chickpeas:** drain and dry them, then add a pinch of cumin.', '**Tofu:** press out the water, then add a splash of soy sauce.')
  ]],

  /* Thinking */
  ['Three switches are outside a closed room with one bulb inside. You can go in only once. How do you find the switch for the bulb?', [
    think(
      'One look gives two answers, on or off, but there are three switches.',
      'So the bulb has to tell me something besides light.',
      'A bulb that has been on stays warm for a while after it is switched off.'
    ),
    ol('Turn on switch **1** and wait a few minutes.', 'Turn it off, turn on switch **2**, and go in at once.'),
    p('Light on means **2**. Off but warm means **1**. Off and cold means **3**. (This needs an old-style bulb; an LED may not warm up enough.)')
  ]],
  ['I take home 3,000 a month. Help me budget it.', [
    think('No debts or fixed costs were mentioned, so start from a common rule of thumb.', 'The 50/30/20 split: needs, wants, then saving.'),
    table(['For', 'Share', 'A month'], ['Needs: rent, food, bills, travel', '50%', '1,500'], ['Wants: eating out, hobbies', '30%', '900'], ['Saving and debt', '20%', '600']),
    p('Saving 600 a month is **7,200 a year**. If rent alone is near 1,500, tell me and we’ll rebalance from your real numbers.')
  ]],

  /* Code */
  example('code'),
  ['How do I check that the fix works?', [
    p('Call it twice and compare. With the fix, the second call should not remember the first.'),
    code('python', "first = add_tag('news')", "second = add_tag('sport')", '', "assert first == ['news']", "assert second == ['sport']", "print('Each call gets its own list')")
  ]],
  ['Write a function that finds the duplicates in a list.', [
    think('Comparing every item with every other item gets slow quickly.', 'A set remembers what has been seen, and checking it is fast.', 'Report each duplicate once, in the order it first repeats.'),
    code('python', 'def duplicates(items):', '    seen, repeated = set(), []', '    for item in items:', '        if item in seen and item not in repeated:', '            repeated.append(item)', '        seen.add(item)', '    return repeated', '', 'print(duplicates([3, 1, 3, 2, 1, 3]))  # [3, 1]'),
    p('It goes through the list **once**. The check against `repeated` is a list search, so if you expect thousands of different duplicates, keep a second set for them.')
  ]],
  example('build'),
  ['I have customers and orders tables. Show my top 5 customers by spending.', [
    p('Assuming `orders` has a `customer_id` and a `total` column:'),
    code('sql', 'SELECT c.name, SUM(o.total) AS spent', 'FROM customers AS c', 'JOIN orders AS o ON o.customer_id = c.id', 'GROUP BY c.id, c.name', 'ORDER BY spent DESC', 'LIMIT 5;'),
    p('Grouping by `c.id` as well as the name keeps two customers with the same name apart.')
  ]],

  /* Pictures */
  ['Generate an image of a lighthouse at sunset.', [
    p('Here is a lighthouse on a rocky point, with a low sun over the water.'),
    image('sunset', 'A striped lighthouse on rocks beside the sea, under an orange and pink sunset')
  ]],
  ['Make it night, with stars and the light on.', [
    p('Same scene after dark: a crescent moon, stars, and two beams from the lantern.'),
    image('night', 'The same lighthouse at night with its beam on, under stars and a crescent moon')
  ]],
  ['Design a logo idea for a coffee shop called Morning Cup.', [
    p('A rising sun behind a steaming cup says both **morning** and **coffee**.'),
    image('coffee', 'A logo: a coffee cup with steam in front of a sun, above the words Morning Cup'),
    ul('**Colours:** deep coffee brown with a warm orange.', '**Small sizes:** use the sun and cup alone, without the words.')
  ]],

  /* Numbers */
  ['My sales this week: Mon 12, Tue 18, Wed 15, Thu 22, Fri 31, Sat 40, Sun 9. What stands out?', [
    { type: 'bars', label: 'Sales by day', data: [['Mon', 12], ['Tue', 18], ['Wed', 15], ['Thu', 22], ['Fri', 31], ['Sat', 40], ['Sun', 9]] },
    ul('The week totals **147**, an average of **21** a day.', '**Friday and Saturday** bring 71 of them, nearly half.', '**Sunday** is the quietest, at 9.'),
    p('Worth checking: are you open for fewer hours on Sunday? If so, compare sales per hour before changing anything.')
  ]],

  /* Writing and documents */
  example('write'),
  ['Make it shorter and a bit warmer.', [
    { type: 'doc', title: 'Draft email', meta: 'Subject: Two more days?', lines: [
      'Hi [Name],',
      'It’s coming together well. Could I have two more days, until [new date], to give it a proper check?',
      'Thank you,\n[Your name]'
    ] }
  ]],
  ['Turn these notes into actions: Priya will send the price list Monday, we agreed to move the launch to the 20th, Sam checks the payment page before that.', [
    table(['Who', 'Action', 'By'], ['Priya', 'Send the price list', 'Monday'], ['Sam', 'Check the payment page', 'Before the 20th'], ['Everyone', 'Plan for the new launch date', '20th']),
    p('**Decision to record:** the launch moves to the 20th. The notes don’t say who tells customers, so you may want to name someone.')
  ]],
  ['Say “Thank you for your help, see you tomorrow” in Spanish, French and Hindi.', [
    table(['Language', 'Sentence'], ['Spanish', 'Gracias por tu ayuda, ¡hasta mañana!'], ['French', 'Merci pour ton aide, à demain !'], ['Hindi', 'आपकी मदद के लिए धन्यवाद, कल मिलते हैं।']),
    p('The Spanish and French are informal. For a client, use `su ayuda` and `votre aide`.')
  ]],

  /* Learning */
  example('ask'),
  ['So why is it blue during the day?', [
    p('At midday sunlight takes a shorter path, and the air scatters **blue light in every direction**. That scattered blue reaches you from the whole sky.'),
    p('Violet scatters even more, but there is less of it in sunlight and our eyes are less sensitive to it.')
  ]],
  example('learn'),
  ['I think it’s 220.50.', [
    p('**Correct.** After year 1 you have 210, and 5% of 210 is 10.50, which makes **220.50**.'),
    p('With simple interest you would only have 220. The extra 0.50 is interest earned on interest.')
  ]],

  /* Deciding */
  example('reasoning'),
  ['How would we test it without committing?', [
    p('Run it as a trial with an end date, and agree what success looks like **before** you start.'),
    ol(
      'Note today’s response times, deadlines met and how people feel.',
      'Try four days for eight weeks, with someone covering the fifth for urgent requests.',
      'Compare the same measures, then decide to keep it, change it or stop.'
    )
  ]],

  ['What else can I try here?', [
    p('This conversation was **written in advance** to show the kinds of help Neonic is designed for. No AI model is connected yet. These parts of the preview do work:'),
    ul('**Genie:** set up a voice agent and make a test call.', '**Autonomy:** run a workflow, or give one of the five agents some text to work on.', '**Projects and workspaces:** keep your chats organised.', '**Settings:** add your photo and name, or change how the workspace looks.')
  ]]
];

export function demoChat() {
  const at = Date.now();
  const messages = TURNS().flatMap(([text, blocks], i) => [
    { id: i * 2 + 1, role: 'user', text, modes: [] },
    { id: i * 2 + 2, role: 'ai', blocks, shown: blocks.length, typing: false, stream: false }
  ]);
  return { id: at, title: 'Demo chat', projectId: null, workspaceId: null, messages, updated: at, demo: true };
}
