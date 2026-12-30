import { useEffect, useRef, useState } from 'react';

const isStandalone = () => matchMedia('(display-mode: standalone)').matches || navigator.standalone === true;
const isIos = () => /iPhone|iPad|iPod/.test(navigator.userAgent) || (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1);

// Установка на телефон: Android/компьютер — по кнопке (событие браузера), iPhone — только вручную (инструкция).
export function useInstall() {
  const [installed, setInstalled] = useState(isStandalone());
  const promptRef = useRef(null);
  const [canPrompt, setCanPrompt] = useState(false);

  useEffect(() => {
    const onPrompt = (e) => { e.preventDefault(); promptRef.current = e; setCanPrompt(true); };
    const onInstalled = () => { promptRef.current = null; setCanPrompt(false); setInstalled(true); };
    addEventListener('beforeinstallprompt', onPrompt);
    addEventListener('appinstalled', onInstalled);
    return () => { removeEventListener('beforeinstallprompt', onPrompt); removeEventListener('appinstalled', onInstalled); };
  }, []);

  const install = async () => {
    if (promptRef.current) {
      const e = promptRef.current;
      promptRef.current = null;
      setCanPrompt(false);
      await e.prompt();
      return true;
    }
    return false; // нет готового события браузера — показываем инструкцию вручную (iOS и т.п.)
  };

  return { installed, canPrompt, install, ios: isIos() };
}
