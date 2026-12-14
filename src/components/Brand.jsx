import mark from '../assets/neonic-mark.webp';
import wordmark from '../assets/neonic-wordmark.webp';

export { mark, wordmark };

export function Mark({ width, height, className, alt = '' }) {
  return <img className={className} src={mark} alt={alt} width={width} height={height} />;
}

export default function Brand({ href = '#top' }) {
  return (
    <a className="brand" href={href} aria-label="Neonic home">
      <img src={mark} alt="" width="43" height="34" />
      <img className="brand-word" src={wordmark} alt="Neonic" width="102" height="22" />
    </a>
  );
}
