import { useEffect } from 'react';
import * as Linking from 'expo-linking';

export function useIncomingText(onText: (text: string) => void) {
  useEffect(() => {
    const consume = (url: string | null) => {
      if (!url) return;
      const parsed = Linking.parse(url);
      if (parsed.hostname !== 'capture' && parsed.path !== 'capture') return;
      const value = parsed.queryParams?.text;
      if (typeof value === 'string') onText(value);
    };

    Linking.getInitialURL().then(consume).catch(() => undefined);
    const subscription = Linking.addEventListener('url', ({ url }) => consume(url));
    return () => subscription.remove();
  }, [onText]);
}
