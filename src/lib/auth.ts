const TOKEN_KEY = 'hakatech_auth_token';
const USER_KEY = 'hakatech_user';

export function isAuthenticated(): boolean {
  return !!localStorage.getItem(TOKEN_KEY);
}

export function login(email: string, password: string): boolean {
  if (email === 'admin@hakatech.tn' && password === 'password') {
    localStorage.setItem(TOKEN_KEY, 'mock_jwt_token_' + Date.now());
    localStorage.setItem(USER_KEY, JSON.stringify({
      email: 'admin@hakatech.tn',
      name: 'Admin HakaTech',
      role: 'Manager',
    }));
    return true;
  }
  return false;
}

export function logout(): void {
  localStorage.removeItem(TOKEN_KEY);
  localStorage.removeItem(USER_KEY);
}

export function getUser(): { email: string; name: string; role: string } | null {
  const raw = localStorage.getItem(USER_KEY);
  if (!raw) return null;
  try {
    return JSON.parse(raw);
  } catch {
    return null;
  }
}
