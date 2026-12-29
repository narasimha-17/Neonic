/*
 * The tip cards: a short set for each section, shown the first time it is opened and again from the
 * lightbulb. Say only what the preview really does.
 *
 * Each card's picture is an example conversation (`talk`) on the section's two colours (`art`). In
 * `talk`, `you` speaks on the right; `code`, `steps`, `choices` and `voice` draw those things; any
 * other name is the one replying. Points are [icon, sentence].
 */
export const tips = {
  chat: {
    art: ['#c9d9ff', '#ffdcc8'],
    cards: [
      {
        eyebrow: 'Welcome', title: 'Neonic',
        text: 'One place to chat, build, create and learn, with your own voice agent and workflows.',
        points: [
          ['layers', 'Pick a section at the top of the sidebar. Its features are listed underneath'],
          ['chat', 'Open Demo chat under Recent chats to see how answers look'],
          ['bulb', 'The lightbulb at the top brings these cards back']
        ],
        talk: [
          ['you', 'Plan a quick dinner for two'],
          ['Neonic', 'Lemon garlic pasta with greens. About 20 minutes.'],
          ['you', 'Make it vegetarian'],
          ['Neonic', 'Already is. Add chickpeas if you want it more filling.']
        ]
      },
      {
        eyebrow: 'Chat', title: 'The message box',
        text: 'Prompts, models and files, all from one place.',
        points: [
          ['bolt', 'Type / for ready-made prompts, or @ to choose Quark or Pico'],
          ['clip', 'Attach up to five files or drop them on the page. Nothing is uploaded'],
          ['mic', 'Record a voice memo to go with your message'],
          ['wand', 'Improve adds detail to your prompt, and Undo takes it back']
        ],
        talk: [
          ['you', 'Why does the sky turn orange at sunset?'],
          ['Neonic', 'The light crosses more air, so more of the blue is scattered away.'],
          ['you', 'Shorter, please'],
          ['Neonic', 'Long path, less blue, more orange.']
        ]
      },
      {
        eyebrow: 'Chat', title: 'Think together',
        text: 'Group chat and Brainstorm are for ideas that need more than one pass.',
        points: [
          ['users', 'In a group, Neonic replies when you write @Neonic. Inviting people isn’t available yet'],
          ['sparkle', 'In Brainstorm, put ideas down first, then star the ones worth keeping'],
          ['arrow', 'Send a brainstorm topic straight to the chat']
        ],
        talk: [
          ['you', '@Neonic what should we name the club?'],
          ['Neonic', 'Three to start: Night Owls, The Margin, Open Tab.'],
          ['you', 'Star The Margin'],
          ['steps', [['Night Owls', 'next'], ['The Margin', 'done'], ['Open Tab', 'next']]]
        ]
      },
      {
        eyebrow: 'Chat', title: 'Workspaces',
        text: 'Keep study, work and home apart.',
        points: [
          ['grid', 'Each workspace has its own chats, projects, groups, ideas, agents and workflows'],
          ['share', 'Shared context applies to all of them'],
          ['folder', 'Deleting a workspace moves its contents to My workspace']
        ],
        talk: [
          ['you', 'Where did my study chats go?'],
          ['Neonic', 'They are in the workspace you made them in.'],
          ['choices', [['My workspace', false], ['Study', true], ['Office', false]]],
          ['you', 'Found them']
        ]
      }
    ]
  },

  voice: {
    art: ['#e4d3ff', '#ffd9ea'],
    cards: [
      {
        eyebrow: 'Meet', title: 'Genie',
        text: 'A voice agent for your business. It greets callers and replies with the answers you give it.',
        points: [
          ['users', 'Make as many agents as you need, one for each job'],
          ['mic', 'Hear it in a test call before anyone else does'],
          ['headset', 'Phone lines aren’t connected in this preview']
        ],
        talk: [
          ['voice', 'Test call'],
          ['Genie', 'Thank you for calling. How can I help you?'],
          ['you', 'What time do you open?'],
          ['Genie', 'We are open Monday to Saturday, 9 am to 6 pm.']
        ]
      },
      {
        eyebrow: 'Genie', title: 'Start from a template',
        text: 'Four starting points, each with a greeting and example answers.',
        points: [
          ['headset', 'Receptionist: hours, address and asking for a person'],
          ['clock', 'Appointment booking: book, change or cancel'],
          ['chat', 'Customer support: refunds, warranty and prices'],
          ['layers', 'Order enquiries: status, delivery and cancelling']
        ],
        talk: [
          ['you', 'I run a small clinic'],
          ['Genie', 'Start with one of these:'],
          ['choices', [['Receptionist', true], ['Booking', false], ['Support', false], ['Orders', false]]],
          ['Genie', 'Then change the answers to yours.']
        ]
      },
      {
        eyebrow: 'Genie', title: 'Teach it your answers',
        text: 'Write one answer per line: the words to listen for, a colon, then what to say.',
        points: [
          ['pen', 'Set the greeting, and what to say when it doesn’t know'],
          ['wave', 'Choose an on-device voice and how fast it speaks'],
          ['bulb', 'No AI model is used: it matches the words the caller says']
        ],
        talk: [
          ['code', 'parking, park: Parking is free behind the building.'],
          ['you', 'Can I park there?'],
          ['Genie', 'Parking is free behind the building.'],
          ['you', 'Great, thanks']
        ]
      },
      {
        eyebrow: 'Genie', title: 'Test the call',
        text: 'Type what a caller would say, or speak it.',
        points: [
          ['mic', 'Speak uses your browser’s speech recognition, which may send audio to the browser’s maker'],
          ['branch', 'Ending a call starts any Autonomy workflow that waits for one']
        ],
        talk: [
          ['voice', 'Listening'],
          ['you', 'I would like to book for Friday'],
          ['Genie', 'Please tell me your name and the time you prefer.'],
          ['steps', [['Call ended', 'done'], ['Workflow starts', 'next']]]
        ]
      }
    ]
  },

  autonomy: {
    art: ['#d9c8ff', '#fff0b8'],
    cards: [
      {
        eyebrow: 'Meet', title: 'Autonomy',
        text: 'Workflows that go through a job’s steps for you, asking first as often as you choose.',
        points: [
          ['branch', 'Start from a template or change one to fit'],
          ['clock', 'Press Run, or let it start when a Genie test call ends'],
          ['check', 'Every run shows each step as it happens']
        ],
        talk: [
          ['you', 'After a booking call, follow it up'],
          ['Autonomy', 'Here is what I will do:'],
          ['steps', [['Save the call notes', 'done'], ['Add it to the calendar', 'ask'], ['Send a confirmation', 'next']]],
          ['you', 'Approve']
        ]
      },
      {
        eyebrow: 'Autonomy', title: 'Five agents',
        text: 'Each is a template for a single job, followed by steps you can change. They work by fixed rules.',
        points: [
          ['search', 'Research finds answers in your material. Sales rates an incoming lead'],
          ['headset', 'Support drafts a reply from your answers'],
          ['chart', 'Analyst sums up your numbers. Document pulls out the details']
        ],
        talk: [
          ['you', 'Qualify this: we need a website next month'],
          ['Sales Agent', 'Warm lead. It gives a need and a timeline.'],
          ['you', 'What should I ask?'],
          ['Sales Agent', 'Their budget, and who decides.']
        ]
      },
      {
        eyebrow: 'Autonomy', title: 'Build the steps',
        text: 'A workflow is a short list, worked through from the top.',
        points: [
          ['layers', 'Templates: Booking follow-up, Hand over to the team, Order update'],
          ['plus', 'Add up to eight steps, move them up or down, or remove them'],
          ['users', 'Notes and Group chat posts really happen. Calendar, email, text and customer list steps are simulated']
        ],
        talk: [
          ['you', 'Add a text message at the end'],
          ['steps', [['Update the customer list', 'next'], ['Send a text message', 'next']]],
          ['Autonomy', 'Added. It is simulated until texting is connected.']
        ]
      },
      {
        eyebrow: 'Autonomy', title: 'You set the limits',
        text: 'Choose how much a workflow may do on its own.',
        points: [
          ['user', 'Ask me before every step'],
          ['share', 'Ask before it sends or changes anything (the usual choice)'],
          ['bolt', 'Run every step on its own'],
          ['stop', 'When it asks you can approve or skip, and you can stop a run']
        ],
        talk: [
          ['Autonomy', 'Send the confirmation email?'],
          ['choices', [['Approve', true], ['Skip', false], ['Stop run', false]]],
          ['you', 'Approve'],
          ['Autonomy', 'Done. In this preview nothing is really sent.']
        ]
      },
      {
        eyebrow: 'Autonomy', title: 'See what happened',
        text: 'Each workflow keeps its last five runs.',
        points: [
          ['clock', 'When it ran, and whether a call or you started it'],
          ['chat', 'What the caller asked'],
          ['users', 'Team messages arrive in a group called Autonomy updates']
        ],
        talk: [
          ['you', 'What did the last call need?'],
          ['Autonomy', 'The caller asked to book for Friday.'],
          ['steps', [['Notes saved', 'done'], ['Team told', 'done']]]
        ]
      }
    ]
  },

  build: {
    art: ['#c4e8f0', '#d5ddff'],
    cards: [
      {
        eyebrow: 'Tips for', title: 'Build',
        text: 'Help with code, from reading it to fixing it.',
        points: [
          ['bug', 'Paste the error along with the code that raised it'],
          ['braces', 'Say which language you want, and what goes in and comes out'],
          ['bulb', 'This preview answers its example prompts. Other questions get a short note saying so']
        ],
        talk: [
          ['you', 'Why does this crash on an empty list?'],
          ['code', 'average = sum(prices) / len(prices)'],
          ['Neonic', 'An empty list has length 0, so this divides by zero. Check for it first.'],
          ['code', 'average = sum(prices) / len(prices) if prices else 0']
        ]
      },
      {
        eyebrow: 'Build', title: 'Understand code',
        text: 'Two shortcuts for code you already have.',
        points: [
          ['code', 'Explain code: paste it and ask what it does'],
          ['check', 'Review my code: ask for problems before you ship']
        ],
        talk: [
          ['you', 'Explain what this code does'],
          ['code', 'unique = list(dict.fromkeys(names))'],
          ['Neonic', 'It removes repeated names and keeps the first of each, in order.'],
          ['you', 'Nice']
        ]
      },
      {
        eyebrow: 'Build', title: 'Fix and write',
        text: 'Two shortcuts for code you still need.',
        points: [
          ['bug', 'Fix a bug: describe what happens and what should happen'],
          ['braces', 'Write a function: say what it takes and returns']
        ],
        talk: [
          ['you', 'Write a function that adds up a basket'],
          ['code', 'def total(basket):\n    return sum(item.price for item in basket)'],
          ['Neonic', 'An empty basket gives 0.']
        ]
      }
    ]
  },

  create: {
    art: ['#ffd0e2', '#ffedc2'],
    cards: [
      {
        eyebrow: 'Tips for', title: 'Design studio',
        text: 'Drafts, ideas and pictures.',
        points: [
          ['pen', 'Say who it is for and how long it should be'],
          ['clip', 'Attach a picture or a file to work from. Nothing is uploaded']
        ],
        talk: [
          ['you', 'Invite the team to lunch on Friday'],
          ['Neonic', 'Hi all, lunch is on Friday at 1 pm. Tell me by Thursday if you can join.'],
          ['you', 'Make it warmer'],
          ['Neonic', 'Hi everyone! Let’s take a proper break together on Friday at 1 pm.']
        ]
      },
      {
        eyebrow: 'Create', title: 'Drafts and ideas',
        text: 'Get something on the page, then shape it.',
        points: [
          ['pen', 'Write a draft: emails, posts and notes'],
          ['bulb', 'Brainstorm ideas: ask for ten, then keep two'],
          ['wand', 'Ask for a different tone or length']
        ],
        talk: [
          ['you', 'Ten names for a study club'],
          ['Neonic', 'The Margin, Night Owls, Open Tab, and seven more.'],
          ['you', 'More like The Margin'],
          ['Neonic', 'The Footnote, The Highlight, Dog Ear.']
        ]
      },
      {
        eyebrow: 'Create', title: 'Pictures',
        text: 'Bring your own, or describe one.',
        points: [
          ['image', 'Upload images: add them to your message or drop them on the page'],
          ['sparkle', 'Generate images starts the prompt for you. Image generation isn’t connected yet']
        ],
        talk: [
          ['you', 'Generate an image of a lighthouse at dusk'],
          ['Neonic', 'Image generation isn’t connected in this preview.'],
          ['you', 'Then help me describe it'],
          ['Neonic', 'A white tower, warm lamp, violet sky, calm water.']
        ]
      }
    ]
  },

  learn: {
    art: ['#ffdfb0', '#cfe2ff'],
    cards: [
      {
        eyebrow: 'Tips for', title: 'Learn',
        text: 'Explanations, questions and quizzes.',
        points: [
          ['bulb', 'Say what you already know, so the explanation starts in the right place'],
          ['tasks', 'Ask to be quizzed to check that it stuck']
        ],
        talk: [
          ['you', 'Quiz me on photosynthesis'],
          ['Neonic', 'Which gas do plants take in?'],
          ['choices', [['Oxygen', false], ['Carbon dioxide', true], ['Nitrogen', false]]],
          ['Neonic', 'Correct. They give out oxygen.']
        ]
      },
      {
        eyebrow: 'Learn', title: 'Explain and ask',
        text: 'Start broad, then keep asking.',
        points: [
          ['cap', 'Explain a topic: ask for your level, with an example'],
          ['chat', 'Ask a question: follow up until it makes sense']
        ],
        talk: [
          ['you', 'Explain compound interest simply'],
          ['Neonic', 'You earn interest on your interest, not only on what you put in.'],
          ['you', 'Show me with numbers'],
          ['Neonic', '100 at 10% becomes 110, then 121.']
        ]
      },
      {
        eyebrow: 'Learn', title: 'Quiz and plan',
        text: 'Turn what you read into something that stays.',
        points: [
          ['tasks', 'Quiz me: one question at a time works best'],
          ['book', 'Make a study plan: give the date and the topics']
        ],
        talk: [
          ['you', 'Exam in two weeks: cells and genetics'],
          ['Neonic', 'A simple plan:'],
          ['steps', [['Week 1: cells', 'next'], ['Week 2: genetics', 'next'], ['Last two days: quizzes', 'next']]]
        ]
      }
    ]
  },

  work: {
    art: ['#c5ecd8', '#f5ebcb'],
    cards: [
      {
        eyebrow: 'Tips for', title: 'Work',
        text: 'Keep track of what you have done and set up how you like to work.',
        points: [
          ['folder', 'Make a project to keep related chats together'],
          ['bolt', 'Quick starts summarise a document, weigh a decision or plan your week']
        ],
        talk: [
          ['you', 'Help me plan my week'],
          ['Neonic', 'Start with what has a deadline:'],
          ['steps', [['Monday: finish the report', 'done'], ['Wednesday: team review', 'next'], ['Friday: plan ahead', 'next']]],
          ['you', 'Move the review to Thursday']
        ]
      },
      {
        eyebrow: 'Work', title: 'Look back',
        text: 'Three views of your own chats and projects.',
        points: [
          ['pulse', 'Activity: what you did, newest first'],
          ['chart', 'Insights: counts, and chats by project'],
          ['clock', 'Sessions: pick up a conversation where you left it']
        ],
        talk: [
          ['you', 'Where was that garden chat?'],
          ['Neonic', 'It is in Sessions, under the Garden project.'],
          ['choices', [['Activity', false], ['Insights', false], ['Sessions', true]]]
        ]
      },
      {
        eyebrow: 'Work', title: 'Set it your way',
        text: 'Tell it about you, and compare the two models.',
        points: [
          ['share', 'Shared context: your role and goals, saved as you type. Replies don’t use it yet'],
          ['columns', 'Compare responses: one prompt, Quark and Pico side by side. Both show the same scripted reply for now'],
          ['plug', 'Integrations shows 78 services with their logos, a search and categories. Connecting only marks one as connected here: nothing is sent yet']
        ],
        talk: [
          ['you', 'I’m a second-year student'],
          ['Neonic', 'Saved in Shared context.'],
          ['you', 'Compare: explain recursion'],
          ['choices', [['Quark', true], ['Pico', true]]]
        ]
      }
    ]
  }
};
