// Optional alerts for new orders, quotes and messages.
// Each channel switches on only when its settings exist in the environment:
//
//  Email (via Resend, https://resend.com):
//    RESEND_API_KEY, NOTIFY_EMAIL_TO (comma separated), NOTIFY_EMAIL_FROM (optional)
//  Telegram:
//    TELEGRAM_BOT_TOKEN, TELEGRAM_CHAT_ID
//
// Sending never blocks or breaks an order: failures are only logged.

const RESEND_URL = process.env.RESEND_API_URL || 'https://api.resend.com/emails';
const TELEGRAM_BASE = process.env.TELEGRAM_API_URL || 'https://api.telegram.org';
const MAX_PER_HOUR = 100; // protects your inbox/phone from floods

const emailOn = () => Boolean(process.env.RESEND_API_KEY && process.env.NOTIFY_EMAIL_TO);
const telegramOn = () => Boolean(process.env.TELEGRAM_BOT_TOKEN && process.env.TELEGRAM_CHAT_ID);

let windowStart = Date.now();
let sentInWindow = 0;

export function describeChannels() {
  const on = [emailOn() && 'email', telegramOn() && 'telegram'].filter(Boolean);
  return on.length ? on.join(' + ') : 'none (set RESEND_API_KEY or TELEGRAM_BOT_TOKEN to enable)';
}

async function post(url, headers, body) {
  const res = await fetch(url, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', ...headers },
    body: JSON.stringify(body),
    signal: AbortSignal.timeout(8000)
  });
  if (!res.ok) {
    throw new Error(`HTTP ${res.status}`);
  }
}

export function notify(subject, lines) {
  if (!emailOn() && !telegramOn()) return;

  if (Date.now() - windowStart > 60 * 60 * 1000) {
    windowStart = Date.now();
    sentInWindow = 0;
  }
  if (sentInWindow >= MAX_PER_HOUR) return;
  sentInWindow += 1;

  const text = lines.join('\n').slice(0, 3500); // plain text only, never HTML

  if (emailOn()) {
    post(
      RESEND_URL,
      { Authorization: `Bearer ${process.env.RESEND_API_KEY}` },
      {
        from: process.env.NOTIFY_EMAIL_FROM || 'Lutwama Metal Works <onboarding@resend.dev>',
        to: process.env.NOTIFY_EMAIL_TO.split(',').map((s) => s.trim()).filter(Boolean),
        subject,
        text
      }
    ).catch((e) => console.warn('Email alert failed:', e.message));
  }

  if (telegramOn()) {
    post(`${TELEGRAM_BASE}/bot${process.env.TELEGRAM_BOT_TOKEN}/sendMessage`, {}, {
      chat_id: process.env.TELEGRAM_CHAT_ID,
      text: `${subject}\n\n${text}`
    }).catch((e) => console.warn('Telegram alert failed:', e.message));
  }
}
