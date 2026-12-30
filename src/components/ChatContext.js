import { createContext, useContext } from 'react';

/*
 * What a message may do beyond showing itself. The workspace chat provides these; everywhere else (the
 * home-page demo, the showcase) nothing is provided and messages carry no buttons.
 *   actions         show Copy (and Edit on your own messages)
 *   edit(id, text)  rewind the chat to that message and ask again with the new words
 *   rate(id, feedback)  keep a thumbs up or down on a reply; absent where nothing is saved
 *   enterSends      whether Enter sends an edit (as in the message box) or only Ctrl+Enter
 */
export const ChatContext = createContext({ actions: false, edit: null, enterSends: true });
export const useChat = () => useContext(ChatContext);
