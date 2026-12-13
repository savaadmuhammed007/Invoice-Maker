const REMEMBER_ME_KEY = 'invopilot_remember_me';
const REMEMBERED_EMAIL_KEY = 'invopilot_remembered_email';

function safeGetStorage(kind: 'local' | 'session'): Storage | null {
  try {
    if (typeof window === 'undefined') return null;
    return kind === 'local' ? window.localStorage : window.sessionStorage;
  } catch {
    return null;
  }
}

/** Whether the user chose to persist their session across browser restarts. */
export function getRememberMePreference(): boolean {
  const local = safeGetStorage('local');
  const stored = local?.getItem(REMEMBER_ME_KEY);
  return stored !== 'false';
}

/** Saves whether auth sessions should persist in localStorage or only sessionStorage. */
export function setRememberMePreference(remember: boolean): void {
  const local = safeGetStorage('local');
  local?.setItem(REMEMBER_ME_KEY, remember ? 'true' : 'false');
}

/** Returns the previously remembered sign-in email, if any. */
export function getRememberedEmail(): string {
  if (!getRememberMePreference()) return '';
  const local = safeGetStorage('local');
  return local?.getItem(REMEMBERED_EMAIL_KEY) || '';
}

/** Persists or clears the remembered sign-in email in localStorage. */
export function setRememberedEmail(email: string): void {
  const local = safeGetStorage('local');
  if (!local) return;
  const trimmed = email.trim();
  if (trimmed) {
    local.setItem(REMEMBERED_EMAIL_KEY, trimmed);
  } else {
    local.removeItem(REMEMBERED_EMAIL_KEY);
  }
}

/**
 * Storage adapter for Supabase Auth that routes tokens to localStorage when
 * "Remember me" is enabled, or sessionStorage when it is disabled.
 */
export const authStorage = {
  getItem(key: string): string | null {
    const local = safeGetStorage('local');
    const session = safeGetStorage('session');

    if (getRememberMePreference()) {
      return local?.getItem(key) ?? session?.getItem(key) ?? null;
    }

    return session?.getItem(key) ?? null;
  },

  setItem(key: string, value: string): void {
    const local = safeGetStorage('local');
    const session = safeGetStorage('session');

    if (getRememberMePreference()) {
      local?.setItem(key, value);
      session?.removeItem(key);
    } else {
      session?.setItem(key, value);
      local?.removeItem(key);
    }
  },

  removeItem(key: string): void {
    safeGetStorage('local')?.removeItem(key);
    safeGetStorage('session')?.removeItem(key);
  },
};
