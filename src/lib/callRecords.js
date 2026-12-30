/* What callers have told the agents, kept in this browser until the reader clears it. */
const KEY = 'neonic-call-records';
const MOST = 100;

export const readRecords = () => { try { return JSON.parse(localStorage.getItem(KEY)) || []; } catch { return []; } };
const write = (records) => { try { localStorage.setItem(KEY, JSON.stringify(records)); } catch { /* storage can be blocked */ } return records; };

export const saveRecord = (agent, { type, details }) => write([{ id: Date.now(), agent: agent.id, type, details }, ...readRecords()].slice(0, MOST));
export const removeRecords = (agent) => write(readRecords().filter((item) => item.agent !== agent.id));
