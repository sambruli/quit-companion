import { useEffect, type ReactElement } from 'react';
import { LangContext, LOCALES } from './i18n';
import { useStore } from './state';
import { useRoute, href, type Route } from './router';
import { deliverDueNudge } from './lib/notify';
import { Onboarding } from './screens/Onboarding';
import { Home } from './screens/Home';
import { Sos } from './screens/Sos';
import { Slip } from './screens/Slip';
import { Progress } from './screens/Progress';
import { Patterns } from './screens/Patterns';
import { SettingsScreen } from './screens/Settings';
import { Support } from './screens/Support';
import { Info } from './screens/Info';

export function App() {
  const { data, actions } = useStore();
  const { route, visit } = useRoute();
  const L = LOCALES[data.profile?.language ?? 'it'];

  useEffect(() => {
    document.documentElement.lang = L.meta.htmlLang;
    document.title = L.common.appName;
  }, [L]);

  // Nudges while the app is open or comes back to the foreground.
  const { profile, settings } = data;
  useEffect(() => {
    if (!profile) return;
    const run = () => deliverDueNudge(profile, settings, L, actions.updateSettings);
    run();
    const id = setInterval(run, 60_000);
    document.addEventListener('visibilitychange', run);
    return () => {
      clearInterval(id);
      document.removeEventListener('visibilitychange', run);
    };
  }, [profile, settings, L, actions]);

  // SOS works even before onboarding: a craving shouldn't wait for a form.
  if (!data.profile && route !== 'sos') {
    return (
      <LangContext.Provider value={L}>
        <Onboarding />
      </LangContext.Provider>
    );
  }

  const screens: Record<Route, ReactElement> = {
    home: <Home />,
    sos: <Sos />,
    slip: <Slip />,
    progress: <Progress />,
    patterns: <Patterns />,
    settings: <SettingsScreen />,
    support: <Support />,
    info: <Info />,
  };
  const tabs: Route[] = ['home', 'progress', 'patterns', 'settings'];
  const showNav = route !== 'sos';

  return (
    <LangContext.Provider value={L}>
      <main key={visit} className={showNav ? 'with-nav' : ''}>{screens[route]}</main>
      {showNav && (
        <nav className="tabbar" aria-label="main">
          {tabs.map((t) => (
            <a key={t} className={`tab-${t}`} href={href(t)} aria-current={route === t ? 'page' : undefined} data-testid={`nav-${t}`}>
              <span className={`tab-icon icon-${t}`} aria-hidden="true" />
              {L.nav[t as keyof typeof L.nav]}
            </a>
          ))}
        </nav>
      )}
    </LangContext.Provider>
  );
}
