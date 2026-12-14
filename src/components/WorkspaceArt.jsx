import { useId } from 'react';

/* Original artwork for the four workspace cards, drawn in the logo colours. Decorative only. */

export function UploadArt() {
  return (
    <div className="wa wa-upload" aria-hidden="true">
      <span className="wa-drop" />
      <span className="wa-photo">
        <svg viewBox="0 0 64 56" preserveAspectRatio="xMidYMid slice">
          <rect width="64" height="56" fill="#8fb4ff" />
          <circle cx="45" cy="17" r="8" fill="#ffbe3d" />
          <path d="M0 38 Q16 20 34 35 T64 30 V56 H0Z" fill="#ff7a5c" />
          <path d="M0 46 Q22 34 42 46 T64 44 V56 H0Z" fill="#a788d2" />
        </svg>
        <b>sunrise.png</b>
      </span>
      <svg className="wa-cursor" viewBox="0 0 24 24">
        <path d="m5 3 14 7-6 1.6L10.5 18 5 3Z" />
      </svg>
    </div>
  );
}

export function GenerateArt() {
  return (
    <div className="wa wa-generate" aria-hidden="true">
      <span className="wa-tile">
        <svg viewBox="0 0 60 64" preserveAspectRatio="xMidYMid slice">
          <rect width="60" height="64" fill="#fff1ea" />
          <path d="M-4 64 C10 18 24 52 36 24 S58 14 66 4 V64Z" fill="#ff9fd0" />
          <path d="M-4 64 C16 34 30 62 44 40 S58 36 66 28 V64Z" fill="#a788d2" />
        </svg>
      </span>
      <span className="wa-tile">
        <svg viewBox="0 0 60 64" preserveAspectRatio="xMidYMid slice">
          <rect width="60" height="64" fill="#cfe0ff" />
          <circle cx="30" cy="27" r="14" fill="#fda341" />
          <circle cx="35" cy="22" r="6" fill="#ffd9a0" />
          <path d="M0 45 Q15 36 30 45 T60 45 V64 H0Z" fill="#1c66d2" />
          <path d="M0 53 Q15 46 30 53 T60 53 V64 H0Z" fill="#106294" />
        </svg>
      </span>
      <span className="wa-tile">
        <svg viewBox="0 0 60 64" preserveAspectRatio="xMidYMid slice">
          <rect width="60" height="64" fill="#0a1a4a" />
          <path d="M0 64 24 22 42 64Z" fill="#14804f" />
          <path d="M18 64 42 30 60 64Z" fill="#2aa77a" />
          <circle cx="45" cy="15" r="6" fill="#ff9fd0" />
        </svg>
      </span>
    </div>
  );
}

const FILES = [['CSV', '#14804f', '#4cc59a'], ['PDF', '#e2321c', '#ff8a74'], ['DOC', '#1c66d2', '#7fa8f5']];

export function FilesArt() {
  return (
    <div className="wa wa-files" aria-hidden="true">
      <span className="wa-folder" />
      {FILES.map(([label, colour, fold]) => (
        <svg key={label} className="wa-file" viewBox="0 0 60 74">
          <path d="M7 0H40L60 20V67a7 7 0 0 1-7 7H7a7 7 0 0 1-7-7V7a7 7 0 0 1 7-7Z" fill={colour} />
          <path d="M40 0 60 20H45a5 5 0 0 1-5-5Z" fill={fold} />
          <text x="30" y="52" textAnchor="middle">{label}</text>
        </svg>
      ))}
    </div>
  );
}

/* A fixed waveform: tall in the middle of each half, like speech. */
const BARS = Array.from({ length: 33 }, (_, i) => 14 + Math.round(Math.abs(Math.sin(i * 0.55) * Math.cos(i * 0.21)) * 70));

export function VoiceArt({ recording }) {
  return (
    <div className={`wa wa-voice${recording ? ' recording' : ''}`} aria-hidden="true">
      {BARS.map((height, i) => <i key={i} style={{ height: `${height}%`, animationDelay: `${(i % 9) * -0.11}s` }} />)}
    </div>
  );
}

/* Logos for the sidebar sections. Chat: a speech bubble with a face. */
function ChatLogo() {
  const fill = useId();
  return (
    <svg className="ws-logo" viewBox="0 0 24 24" aria-hidden="true">
      <defs>
        <linearGradient id={fill} x1="0" y1="0" x2="1" y2="1">
          <stop offset="0" stopColor="#1b7cff" />
          <stop offset="1" stopColor="#62bbff" />
        </linearGradient>
      </defs>
      <path fill={`url(#${fill})`} d="M12.400 2.400C18.400 2.400 22.300 4.600 22.300 11.200c0 4.200-1.200 6.400-3.300 7.600v3.800l-5.200-2.300h-2.300C5.500 20.300 1.700 18 1.700 11.300S5.500 2.400 11.500 2.400Z" />
      <rect x="7" y="7.200" width="3.100" height="7.600" rx="1.550" fill="#fff" />
      <rect x="13.900" y="7.200" width="3.100" height="7.600" rx="1.550" fill="#fff" />
    </svg>
  );
}

/* Build: code braces holding quote marks and a tick. */
function CodeLogo() {
  return (
    <svg className="ws-logo ws-logo-code" viewBox="0 0 24 24" aria-hidden="true">
      <g fill="none" stroke="currentColor" strokeWidth="2.3" strokeLinecap="round" strokeLinejoin="round">
        <path d="M6.500 3.500c-1.800 0-2.500.900-2.500 2.800v3c0 1.600-.800 2.700-2.300 2.700 1.500 0 2.300 1.100 2.300 2.700v3c0 1.900.700 2.800 2.500 2.800" />
        <path d="M17.500 3.500c1.800 0 2.500.900 2.500 2.800v3c0 1.600.800 2.700 2.300 2.700-1.500 0-2.300 1.100-2.300 2.700v3c0 1.900-.7 2.800-2.500 2.800" />
      </g>
      <path fill="currentColor" d="M7.300 9.600c0-2.100 1.100-3.500 3-4l.4 1.200c-.9.300-1.400.8-1.6 1.500a1.600 1.600 0 1 1-1.8 1.300ZM12.900 9.600c0-2.100 1.100-3.500 3-4l.4 1.200c-.9.300-1.400.8-1.6 1.500a1.600 1.600 0 1 1-1.8 1.300Z" />
      <path className="ws-tick" fill="none" strokeWidth="2.3" strokeLinecap="round" strokeLinejoin="round" d="m8.800 15.800 2.300 2.300 4.300-4.400" />
    </svg>
  );
}

/* Learn: a graduation cap drawn in coloured lines. */
function CapLogo() {
  return (
    <svg className="ws-logo" viewBox="0 0 24 24" aria-hidden="true">
      <g fill="none" strokeWidth="1.700" strokeLinecap="round" strokeLinejoin="round">
        <path stroke="#f6a609" d="M6.800 10.400 1.400 5.800l9.600 1.700" />
        <path stroke="#0b63d8" d="m11 7.500 1.800.4 10 6.900-6.400-.1M7.800 9.600c.5-.8 1.300-.9 2.400-.7M12.700 10.200c2 .8 3.600 2.400 3.700 3.700l-.2.800" />
        <path stroke="#ea6a05" d="m7.800 9.600-2 3.800M16.200 14.700l-1.700 3.400" />
        <ellipse stroke="#ea6a05" cx="10.100" cy="15.800" rx="5" ry="2.200" transform="rotate(27 10.1 15.8)" />
        <path stroke="#ee7bbd" d="M19.600 12.600c-1.300 1.500.9 2.400 0 4.200m0 0-1.500 4.400m1.500-4.400v4.800m0-4.800 1.400 4.2" />
      </g>
    </svg>
  );
}

/* Create, and image generation: stacked pictures outlined in colour. */
export function ImageLogo({ className = 'ws-logo' }) {
  return (
    <svg className={className} viewBox="0 0 24 24" aria-hidden="true">
      <g fill="none" strokeWidth="1.750" strokeLinecap="round" strokeLinejoin="round">
        <path stroke="#e8589f" d="m6.400 5.600 8.400-2.700c1.100-.3 2.200.3 2.500 1.400l.4 1.500" />
        <path stroke="#8f6fca" d="M4.900 17.800 1.900 8.700c-.3-1.100.3-2.200 1.400-2.500l3.1-.6" />
        <rect stroke="#0b63d8" x="6.700" y="6.800" width="15.400" height="14.600" rx="2.800" />
        <circle stroke="#f6a609" cx="17" cy="11.200" r="1.700" />
        <path stroke="#ea4a2b" d="m6.900 17.400 5-5 6.200 6.400" />
        <path stroke="#14804f" d="m15.700 16.300 2.600-2.500 3.6 3.6" />
      </g>
    </svg>
  );
}

/* Genie, the voice agent: a sound wave with a spark of magic. */
function GenieLogo() {
  return (
    <svg className="ws-logo" viewBox="0 0 24 24" aria-hidden="true">
      <g fill="none" strokeWidth="2.400" strokeLinecap="round">
        <path stroke="#e8589f" d="M2.500 11.500v3" />
        <path stroke="#ea4a2b" d="M7 8v10" />
        <path stroke="#f6a609" d="M11.500 4v18" />
        <path stroke="#14804f" d="M16 9.500v7" />
        <path stroke="#0b63d8" d="M20.500 11.500v3" />
      </g>
      <path fill="#8f6fca" d="M19 .8c.4 2.5 1.4 3.500 3.9 3.900-2.500.4-3.500 1.400-3.900 3.900-.4-2.5-1.4-3.500-3.9-3.900C17.600 4.300 18.600 3.300 19 .8Z" />
    </svg>
  );
}

/* Autonomy: a friendly robot at work, with a gear. */
function AutonomyLogo() {
  return (
    <svg className="ws-logo" viewBox="0 0 24 24" aria-hidden="true">
      <path stroke="currentColor" strokeWidth="1.2" d="M10.500 6V3" />
      <circle cx="10.500" cy="2.400" r="1.900" fill="#fb3173" />
      <path fill="#8220f0" d="M3.500 24c0-3.600 3.100-5.800 7-5.800s7 2.200 7 5.800Z" />
      <rect x="0.400" y="9" width="3.600" height="6" rx="1.800" fill="#fb3173" />
      <rect x="17" y="9" width="3.600" height="6" rx="1.800" fill="#fb3173" />
      <rect x="2" y="5" width="17" height="13.600" rx="6.800" fill="#8220f0" />
      <rect x="4.500" y="8" width="12" height="7.800" rx="3.900" fill="#fff" />
      <circle cx="8" cy="11.300" r="1.050" fill="#1d1b2e" />
      <circle cx="13" cy="11.300" r="1.050" fill="#1d1b2e" />
      <path fill="none" stroke="#1d1b2e" strokeWidth="0.900" strokeLinecap="round" d="M8.900 13.300c.9.900 2.300.9 3.2 0" />
      {/* The gear: a thick ring, and a dashed one around it for the teeth. */}
      <circle cx="18.300" cy="18.300" r="3" fill="none" stroke="#ffd60a" strokeWidth="2.800" />
      <circle cx="18.300" cy="18.300" r="4.900" fill="none" stroke="#ffd60a" strokeWidth="1.500" strokeDasharray="1.924 1.924" />
      <circle cx="18.300" cy="18.300" r="1.650" fill="#1d1b2e" />
    </svg>
  );
}

export const SECTION_LOGOS = { autonomy: AutonomyLogo, chat: ChatLogo, voice: GenieLogo, build: CodeLogo, create: ImageLogo, learn: CapLogo };
