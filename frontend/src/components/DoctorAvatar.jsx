import { useEffect, useState } from "react";

const PALETTE = [
  ["#1F4959", "#4C6B8A"],
  ["#C9862F", "#e0a857"],
  ["#4C6B8A", "#1F4959"],
  ["#7C5C3E", "#a17c53"],
  ["#2E5C4A", "#4c8a70"],
  ["#5B4B8A", "#8a76c9"],
];

function initialsOf(name) {
  const parts = (name || "Doctor").trim().split(/\s+/).filter(Boolean);
  if (parts.length === 0) return "D";
  if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase();
  return (parts[0][0] + parts[parts.length - 1][0]).toUpperCase();
}

function colorFor(name) {
  const str = name || "Doctor";
  let hash = 0;
  for (let i = 0; i < str.length; i++) hash = str.charCodeAt(i) + ((hash << 5) - hash);
  return PALETTE[Math.abs(hash) % PALETTE.length];
}

// Builds a data-URI SVG locally — no network request, so it never
// breaks even if external avatar services are blocked/unreachable.
// Designed to read as an intentional avatar (soft diagonal gradient +
// a subtle stethoscope glyph) rather than a "broken image" placeholder.
function localInitialsAvatar(name) {
  const initials = initialsOf(name);
  const [from, to] = colorFor(name);
  const gradId = `g-${initials}-${from.slice(1)}`;
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 100 100">
    <defs>
      <linearGradient id="${gradId}" x1="0" y1="0" x2="1" y2="1">
        <stop offset="0%" stop-color="${from}"/>
        <stop offset="100%" stop-color="${to}"/>
      </linearGradient>
    </defs>
    <rect width="100" height="100" rx="50" fill="url(#${gradId})"/>
    <circle cx="50" cy="50" r="49" fill="none" stroke="rgba(255,255,255,0.25)" stroke-width="1.5"/>
    <path d="M32 30 v14 a10 10 0 0 0 20 0 v-8" fill="none" stroke="rgba(255,255,255,0.22)" stroke-width="3.5" stroke-linecap="round"/>
    <circle cx="52" cy="44" r="3.2" fill="none" stroke="rgba(255,255,255,0.22)" stroke-width="3"/>
    <text x="50" y="66" text-anchor="middle" dominant-baseline="central" font-family="Fraunces, Arial, sans-serif" font-size="34" font-weight="600" fill="#ffffff">${initials}</text>
  </svg>`;
  return `data:image/svg+xml;utf8,${encodeURIComponent(svg)}`;
}

/**
 * Renders a doctor's photo. If photoUrl is missing OR fails to load,
 * it automatically falls back to a locally-generated, on-brand avatar
 * (no external service call) so the UI never shows a broken image icon,
 * even when third-party avatar services are blocked on the network.
 */
export default function DoctorAvatar({ photoUrl, name, className = "h-12 w-12" }) {
  const fallback = localInitialsAvatar(name);
  const [errored, setErrored] = useState(false);
  const [loaded, setLoaded] = useState(false);

  // Reset the error/load state whenever a new photoUrl comes in (e.g.
  // doctor just typed a different URL), so it gets a fresh chance to load.
  useEffect(() => {
    setErrored(false);
    setLoaded(false);
  }, [photoUrl]);

  const src = errored || !photoUrl ? fallback : photoUrl;
  const isFallback = errored || !photoUrl;

  return (
    <img
      src={src}
      alt={name || "Doctor"}
      loading="lazy"
      decoding="async"
      onError={() => setErrored(true)}
      onLoad={() => setLoaded(true)}
      className={`${className} shrink-0 rounded-full object-cover ring-2 ring-white shadow-sm transition-opacity duration-300 ${
        isFallback || loaded ? "opacity-100" : "opacity-0"
      }`}
    />
  );
}
