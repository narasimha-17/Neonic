import { useEffect, useState } from 'react';
import { DEMO_VERSION, demoChat } from '../data/demoChat.js';
import { saveWithPictures } from '../lib/pictures.js';

const KEY = 'neonic-workspace';
const EMPTY = { projects: [], chats: [], context: '', groups: [], ideas: [], topic: '', workspaces: [], workspaceId: null, agents: [], workflows: [], connections: [], savedVoices: [], myVoices: [], shots: [], reviews: {}, demoVersion: 0 };

/*
 * The demo chat is added once; deleting it is final. A newer version of it arrives once too, in
 * place of an old one that was never added to.
 */
const withDemo = (saved) => (saved.demoVersion === DEMO_VERSION
  ? saved
  : { ...saved, chats: [...saved.chats.filter((chat) => !chat.demo), demoChat()], demoVersion: DEMO_VERSION });

function read() {
  try {
    const stored = JSON.parse(localStorage.getItem(KEY));
    if (Array.isArray(stored?.projects) && Array.isArray(stored?.chats)) return withDemo({ ...EMPTY, ...stored });
  } catch { /* storage can be blocked or hold something unreadable */ }
  return withDemo(EMPTY);
}

/* Everything you create in the workspace. They are kept in this browser only and never sent anywhere. */
export default function useSaved() {
  const [saved, setSaved] = useState(read);

  useEffect(() => {
    try { saveWithPictures(KEY, saved); } catch { /* full or blocked: keep them in memory */ }
  }, [saved]);

  const change = (key) => (update) => setSaved((all) => ({ ...all, [key]: typeof update === 'function' ? update(all[key]) : update }));

  return {
    ...saved,
    setProjects: change('projects'),
    setChats: change('chats'),
    setContext: change('context'),
    setGroups: change('groups'),
    setIdeas: change('ideas'),
    setTopic: change('topic'),
    setWorkspaces: change('workspaces'),
    setAgents: change('agents'),
    setWorkflows: change('workflows'),
    setConnections: change('connections'),
    setSavedVoices: change('savedVoices'),
    setMyVoices: change('myVoices'),
    setShots: change('shots'),
    setReviews: change('reviews'),
    setWorkspaceId: change('workspaceId')
  };
}
