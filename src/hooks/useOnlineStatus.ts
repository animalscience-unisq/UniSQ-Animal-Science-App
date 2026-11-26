import { useEffect, useState } from 'react';
import { dataLayer } from '../lib/dataLayer';
import { useUiStore } from '../stores/uiStore';

// Tracks connectivity and flushes any queued offline submissions the
// moment the device comes back online — this is what makes a spotty
// signal in the garden a non-issue rather than lost student work.
export function useOnlineStatus(): boolean {
  const [online, setOnline] = useState(navigator.onLine);
  const showMessage = useUiStore((s) => s.showMessage);

  useEffect(() => {
    const goOnline = async () => {
      setOnline(true);
      const flushed = await dataLayer.flushOutbox();
      if (flushed > 0) showMessage(`Synced ${flushed} saved submission${flushed === 1 ? '' : 's'}`);
    };
    const goOffline = () => setOnline(false);
    window.addEventListener('online', goOnline);
    window.addEventListener('offline', goOffline);
    if (navigator.onLine) void goOnline();
    return () => {
      window.removeEventListener('online', goOnline);
      window.removeEventListener('offline', goOffline);
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  return online;
}
