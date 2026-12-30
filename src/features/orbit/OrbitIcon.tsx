const drawings = {
  home: <path d="M3 10.5a2 2 0 0 1 .75-1.56l7-5.6a2 2 0 0 1 2.5 0l7 5.6A2 2 0 0 1 21 10.5V19a2 2 0 0 1-2 2h-4v-6a1 1 0 0 0-1-1h-4a1 1 0 0 0-1 1v6H5a2 2 0 0 1-2-2Z"/>,
  tiles: <><rect x="3" y="3" width="7" height="7" rx="2"/><rect x="3" y="14" width="7" height="7" rx="2"/><rect x="14" y="14" width="7" height="7" rx="2"/><rect x="14" y="2.6" width="7" height="7" rx="2" transform="rotate(45 17.5 6)"/></>,
  pen: <path d="M12 3H6a3 3 0 0 0-3 3v12a3 3 0 0 0 3 3h12a3 3 0 0 0 3-3v-6M14.4 6.2l3.3 3.3M8 16l1.2-4.8L18 2.4a2.5 2.5 0 0 1 3.5 3.5l-8.8 8.8Z"/>,
  cap: <path d="m1 9 11-6 11 6-11 6ZM5 11.5v5c3.5 3 10.5 3 14 0v-5M22 10v7"/>,
  smile: <><circle cx="12" cy="12" r="9.4"/><path d="M8 14q4 5 8 0M9 9v.6M15 9v.6"/></>,
  moon: <><path d="M20.8 14.1A9.2 9.2 0 0 1 9.9 3.2a9.36 9.36 0 1 0 10.9 10.9Z"/><path fill="currentColor" stroke="none" d="M17 1c-.6 4.5-1 5-5 5.6 4 .5 4.4 1 5 5 .6-4 1-4.5 5-5-4-.6-4.4-1-5-5.6"/></>,
  sun: <><circle cx="12" cy="12" r="4.7"/><path d="M12 2v2m0 16v2M2 12h2m16 0h2M4.8 4.8l1.5 1.5m11.4 11.4 1.5 1.5M4.8 19.2l1.5-1.5M17.7 6.3l1.5-1.5"/></>,
  more: <g fill="currentColor" stroke="none">{[4,12,20].map(x => <circle key={x} cx={x} cy="12" r="1.9"/>)}</g>,
  down: <path d="M12 4v16m-7-7 7 7 7-7"/>,
  go: <path d="M5 19 19 5M6 5h13v13"/>,
  right: <path d="M4 12h16m-7-7 7 7-7 7"/>,
  play: <path stroke="none" fill="currentColor" d="M6 5a2 2 0 0 1 3-1.7l11 7a2 2 0 0 1 0 3.4l-11 7A2 2 0 0 1 6 19Z"/>,
  pause: <g stroke="none" fill="currentColor"><rect x="5" y="4" width="5" height="16" rx="1.5"/><rect x="14" y="4" width="5" height="16" rx="1.5"/></g>,
  rss: <><path strokeWidth="2.7" d="M4 4a16 16 0 0 1 16 16M4 11a9 9 0 0 1 9 9"/><circle cx="5" cy="19" r="1.8" fill="currentColor" stroke="none"/></>,
  mail: <><rect x="2" y="4" width="20" height="16" rx="4"/><path d="m3 6 7 6q2 1.7 4 0l7-6"/></>,
  adjust: <><path d="M3 7h4m5 0h9M3 17h10m5 0h3"/><circle cx="9.5" cy="7" r="2.7"/><circle cx="15.5" cy="17" r="2.7"/></>,
  globe: <><circle cx="12" cy="12" r="9.6"/><ellipse cx="12" cy="12" rx="4.2" ry="9.6"/><path d="M2 12h20M5 5q7 4 14 0M5 19q7-4 14 0"/></>,
  language: <path d="M8.5 2.5v3M2 5.5h13M12.2 5.5C11 10.4 7.5 14.3 2.8 16.5M5.1 8.6a18 18 0 0 0 6.4 6.7M12 21.5l5-11.5 5 11.5M13.6 17.8h6.8"/>,
  rocket: <><path d="M8 16 5 13c3-7 9-11 16-10 1 7-3 13-10 16L8 16Zm-1-6H4L2 14h4m8 3v3l-4 2v-4m-4-1-3 4 4-1"/><circle cx="15" cy="9" r="2"/></>,
  star: <path stroke="none" fill="currentColor" d="m12 1 3.3 7.1 7.7 1-5.6 5.4 1.4 7.5-6.8-3.7L5.2 22l1.4-7.5L1 9.1l7.7-1Z"/>,
  bookmark: <path d="M5 5q0-2 2-2h10q2 0 2 2v16l-7-5-7 5Z"/>,
  share: <path d="M12 15V2m-5 5 5-5 5 5M7 10H5q-2 0-2 2v7q0 2 2 2h14q2 0 2-2v-7q0-2-2-2h-2"/>,
  check: <path d="m4 12 5 5L20 6"/>,
  heart: <path d="M12 21 3.7 12.5C-2 6.2 6.6-1 12 6c5.4-7 14 .2 8.3 6.5Z"/>,
  list: <path d="M3 5h1m5 0h12M3 12h1m5 0h12M3 19h1m5 0h12"/>,
};

export type OrbitGlyph = keyof typeof drawings;
export function OrbitIcon({ name, size = 20 }: { name: OrbitGlyph; size?: number | string }) {
  return <svg aria-hidden="true" width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.85" strokeLinecap="round" strokeLinejoin="round" className="orbit-icon">{drawings[name]}</svg>;
}

export function Underline() {
  return <svg aria-hidden="true" className="orbit-underline" viewBox="0 0 240 34" fill="currentColor"><path d="M2 24C43 5 127-3 212 6c20 2 29 5 26 8-2 4-17 2-29 1C123 7 61 19 9 31c-6 2-9-4-7-7Zm96 1q68-11 124-5c12 1 13 4 1 3q-68-3-125 2"/></svg>;
}
