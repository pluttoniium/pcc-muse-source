import { useEffect } from 'react';
import { publicConfig } from '../../lib/api';

export function ChatPage() {
  const messengerUrl = publicConfig.messengerUrl;

  useEffect(() => {
    if (!messengerUrl) return;

    // /chat is the portal's hand-off route: open the real Element Web app
    // directly instead of showing a second, redundant messenger landing page.
    window.location.replace(messengerUrl);
  }, [messengerUrl]);

  if (!messengerUrl) {
    return (
      <section className="panel" aria-labelledby="messenger-title">
        <p className="eyebrow">Private Messenger</p>
        <h1 id="messenger-title">پیام‌رسان خصوصی</h1>
        <p>آدرس Element Web تنظیم نشده است؛ برای فعال‌شدن پیام‌رسان، مقدار VITE_MESSENGER_URL را در تنظیمات محیطی وب وارد کن.</p>
      </section>
    );
  }

  return (
    <section className="panel" aria-labelledby="messenger-title">
      <p className="eyebrow">Private Messenger</p>
      <h1 id="messenger-title">در حال ورود به پیام‌رسان…</h1>
      <p>در حال انتقال مستقیم به Element Web هستیم.</p>
      <p>
        <a href={messengerUrl}>اگر انتقال خودکار انجام نشد، اینجا وارد Element شو.</a>
      </p>
      {publicConfig.messengerHomeserver ? (
        <p className="facts">
          <span>Homeserver: </span>
          <span dir="ltr">{publicConfig.messengerHomeserver}</span>
        </p>
      ) : null}
    </section>
  );
}
