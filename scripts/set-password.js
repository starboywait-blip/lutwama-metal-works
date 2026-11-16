// Reset or change an admin password from the command line.
//   npm run set-password
// Works even if you have forgotten the old password. Run it on the server.
import readline from 'readline';
import db from '../server/db.js';
import { hashPassword } from '../server/auth.js';

const rl = readline.createInterface({ input: process.stdin, output: process.stdout });
const ask = (q) => new Promise((resolve) => rl.question(q, resolve));

const username = (await ask('Admin username [admin]: ')).trim() || 'admin';
const user = db.prepare('SELECT id FROM admin_users WHERE username = ?').get(username);
if (!user) {
  console.error(`No admin named "${username}".`);
  rl.close();
  process.exit(1);
}

const password = await ask('New password (10+ characters): ');
rl.close();
if (password.length < 10 || password.length > 128) {
  console.error('Password must be 10 to 128 characters. Nothing changed.');
  process.exit(1);
}

db.prepare('UPDATE admin_users SET password = ? WHERE id = ?').run(hashPassword(password), user.id);
console.log(`Password updated for "${username}".`);
