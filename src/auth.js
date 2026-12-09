// Demo admin accounts stored in the browser (localStorage).
// This is NOT real security. Real admin accounts need a backend and a database.

// People must enter this code to register as admin. Change it to your own.
export const ADMIN_CODE = 'FLOOD-ADMIN-2026';

const ADMINS_KEY = 'floodlog_admins';
const SESSION_KEY = 'floodlog_admin_session';

function readAdmins() {
  try {
    return JSON.parse(localStorage.getItem(ADMINS_KEY)) || [];
  } catch {
    return [];
  }
}

// Passwords are never saved as plain text
async function hashPassword(username, password) {
  const data = new TextEncoder().encode(`${username.toLowerCase()}:${password}`);
  const buffer = await crypto.subtle.digest('SHA-256', data);
  return Array.from(new Uint8Array(buffer))
    .map((b) => b.toString(16).padStart(2, '0'))
    .join('');
}

export async function registerAdmin({ name, username, password, code }) {
  if (code !== ADMIN_CODE) return { ok: false, error: 'The admin code is incorrect.' };

  const admins = readAdmins();
  if (admins.some((a) => a.username.toLowerCase() === username.toLowerCase())) {
    return { ok: false, error: 'That username is already taken.' };
  }

  const passwordHash = await hashPassword(username, password);
  admins.push({ name, username, passwordHash });
  localStorage.setItem(ADMINS_KEY, JSON.stringify(admins));
  return { ok: true };
}

export async function loginAdmin(username, password) {
  const admin = readAdmins().find((a) => a.username.toLowerCase() === username.toLowerCase());
  const passwordHash = await hashPassword(username, password);

  if (!admin || admin.passwordHash !== passwordHash) {
    return { ok: false, error: 'Wrong username or password. Try again.' };
  }
  sessionStorage.setItem(SESSION_KEY, JSON.stringify({ name: admin.name, username: admin.username }));
  return { ok: true };
}

export function getSession() {
  try {
    return JSON.parse(sessionStorage.getItem(SESSION_KEY));
  } catch {
    return null;
  }
}

export function logoutAdmin() {
  sessionStorage.removeItem(SESSION_KEY);
}