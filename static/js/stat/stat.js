// Tells the visit recorder (gregology/stat) that a page was opened, and how it was read.
import { measure } from './engagement.js';

const HOST = 'llmpostor.com';
const content = document.querySelector('main');
// A room's address and title hold its name, which players make up and which lets anyone in, so every
// room is recorded as /room.
const inRoom = location.pathname !== '/';

function referrer() {
  if (!document.referrer) return '';
  const { origin, pathname } = new URL(document.referrer);
  return origin === location.origin && pathname !== '/' ? `${origin}/room` : document.referrer;
}

let stop;

function view(arrival) {
  stop?.();
  const id = crypto.randomUUID();
  const send = (type, data) => navigator.sendBeacon('https://stat.llmpostor.com/', JSON.stringify({
    v: 1,
    type,
    id,
    ts: Date.now(),
    host: location.hostname,
    path: inRoom ? '/room' : '/',
    query: location.search,
    ref: referrer(),
    title: inRoom ? 'LLMpostor - Room' : document.title,
    data,
  }));
  send('pageview', {
    arrival,
    screen: `${screen.width}x${screen.height}`,
    viewport: `${innerWidth}x${innerHeight}`,
    dpr: devicePixelRatio,
    tz: Intl.DateTimeFormat().resolvedOptions().timeZone,
    lang: navigator.language,
    langs: navigator.languages,
    webdriver: navigator.webdriver,
    visibility: document.visibilityState,
  });
  stop = measure(content, (data) => send('engagement', data));
}

if (location.hostname === HOST && navigator.sendBeacon) {
  // A page the browser prepared ahead of time counts once the reader opens it, and one it brings
  // back from memory is a new view.
  if (document.prerendering) {
    document.addEventListener('prerenderingchange', () => view('prerender'), { once: true });
  } else {
    view(performance.getEntriesByType('navigation')[0]?.type ?? null);
  }
  addEventListener('pageshow', (event) => { if (event.persisted) view('bfcache'); });
}
