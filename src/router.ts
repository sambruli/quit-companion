import { useEffect, useState } from 'react';

export type Route = 'home' | 'sos' | 'slip' | 'progress' | 'patterns' | 'settings' | 'support' | 'info';
const ROUTES: Route[] = ['home', 'sos', 'slip', 'progress', 'patterns', 'settings', 'support', 'info'];

function parse(): Route {
  const h = location.hash.replace(/^#\/?/, '').split('?')[0] as Route;
  return ROUTES.includes(h) ? h : 'home';
}

/** Current route plus a counter that changes on every navigation, so revisiting a screen starts it fresh. */
export function useRoute(): { route: Route; visit: number } {
  const [r, setR] = useState(() => ({ route: parse(), visit: 0 }));
  useEffect(() => {
    const on = () => {
      setR((p) => ({ route: parse(), visit: p.visit + 1 }));
      window.scrollTo(0, 0);
    };
    window.addEventListener('hashchange', on);
    return () => window.removeEventListener('hashchange', on);
  }, []);
  return r;
}

export const go = (r: Route) => {
  location.hash = r === 'home' ? '#/' : `#/${r}`;
};
export const href = (r: Route) => (r === 'home' ? '#/' : `#/${r}`);
