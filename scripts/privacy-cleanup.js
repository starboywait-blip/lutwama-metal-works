// Explicit, scoped maintenance. No deletion of orders, quotes or enquiries.
import db from '../server/db.js';
const apply=process.argv.includes('--apply');
const daysArg=process.argv.find(a=>a.startsWith('--days='));
const days=daysArg?Number(daysArg.slice(7)):90;
if(!Number.isInteger(days)||days<1||days>400)throw Error('Choose --days=1..400 after owner approval.');
const cutoff=new Date(Date.now()-days*86400000).toISOString().slice(0,10);
const now=Date.now();const oldJobs=now-days*86400000;
const visits=db.prepare('SELECT COUNT(*) AS n FROM visits WHERE day<?').get(cutoff).n;
const sessions=db.prepare('SELECT COUNT(*) AS n FROM admin_sessions WHERE expires_at<=?').get(now).n;
const sent=db.prepare("SELECT COUNT(*) AS n FROM notification_jobs WHERE state='sent' AND finished_at<?").get(oldJobs).n;
console.log(JSON.stringify({mode:apply?'apply':'preview',visits,sessions,sent,days}));
if(apply)db.transaction(()=>{db.prepare('DELETE FROM visits WHERE day<?').run(cutoff);db.prepare('DELETE FROM admin_sessions WHERE expires_at<=?').run(now);db.prepare("DELETE FROM notification_jobs WHERE state='sent' AND finished_at<?").run(oldJobs);})();
db.close();
