import { useEffect, useState } from 'react';

const KEY = 'neonic-workspace';
const EMPTY = { projects: [], chats: [], context: '', groups: [], ideas: [], topic: '', workspaces: [], workspaceId: null, agents: [], workflows: [] };

function read() {
  try {
    const stored = JSON.parse(localStorage.getItem(KEY));
    if (Array.isArray(stored?.projects) && Array.isArray(stored?.chats)) return { ...EMPTY, ...stored };
  } catch { /* storage can be blocked or hold something unreadable */ }
  return EMPTY;
}

/* Everything you create in the workspace. They are kept in this browser only and never sent anywhere. */
export default function useSaved() {
  const [saved, setSaved] = useState(read);

  useEffect(() => {
    try { localStorage.setItem(KEY, JSON.stringify(saved)); } catch { /* full or blocked: keep them in memory */ }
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
    setWorkspaceId: change('workspaceId')
  };
}
