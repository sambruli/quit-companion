import { useState } from 'react';
import { useT } from '../i18n';
import { useStore } from '../state';
import { isIOS, isStandalone } from '../lib/notify';

type BIP = Event & { prompt(): Promise<void> };

/** One-time hint: installing is what makes notifications possible on iPhone. */
export function InstallHint() {
  const L = useT();
  const { data, actions } = useStore();
  const [deferred] = useState(() => (window as Window & { deferredInstall?: BIP }).deferredInstall);
  if (data.settings.installHintDismissed || isStandalone()) return null;
  const ios = isIOS();
  if (!ios && !deferred) return null;
  const dismiss = () => actions.updateSettings({ installHintDismissed: true });
  return (
    <section className="card hint tone tone-sky">
      <p className="small">{ios ? L.install.ios : L.install.android}</p>
      <div className="row gap">
        {!ios && deferred && (
          <button className="secondary" onClick={async () => { await deferred.prompt(); dismiss(); }}>
            {L.install.installButton}
          </button>
        )}
        <button className="link" onClick={dismiss}>{L.install.dismiss}</button>
      </div>
    </section>
  );
}
