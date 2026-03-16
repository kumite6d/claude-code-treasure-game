const TOKEN_KEY = 'treasure_token';
const EMAIL_KEY = 'treasure_email';

export function getToken() { return localStorage.getItem(TOKEN_KEY); }
export function getEmail() { return localStorage.getItem(EMAIL_KEY); }
export function isAuthenticated() { return !!getToken(); }

export function setAuth(token: string, email: string) {
  localStorage.setItem(TOKEN_KEY, token);
  localStorage.setItem(EMAIL_KEY, email);
}

export function clearAuth() {
  localStorage.removeItem(TOKEN_KEY);
  localStorage.removeItem(EMAIL_KEY);
}
