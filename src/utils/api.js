// fetch() wrapper for admin requests: adds the login token and handles expiry.

export const TOKEN_KEY = 'lutwama_admin_token';
export const USER_KEY = 'lutwama_admin_user';

export function authFetch(url, options = {}) {
  let token = '';
  try {
    token = localStorage.getItem(TOKEN_KEY) || '';
  } catch {
    /* storage unavailable */
  }

  const headers = new Headers(options.headers || {});
  if (token) headers.set('Authorization', `Bearer ${token}`);
  // Do not set Content-Type for FormData: the browser adds the correct boundary.

  return fetch(url, { ...options, headers }).then((res) => {
    if (res.status === 401) {
      // Token missing, forged or expired: log out.
      try {
        localStorage.removeItem(TOKEN_KEY);
        localStorage.removeItem(USER_KEY);
      } catch {
        /* ignore */
      }
      window.dispatchEvent(new Event('admin-unauthorized'));
    }
    return res;
  });
}
