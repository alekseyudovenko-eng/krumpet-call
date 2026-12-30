import { useEffect, useState } from 'react';
import { IDENTITIES } from './lib/config.js';
import { unlockAudioOnFirstGesture } from './lib/ring.js';
import Setup from './components/Setup.jsx';
import CallScreen from './components/CallScreen.jsx';

const KEY = 'krumpet-call';

function claimFromLink() {
  const params = new URLSearchParams(location.search);
  const me = params.get('me');
  const secret = location.hash.startsWith('#s=') ? location.hash.slice(3) : null;
  if (!me || !secret || !IDENTITIES[me]) return null;
  return { who: me, secret };
}

function readIdentity() {
  try { return JSON.parse(localStorage.getItem(KEY)); } catch { return null; }
}

function useTheme() {
  const [theme, setTheme] = useState(() => {
    const saved = localStorage.getItem('krumpet-call-theme');
    if (saved === 'light' || saved === 'dark') return saved;
    return matchMedia('(prefers-color-scheme: dark)').matches ? 'dark' : 'light';
  });
  useEffect(() => {
    document.documentElement.classList.toggle('dark', theme === 'dark');
    localStorage.setItem('krumpet-call-theme', theme);
  }, [theme]);
  return [theme, () => setTheme((t) => (t === 'dark' ? 'light' : 'dark'))];
}

export default function App() {
  const [theme, toggleTheme] = useTheme();
  const [identity, setIdentity] = useState(() => readIdentity());

  useEffect(() => {
    unlockAudioOnFirstGesture();
    const fromLink = claimFromLink();
    if (fromLink) {
      localStorage.setItem(KEY, JSON.stringify(fromLink));
      history.replaceState(null, '', location.pathname);
      setIdentity(fromLink);
    }
  }, []);

  const claim = (next) => {
    localStorage.setItem(KEY, JSON.stringify(next));
    setIdentity(next);
  };

  if (!identity || !IDENTITIES[identity.who]) return <Setup theme={theme} toggleTheme={toggleTheme} onClaim={claim} />;

  const id = IDENTITIES[identity.who];
  return (
    <CallScreen
      secret={identity.secret}
      who={identity.who}
      me={id.me}
      defaultPartnerName={id.partner}
      theme={theme}
      toggleTheme={toggleTheme}
      onReset={() => { localStorage.removeItem(KEY); setIdentity(null); }}
    />
  );
}
