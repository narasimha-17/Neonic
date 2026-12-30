import { useEffect, useState } from 'react';
import { installVoice, voiceFor, wake } from '../lib/localVoice.js';
import { VOICE_NEEDED, speak, stopSpeaking } from '../lib/speak.js';
import { languages } from '../data/languages.js';
import Icon from './Icon.jsx';

/* Offers to install a voice when this browser has no good one for what is being read. */
export default function VoiceInstall() {
  const [wanted, setWanted] = useState(null); /* what was being read */
  const [done, setDone] = useState(null); /* percent downloaded, once asked for */
  const [failed, setFailed] = useState(false);
  const [refused, setRefused] = useState([]);

  useEffect(() => {
    const need = (event) => setWanted((now) => now || event.detail);
    window.addEventListener(VOICE_NEEDED, need);
    return () => window.removeEventListener(VOICE_NEEDED, need);
  }, []);

  const key = wanted && `${wanted.language}-${wanted.gender || 'f'}`;
  if (!wanted || refused.includes(key)) return null;
  const name = languages.find((item) => item.id === wanted.language)?.name;
  const close = () => { setWanted(null); setDone(null); setFailed(false); };

  const install = () => {
    wake();
    stopSpeaking();
    setFailed(false);
    setDone(0);
    installVoice(wanted.language, wanted.gender, setDone)
      .then(() => { close(); speak(wanted); })
      .catch(() => { setFailed(true); setDone(null); });
  };

  return (
    <div className="ws-notice ws-toast ws-voice" role="status">
      <span>
        {failed ? 'The download didn’t finish.' : done === null ? `Install a ${wanted.gender === 'm' ? 'male' : 'female'} ${name} voice for natural speech.` : `Installing the ${name} voice… ${done}%`}
      </span>
      {done === null && <button type="button" className="ws-pill ws-pill-strong" onClick={install}>{failed ? 'Try again' : `Install (${voiceFor(wanted.language, wanted.gender).mb} MB)`}</button>}
      {done === null && <button type="button" className="icon-btn" aria-label="Not now" onClick={() => { setRefused((all) => [...all, key]); close(); }}><Icon name="close" /></button>}
    </div>
  );
}
