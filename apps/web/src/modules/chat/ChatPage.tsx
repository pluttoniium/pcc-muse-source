import { publicConfig } from '../../lib/api';

export function ChatPage() {
  const configured = Boolean(publicConfig.messengerUrl && publicConfig.messengerHomeserver);
  return (
    <section className="panel" aria-labelledby="messenger-title">
      <p className="eyebrow">Private Messenger</p>
      <h1 id="messenger-title">پیام‌رسان خصوصی</h1>
      <p>Element Web روی Homeserver اختصاصی Synapse/ESS Community اجرا می‌شود؛ بدون Telegram API و بدون ارسال پیام به سرورهای تلگرام یا Matrix.org.</p>
      <dl className="facts">
        <div><dt>وضعیت</dt><dd>{configured ? 'متصل به Homeserver محلی' : 'راه‌اندازی نشده'}</dd></div>
        <div><dt>Element Web</dt><dd dir="ltr">{publicConfig.messengerUrl ?? 'VITE_MESSENGER_URL تنظیم نشده'}</dd></div>
        <div><dt>Homeserver</dt><dd dir="ltr">{publicConfig.messengerHomeserver ?? 'VITE_MESSENGER_HOMESERVER_URL تنظیم نشده'}</dd></div>
        <div><dt>Federation</dt><dd>در پیکربندی محدود شده؛ خاموش‌بودن شبکه‌ای هنوز تست نشده است</dd></div>
      </dl>
      {configured ? <p><button type="button" onClick={() => window.location.assign(publicConfig.messengerUrl!)}>ورود به Element Web</button></p> : <p className="notice">نشانی Element و Homeserver هنوز پیکربندی نشده است.</p>}
    </section>
  );
}
