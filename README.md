# Neonic landing page

React + Vite. Requires Node 20.19+ or 22.12+.

```
npm install
npm run dev       # local development, http://localhost:5173
npm run build     # production files in dist/
npm run preview   # serve the built files locally
```

## Where things live

| Path | What it is |
| --- | --- |
| `src/data/content.js` | All site copy, demo conversations, social links, contact email |
| `src/components/` | Page sections and the chat demo |
| `app.html`, `src/components/Workspace.jsx` | The workspace that opens after the demo sign-in |
| `src/data/workspace.js` | Demo user, sidebar sections and features, projects, model names (Quark, Pico), prompt library |
| `src/workspace.css` | Workspace styling |
| `src/components/WorkPanels.jsx` | Activity, Insights, Sessions, Shared context, Compare responses |
| `src/components/GroupChat.jsx`, `src/groupchat.css` | Group chat, laid out like a team messaging app: a Chat list on the left (newest first, search, a + button to start a group) and the open group on the right with Chat, Pinned and Members tabs in one slim bar beside the group name. Colours follow the app theme (white by default, black in dark mode, the logo accent for highlights). Messages are rounded bubbles with a tail on the sender's side and show the sender's face, name and time, with your own tinted and right-aligned and Neonic's outlined in the logo spectrum; like, pin, delete, an @mention picker and emoji. The workspace's tips, apps and theme buttons step aside on this screen, and on phones the list and the chat take turns. Saved in this browser only; nobody can be invited. Neonic answers only when mentioned, through the same `/api/chat` call as the workspace chat (scripted fallback), and sees only that message |
| `src/components/TeamPanels.jsx` | Brainstorm |
| `src/components/WorkspaceHub.jsx`, `src/workspacehub.css` | The Workspaces page, laid out as a dashboard: a greeting, three counters (Coding, Idea evaluation, Knowledge base), a 7/14/30-day activity chart, the workspace switcher, an Ask Neonic box that puts your question in the chat box, and one table of every project in the workspace with filter tabs, search, open and delete. Projects have three kinds: **Coding** (the Buson Dev projects, shared by every workspace), **Idea evaluation** and **Knowledge base** (project folders for chats, tagged with their kind; the Brainstorm board and Shared context also appear as rows once they hold something). Progress is only shown where it can be counted (files edited in a coding project, starred ideas). Everything is counted from this browser's saved data |
| `src/data/languages.js`, `src/data/regional.js`, `src/data/telugu.js` | Genie’s example lines in Hindi, Tamil, Kannada, Malayalam, Marathi, Odia and Telugu, each with regional styles. Needs review by native speakers |
| `src/components/VoiceAgents.jsx`, `src/lib/agent.js` | Genie, the voice agent: templates, editor and a test call spoken by the browser. No phone line or AI model yet |
| `src/components/Workflows.jsx` | Autonomy: the editor for workflows and agents. Agent jobs, saved results and Group chat posts are real; other steps are simulated |
| `src/components/VoiceLibrary.jsx`, `src/data/voices.js`, `src/voices.css` | Genie’s Voices tab: Explore and My Voices, search, filters, featured voices, use-case sets and Create Voice. **No voice models**: each voice is a pitch and speed over the browser’s speech voices, saved in this browser |
| `src/components/VoiceCreate.jsx`, `src/lib/voiceMatch.js` | Create Voice: match a recording (measures its pitch on this device; **not cloning**), Voice Design (fixed word rules, no AI) and a professional clone card marked not available |
| `src/components/ImageStudio.jsx`, `HomeShowcase.jsx`, `src/data/quickstarts.js`, `src/studio.css` | Design studio (gallery and prompt bar; pictures come from `/api/chat`, up to 40 kept in this browser; video and lip sync not available) and the banner and quickstarts under the workspace home |
| `src/components/WorkShowcase.jsx`, `src/workshowcase.css` | The home page’s four expanding panels (research, data analysis, presentations, workflow automations). Illustrations with made-up content; each panel says what is and isn’t live |
| `src/data/agentTools.js`, `src/lib/agentTools.js` | Autonomy’s tools (three work on text in the browser, five use the model through `/api/chat`) and its four frameworks: step by step, plan then run, draft and review, stop on a problem |
| `src/data/homeCards.js` | The four cards under the message box for Build, Create, Learn and Work; Chat keeps upload and voice memo cards |
| `src/components/SignInPopup.jsx`, `AuthPattern.jsx`, `src/authpattern.css` | Sign in and Get started open a popup on the same page: the form beside six moving, grainy colour landscapes drawn in code. No passwords are asked for: accounts aren’t connected |
| `products.html`, `src/components/ProductsPage.jsx`, `src/products.css` | The Products page in the navigation: Buson Dev, DataDot and Video Studio (marked coming soon; it only plans videos in chat) |
| `src/components/DevLook.jsx`, `src/devlight.css` | Buson Dev’s light and dark switch in its top bar (dark by default, saved apart from the site theme) |
| `src/components/DevPanels.jsx`, `src/lib/devTools.js`, `src/lib/github.js`, `src/data/devExtensions.js`, `src/devpanels.css` | Buson Dev’s side panels: source control (commits, diffs and restore in the browser; push to GitHub with a token held in memory only), extensions (Open VSX listings to install or download, outside libraries that install into the page, Prettier, and built-in tools), connections and settings |
| `src/components/DevMenu.jsx`, `src/devmenu.css` | Buson Dev’s gear menu: command palette, profiles, keyboard shortcuts, your snippets, tasks, themes, layout density, backup and restore, update check. There is no cloud sync |
| `src/components/VideoStudio.jsx`, `StudioTiles.jsx` | Design studio is its own section, with an image side (`ImageStudio.jsx`) and a video side |
| `src/components/GenieTools.jsx`, `src/lib/audio.js`, `src/genietools.css` | Genie’s tools: text to speech, voice creation, sound effects, voice isolator (filters), voice changer (effects), music (pattern player), speech to text, dubbing (scripts) and audiobooks. All in the browser; no audio models |
| `src/components/SidebarGallery.jsx`, `Picture.jsx`, `src/gallery.css` | The sidebar gallery: pictures from Design studio and chats, with a viewer and download |
| `src/components/SoundEffects.jsx`, `src/data/sounds.js`, `src/sounds.css` | Sound Effects: picture categories, a searchable library of sounds made in the browser, and a description box that reshapes the closest one |
| `src/components/AdsEngine.jsx`, `src/lib/adArt.js`, `src/data/ads.js`, `src/ads.css` | Ads Engine: one ad localised into nine languages, drawn on canvas in seven styles and four sizes, downloaded for upload, and compared by the numbers you enter. The example ads use credited photos of India (`src/data/ads.js`) |
| `src/components/AutonomyHome.jsx`, `src/autonomy.css` | Autonomy’s front page: your agents, agent cards, workflows drawn as steps, single tools |
| `api/auth.js`, `src/lib/auth.js` | Sign-in with Google, Microsoft, GitHub, Facebook and Apple. Set the keys listed in `.env.example` and register `{your address}/api/auth` as the redirect address with each provider |
| `src/components/TipCard.jsx` | Tip cards shown on the first visit to each section; their text is in `src/data/tips.js` |
| `src/data/demoChat.js` | The ready-made conversation added once to Recent chats |
| `src/components/Tour.jsx` | The guided tour after the welcome card, and again from Help |
| `src/lib/agents.js`, `src/data/agents.js` | The five Autonomy agent templates. They follow fixed rules; no AI model or web access |
| `src/components/Settings.jsx`, `src/hooks/useSettings.js` | The Settings window: profile, appearance, privacy and so on, saved in the browser |
| `src/components/Plans.jsx`, `src/data/plans.js`, `src/plans.css` | The plan cards on the home page and in Settings. Proposed prices; no payments |
| `src/hooks/useSaved.js` | What the workspace saves in the browser. Replace with server calls when accounts exist |
| `api/chat.js`, `src/lib/chat.js` | The workspace chat’s real replies: a Vercel function holds the key and calls the API; the page shows what comes back |
| `src/lib/reply.js` | Scripted replies, used where `/api/chat` doesn’t exist (such as local development) |
| `src/lib/title.js` | Names a chat from its first real message (“Plan a 5 day trip to Lisbon”), on this device, with no request to the model. A temporary chat (the dashed chat icon at the top right) is never saved to Recent chats |
| `src/components/Integrations.jsx`, `src/data/integrations.js`, `src/assets/logos/` | The Integrations page: 78 services with their logos, search, categories and a connect form for what each would ask for. **Preview only**: connecting marks a service as connected in this browser; typed credentials are never read, kept or sent |
| `bi.html`, `src/components/BI.jsx`, `BICharts.jsx`, `src/data/bi.js`, `src/bi.css` | DataDot, the dashboard page (opened from the apps menu). **Sample data only**: a seeded generator makes the orders, and every total, share and table is worked out from it so they agree. Daily/weekly/monthly/annual toggle, hover and arrow-key tooltip, a details table and CSV download. Connecting real data isn't available |
| `src/components/BIPipeline.jsx`, `BIStages.jsx`, `BIAsk.jsx`, `BIStudio.jsx`, `BIChart.jsx`, `BIParts.jsx`, `src/data/biTable.js`, `src/bi-tools.css` | The DataDot tools, all on **made-up data** (a 630-row orders file with deliberate mess in it). **Pipeline**: the six stages of preparing data (profiling, cleansing, reduction, transformation, enrichment, validation) as a row of cards. *View* on a stage shows what happened in it (rows taken out, before and after values, columns added), the rows after it, and the checks for validation. The steps (remove duplicates, tidy text, fill blanks, filter, add a column, split a date, group, sort, rename, drop) are edited, reordered and switched on or off inside their stage, then *Run*; Chart studio and Ask data read the last run. **Chat with data** (a pop-up in the bottom-right corner, opened from the top bar; `#ask` opens it): plain-language questions matched to columns by fixed rules (**no AI model**), shown with how the question was read. **Chart studio / Build visual**: a visuals pane (Visualizations gallery, X-axis / Y-axis / Legend / Filters boxes, a Format tab and a searchable Data pane whose fields you click or drag in) for column, bar, line, area, donut, pie, funnel, treemap, waterfall, card and table visuals (panes can be closed to a slim rail and reopened; the Format tab has colour sets and a main colour), with table view, CSV and PNG export and pinning to the dashboard. The coloured **Chat with data** and **Build visual** buttons in the top bar open Ask data, or the same builder as a sheet that rises from the bottom. Every chart can open on a big screen (and ask the browser for real full screen). Chart colours are the validated categorical palette |
| `dev.html`, `src/components/BusonDev.jsx`, `src/lib/highlight.js`, `src/data/devProject.js`, `src/dev.css` | Buson Dev, an editor with an agent panel, file explorer, search and a live phone preview. The four files of each project are real: edit them and the preview (a sandboxed iframe, scripts only) follows, and edits are kept in this browser. The crumb at the top returns to the start page and renames the project. **No AI is connected**: the two quick actions are fixed edits, and the conversation shown is a written example. Publishing and a public preview address aren't available |
| `src/components/DevHome.jsx`, `src/devhome.css`, `src/data/devTemplates.js`, `src/lib/devProjects.js` | The Buson Dev start page, shown when you open `dev.html`. Two tabs: **New project** (name it, pick Blank, Landing page, To-do or Endpoint Explorer, each with a live thumbnail) and **My projects** (search, open, rename, duplicate, delete with a confirm). The open project is kept in the address (`#project=<id>`), so reload and the browser Back button work. Projects are stored only in this browser, up to 30. A single project edited in an older version is carried over as "Endpoint Explorer" |
| `src/components/AppsMenu.jsx`, `src/data/apps.js`, `src/assets/apps/` | The honeycomb apps menu in the headers. An app with an `href` opens; one without shows "Soon" |
| `src/components/AgentMascot.jsx` | The photos on the Genie agent templates (styles in `src/mascot.css`, credits in `src/assets/photos/SOURCES.md`) |
| `api.html`, `src/components/ApiPage.jsx`, `ApiRequest.jsx`, `src/api.css`, `api/api-request.js` | The API & Pricing page: the API access request first (a call-to-action with an email field), then the plan cards in two columns (moved off the home page). The form needs an email; `api/api-request.js` checks it and passes it to the URL in `API_REQUEST_WEBHOOK`. Without that variable the page says nothing was sent |
| `usecases.html`, `src/components/UseCasesPage.jsx`, `src/usecases.css`, `PageHeader.jsx`, `src/pages.css` | The Use Cases page (moved off the home page): a headline among drifting blurred chat bubbles, a scan card where jobs pass from blurred to ticked, the six use cases from `useCases` in `content.js` as cards, and a closing call to action. `PageHeader` is the header shared by this page and API & Pricing |
| `about.html`, `src/components/AboutPage.jsx`, `src/about.css` | The About page: what Neonic can do, with a dock of its parts |
| `src/lib/lines.js`, `src/components/BackLines.jsx` | The faint pattern behind the hero (halftone triangles) and behind the API card (contour lines). `BackLines` takes `pattern="triangles"` or `"contours"` |
| `src/lib/streams.js`, `src/components/Streams.jsx` | The old hero ribbon artwork. No longer used |
| `src/lib/aurora.js` | Animated waves behind the login card |
| `src/styles.css` | Styling. Light and dark theme colours are at the top |
| `brand/` | Original logo file (not shipped) |

## Before launch

- Set `AGNOCODE_API_KEY` in the Vercel project’s environment variables, then redeploy. `/api/chat` calls `https://api.agentosys.in/v1/chat/completions` (OpenAI chat format) with the key as a Bearer token and shows the first choice’s message. The **Think** menu in the workspace sets the thinking level (off, low, medium, high): the reply limit is 16,000, 20,000, 26,000 or 32,000 tokens, with `reasoning_effort` sent when thinking is on. If the API rejects that, the same request is retried with a 12,000 limit and no `reasoning_effort`. Set `Neonic_API_URL` if the API moves and `NEONIC_MODEL` if the API expects a model name other than `neonic`. Never put the key in `src/`. `npm run dev` runs `api/chat.js` through the Vite middleware using `.env.local`.
- Voices: each browser uses its own. For languages a browser has no voice for, set `AZURE_SPEECH_KEY` and `AZURE_SPEECH_REGION` and `/api/tts` makes the audio with Azure AI Speech (male and female voices for English, Hindi, Telugu, Tamil, Kannada, Malayalam, Marathi and Odia). Without them the words are read, approximately, by another language’s voice.
- What Neonic is told for each mode (chat, image, video, code, dev, education, agent, writing, research, data) is in one Markdown file per mode under `api/_prompts/`, loaded by `api/_prompts.js`. The workspace picks the mode from what is asked and the open section (`modeFor` in `src/lib/chat.js`).
- Set `API_REQUEST_WEBHOOK` in Vercel (a Slack or Discord incoming webhook, Zapier, Make or your own endpoint) so API access requests from the API & Pricing page reach you. `/api/api-request` has no rate limit either, only a hidden field that catches simple bots.
- `/api/chat` has no sign-in or rate limit: anyone who finds it can spend your API usage. Add a limit before sharing the site widely.
- Only the workspace chat asks the model, one message at a time: earlier turns and attached files aren’t sent. The home page demo, group chat and compare are still scripted, and Think and Search do nothing yet.
- Add the contact email and social profile URLs in `links` in `src/data/content.js`.
- `login.html` is a preview of sign up / sign in. No account system is connected; connect one in `src/components/LoginPage.jsx`. The demo account (`demo@example.com`) opens the workspace.
- Projects and chats are saved only in the browser (`localStorage`, key `neonic-workspace`). Move them to a server when accounts exist.
- `app.html` is not protected: anyone with the address can open it. Require a real session before putting private data there.
- Quark and Pico are names in a menu only. No model is connected to either, and their descriptions are placeholders.
- Privacy Policy and Terms are drafts and need review (`src/components/LegalPage.jsx`).
- The prices are proposed. Decide run and AI usage allowances, add payments, and enforce the plan limits (nothing enforces them now).

## Logo credits

The service logos in `src/assets/logos/` are trademarks of their owners and are shown only to identify each service; Neonic is not affiliated with or endorsed by them. Most are the official marks from [Simple Icons](https://simpleicons.org) (CC0), drawn in each brand's own colour. Slack, Microsoft Teams, Salesforce, OneDrive, Amazon S3, LinkedIn and OpenAI come from Wikimedia Commons. To add a service, add a row in `src/data/integrations.js` and a logo named after its `id`.
