/*
 * What Neonic is told before each kind of request. The words for each mode are a Markdown file in _prompts/.
 * The browser sends only a mode's name; the words stay on the server.
 * The underscore keeps Vercel from serving these files as endpoints.
 */
import { readFileSync } from "node:fs";

/* Each file is named in full so that Vercel can see it and include it in the deployed function. */
const read = (url) => readFileSync(url, "utf8").trim();

export const PROMPTS = {
  chat: read(new URL("./_prompts/chat.md", import.meta.url)),
  call: read(new URL("./_prompts/call.md", import.meta.url)),
  image: read(new URL("./_prompts/image.md", import.meta.url)),
  video: read(new URL("./_prompts/video.md", import.meta.url)),
  code: read(new URL("./_prompts/code.md", import.meta.url)),
  dev: read(new URL("./_prompts/dev.md", import.meta.url)),
  education: read(new URL("./_prompts/education.md", import.meta.url)),
  agent: read(new URL("./_prompts/agent.md", import.meta.url)),
  writing: read(new URL("./_prompts/writing.md", import.meta.url)),
  research: read(new URL("./_prompts/research.md", import.meta.url)),
  data: read(new URL("./_prompts/data.md", import.meta.url))
};

export const promptFor = (mode) => (Object.hasOwn(PROMPTS, mode) ? PROMPTS[mode] : PROMPTS.chat);
