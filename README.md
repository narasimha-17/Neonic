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
| `src/components/TeamPanels.jsx` | Group chat, Brainstorm, Workspaces |
| `src/data/languages.js`, `src/data/regional.js`, `src/data/telugu.js` | Genie’s example lines in Hindi, Tamil, Kannada, Malayalam, Marathi, Odia and Telugu, each with regional styles. Needs review by native speakers |
| `src/components/VoiceAgents.jsx`, `src/lib/agent.js` | Genie, the voice agent: templates, editor and a test call spoken by the browser. No phone line or AI model yet |
| `src/components/Workflows.jsx` | Autonomy: the editor for workflows and agents. Agent jobs, saved results and Group chat posts are real; other steps are simulated |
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
| `bi.html`, `src/components/BI.jsx`, `BICharts.jsx`, `src/data/bi.js`, `src/bi.css` | Neonic BI, the dashboard page (opened from the apps menu). **Sample data only**: a seeded generator makes the orders, and every total, share and table is worked out from it so they agree. Daily/weekly/monthly/annual toggle, hover and arrow-key tooltip, a details table and CSV download. Connecting real data isn't available |
| `src/components/BIPipeline.jsx`, `BIStages.jsx`, `BIAsk.jsx`, `BIStudio.jsx`, `BIChart.jsx`, `BIParts.jsx`, `src/data/biTable.js`, `src/bi-tools.css` | The Neonic BI tools, all on **made-up data** (a 630-row orders file with deliberate mess in it). **Pipeline**: the six stages of preparing data (profiling, cleansing, reduction, transformation, enrichment, validation) as a row of cards. *View* on a stage shows what happened in it (rows taken out, before and after values, columns added), the rows after it, and the checks for validation. The steps (remove duplicates, tidy text, fill blanks, filter, add a column, split a date, group, sort, rename, drop) are edited, reordered and switched on or off inside their stage, then *Run*; Chart studio and Ask data read the last run. **Chat with data** (a pop-up in the bottom-right corner, opened from the top bar; `#ask` opens it): plain-language questions matched to columns by fixed rules (**no AI model**), shown with how the question was read. **Chart studio / Build visual**: a visuals pane (Visualizations gallery, X-axis / Y-axis / Legend / Filters boxes, a Format tab and a searchable Data pane whose fields you click or drag in) for column, bar, line, area, donut, pie, funnel, treemap, waterfall, card and table visuals (panes can be closed to a slim rail and reopened; the Format tab has colour sets and a main colour), with table view, CSV and PNG export and pinning to the dashboard. The coloured **Chat with data** and **Build visual** buttons in the top bar open Ask data, or the same builder as a sheet that rises from the bottom. Every chart can open on a big screen (and ask the browser for real full screen). Chart colours are the validated categorical palette |
| `dev.html`, `src/components/BusonDev.jsx`, `src/lib/highlight.js`, `src/data/devProject.js`, `src/dev.css` | Buson Dev, an editor with an agent panel, file explorer, search and a live phone preview. The four sample files are real: edit them and the preview (a sandboxed iframe, scripts only) follows, and edits are kept in this browser. **No AI is connected**: the two quick actions are fixed edits, and the conversation shown is a written example. Publishing and a public preview address aren't available |
| `src/components/AppsMenu.jsx`, `src/data/apps.js`, `src/assets/apps/` | The honeycomb apps menu in the headers. An app with an `href` opens; one without shows "Soon" |
| `src/components/AgentMascot.jsx` | The agent mascots on the Genie templates, each holding a prop for its job |
| `api.html`, `src/components/ApiPage.jsx`, `ApiRequest.jsx`, `src/api.css`, `api/api-request.js` | The API & Pricing page: the API access request first (a call-to-action with an email field), then the plan cards in two columns (moved off the home page). The form needs an email; `api/api-request.js` checks it and passes it to the URL in `API_REQUEST_WEBHOOK`. Without that variable the page says nothing was sent |
| `usecases.html`, `src/components/UseCasesPage.jsx`, `src/usecases.css`, `PageHeader.jsx`, `src/pages.css` | The Use Cases page (moved off the home page): a headline among drifting blurred chat bubbles, a scan card where jobs pass from blurred to ticked, the six use cases from `useCases` in `content.js` as cards, and a closing call to action. `PageHeader` is the header shared by this page and API & Pricing |
| `about.html`, `src/components/AboutPage.jsx`, `src/about.css` | The About page: what Neonic can do, with a dock of its parts |
| `src/lib/lines.js`, `src/components/BackLines.jsx` | The faint pattern behind the hero (halftone triangles) and behind the API card (contour lines). `BackLines` takes `pattern="triangles"` or `"contours"` |
| `src/lib/streams.js`, `src/components/Streams.jsx` | The old hero ribbon artwork. No longer used |
| `src/lib/aurora.js` | Animated waves behind the login card |
| `src/styles.css` | Styling. Light and dark theme colours are at the top |
| `brand/` | Original logo file (not shipped) |

## Before launch

- Set `AGNOCODE_API_KEY` in the Vercel project’s environment variables (and `Neonic_API_URL` if the API moves), then redeploy. Never put the key in `src/`. `npm run dev` doesn’t run `api/`, so replies are scripted there.
- **GLM 5.3 Flash (hidden test model behind Quark).** The page only ever says “Quark”. When `GLM_API_KEY` is set in Vercel, `/api/chat` answers Quark messages with GLM 5.3 Flash through an OpenAI-style chat endpoint; without the key, Quark and Pico use the default API as before. `GLM_API_KEY` is an OpenRouter key: the defaults in `api/chat.js` are OpenRouter’s address and its `z-ai/glm-5.3-flash` model. Set `GLM_API_URL` / `GLM_MODEL` to use another provider. Only the message text is sent, not files or the Think/Search toggles. In Buson Dev, Quark answers in the chat but doesn’t edit files. In `npm run dev` there is no `api/`, so replies are scripted.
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
