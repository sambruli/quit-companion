import { useState } from 'react';
import { fmt, useT } from '../i18n';
import { useStore } from '../state';
import { href } from '../router';
import { QUITLINE_TEL } from '../components/Checklist';

/** sms: link with a pre-filled, editable body. Nothing is ever sent by the app. */
export function smsHref(phone: string, body: string): string {
  return `sms:${phone.replace(/[^\d+]/g, '')}?&body=${encodeURIComponent(body)}`;
}

export function Support() {
  const L = useT();
  const { data } = useStore();
  const contact = data.profile?.supportContact?.phone ? data.profile.supportContact : undefined;
  const [msg, setMsg] = useState(L.support.defaultMessage);

  return (
    <div className="screen support">
      <h1>{L.support.title}</h1>
      <a className="button primary big" href={href('sos')}>{L.home.sos}</a>
      {contact ? (
        <>
          <label className="field">
            <span>{L.support.messageLabel}</span>
            <textarea rows={3} value={msg} onChange={(e) => setMsg(e.target.value)} data-testid="support-message" />
          </label>
          <a className="button secondary big" href={smsHref(contact.phone, msg)} data-testid="support-sms">
            {fmt(L.support.open, { name: contact.name })}
          </a>
          <p className="small muted">{L.support.note}</p>
        </>
      ) : (
        <>
          <p>{L.support.noContact}</p>
          <a className="button secondary" href={href('settings')}>{L.support.setup}</a>
        </>
      )}
      <a className="button link" href={QUITLINE_TEL}>{L.support.orCall}: 0848 000 181</a>
    </div>
  );
}
