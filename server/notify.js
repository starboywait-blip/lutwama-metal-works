// Durable, per-channel outbox. Only record references, not customer PII.
import db from './db.js';
const configured = () => [process.env.RESEND_API_KEY && process.env.NOTIFY_EMAIL_TO && 'email', process.env.TELEGRAM_BOT_TOKEN && process.env.TELEGRAM_CHAT_ID && 'telegram'].filter(Boolean);
export const describeChannels = () => configured().join(' + ') || 'none';
export function notify(kind, reference) {
  for (const channel of configured()) db.prepare('INSERT OR IGNORE INTO notification_jobs(kind,reference,channel,next_at) VALUES(?,?,?,?)').run(kind,String(reference),channel,Date.now());
}
export function queueCounts() { return Object.fromEntries(db.prepare('SELECT state,COUNT(*) AS count FROM notification_jobs GROUP BY state').all().map(x=>[x.state,x.count])); }
let running=false, timer, hour=0, sent=0;
export async function drainNotifications() {
  if (running) return;
  running=true;
  try {
    const now=Date.now(); if(now-hour>=3600000){hour=now;sent=0;}
    // Recover jobs interrupted by a restart. Single process per SQLite volume.
    db.prepare("UPDATE notification_jobs SET state='pending' WHERE state='sending' AND next_at<=?").run(now);
    for(const channel of configured()) {
      const jobs=db.prepare("SELECT * FROM notification_jobs WHERE channel=? AND state='pending' AND next_at<=? ORDER BY id LIMIT 10").all(channel,now);
      for(const job of jobs){
        if(sent>=100) return;
        const claimed=db.prepare("UPDATE notification_jobs SET state='sending',next_at=? WHERE id=? AND state='pending'").run(Date.now()+60000,job.id);
        if(!claimed.changes)continue;
        sent++;
        const subject=`New ${job.kind} ${job.reference}`;
        const text=`${subject}. Sign in to the Lutwama administration dashboard to review the details.`;
        try {
          const email=channel==='email';
          const response=await fetch(email?(process.env.RESEND_API_URL||'https://api.resend.com/emails'):`${process.env.TELEGRAM_API_URL||'https://api.telegram.org'}/bot${process.env.TELEGRAM_BOT_TOKEN}/sendMessage`,{
            method:'POST',headers:{'Content-Type':'application/json',...(email?{Authorization:`Bearer ${process.env.RESEND_API_KEY}`,'Idempotency-Key':`lmw-${job.job_key}`}:{})},
            body:JSON.stringify(email?{from:process.env.NOTIFY_EMAIL_FROM||'Lutwama Metal Works <onboarding@resend.dev>',to:process.env.NOTIFY_EMAIL_TO.split(',').map(s=>s.trim()).filter(Boolean),subject,text}:{chat_id:process.env.TELEGRAM_CHAT_ID,text}),signal:AbortSignal.timeout(8000)});
          if(!response.ok)throw Error(`HTTP ${response.status}`);
          if(!email && !(await response.json()).ok)throw Error('Provider rejected');
          db.prepare("UPDATE notification_jobs SET state='sent', attempts=attempts+1, finished_at=? WHERE id=?").run(Date.now(),job.id);
        }catch{
          const attempts=job.attempts+1;
          db.prepare('UPDATE notification_jobs SET state=?,attempts=?,next_at=?,finished_at=? WHERE id=?').run(attempts>=8?'failed':'pending',attempts,Date.now()+Math.min(3600000,30000*2**(attempts-1)),attempts>=8?Date.now():null,job.id);
          console.warn(JSON.stringify({event:'notification_retry',id:job.id,channel,attempts}));
        }
      }
    }
  }finally{running=false;}
}
export function startNotifications(){
  if(timer)return;
  const tick=()=>drainNotifications().catch(()=>console.error(JSON.stringify({event:'notification_worker_error'})));
  timer=setInterval(tick,15000);timer.unref();tick();
}
