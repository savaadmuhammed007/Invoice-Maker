import { describe, it, expect, beforeEach, vi } from 'vitest';
import { render, screen, fireEvent } from '@testing-library/react';
import { MemoryRouter, Route, Routes } from 'react-router-dom';
import { ThemeProvider } from 'next-themes';
import { TooltipProvider } from '@/components/ui/tooltip';

if (typeof globalThis.ResizeObserver === 'undefined') {
  globalThis.ResizeObserver = class ResizeObserver {
    observe() { }
    unobserve() { }
    disconnect() { }
  };
}
import {
  authStorage,
  getRememberedEmail,
  getRememberMePreference,
  setRememberedEmail,
  setRememberMePreference,
} from '@/lib/authStorage';

const mockSignIn = vi.fn().mockResolvedValue({ data: {}, error: null });
const mockSignUp = vi.fn().mockResolvedValue({ data: {}, error: null });
const mockSignInWithGoogle = vi.fn().mockResolvedValue({ error: null });
const mockAuthState = {
  user: null as { id: string; email: string } | null,
  loading: false,
};

vi.mock('@/hooks/useAuth', () => ({
  useAuth: () => ({
    user: mockAuthState.user,
    session: mockAuthState.user ? { access_token: 'tok' } : null,
    loading: mockAuthState.loading,
    signIn: mockSignIn,
    signUp: mockSignUp,
    signInWithGoogle: mockSignInWithGoogle,
  }),
}));

import Auth from '@/pages/Auth';
import Landing from '@/pages/Landing';

describe('authStorage and Remember Me helpers', () => {
  beforeEach(() => {
    localStorage.clear();
    sessionStorage.clear();
  });

  it('stores auth session in localStorage when Remember Me is enabled', () => {
    setRememberMePreference(true);
    authStorage.setItem('sb-test-token', 'persist-me');

    expect(localStorage.getItem('sb-test-token')).toBe('persist-me');
    expect(sessionStorage.getItem('sb-test-token')).toBeNull();
    expect(authStorage.getItem('sb-test-token')).toBe('persist-me');
  });

  it('stores auth session in sessionStorage only when Remember Me is disabled', () => {
    localStorage.setItem('sb-test-token', 'stale-local');
    setRememberMePreference(false);
    authStorage.setItem('sb-test-token', 'session-only');

    expect(sessionStorage.getItem('sb-test-token')).toBe('session-only');
    expect(localStorage.getItem('sb-test-token')).toBeNull();
    expect(authStorage.getItem('sb-test-token')).toBe('session-only');

    authStorage.removeItem('sb-test-token');
    expect(sessionStorage.getItem('sb-test-token')).toBeNull();
  });

  it('remembers sign-in email only when Remember Me is enabled', () => {
    setRememberMePreference(true);
    setRememberedEmail('owner@acme.com');
    expect(getRememberMePreference()).toBe(true);
    expect(getRememberedEmail()).toBe('owner@acme.com');

    setRememberMePreference(false);
    expect(getRememberMePreference()).toBe(false);
    expect(getRememberedEmail()).toBe('');
  });
});

describe('Auth page Remember Me and session remembering', () => {
  beforeEach(() => {
    localStorage.clear();
    sessionStorage.clear();
    mockSignIn.mockClear();
    mockSignInWithGoogle.mockClear();
    mockAuthState.user = null;
    mockAuthState.loading = false;
  });

  it('pre-fills remembered email and passes rememberMe state to signIn', () => {
    setRememberMePreference(true);
    setRememberedEmail('saved@company.com');

    render(
      <MemoryRouter initialEntries={['/auth']}>
        <Routes>
          <Route path="/auth" element={<Auth />} />
          <Route path="/dashboard" element={<div>Dashboard Page</div>} />
        </Routes>
      </MemoryRouter>
    );

    const emailInput = screen.getByLabelText(/Email/i) as HTMLInputElement;
    expect(emailInput.value).toBe('saved@company.com');
    expect(screen.getByText('Stays signed in')).toBeInTheDocument();

    const rememberCheckbox = screen.getByRole('checkbox', { name: /Remember me/i });
    expect(rememberCheckbox).toBeChecked();

    fireEvent.click(rememberCheckbox);
    expect(rememberCheckbox).not.toBeChecked();
    expect(screen.getByText('This session only')).toBeInTheDocument();

    fireEvent.change(screen.getByLabelText(/Password/i), {
      target: { value: 'secret123' },
    });
    fireEvent.click(screen.getByRole('button', { name: /Sign In/i }));

    expect(mockSignIn).toHaveBeenCalledWith('saved@company.com', 'secret123', false);
    expect(screen.queryByRole('button', { name: /Continue with Google/i })).not.toBeInTheDocument();
  });

  it('redirects to dashboard automatically when an active session is already remembered', () => {
    mockAuthState.user = { id: 'u1', email: 'user@company.com' };

    render(
      <MemoryRouter initialEntries={['/auth']}>
        <Routes>
          <Route path="/auth" element={<Auth />} />
          <Route path="/dashboard" element={<div>Dashboard Page</div>} />
        </Routes>
      </MemoryRouter>
    );

    expect(screen.getByText('Dashboard Page')).toBeInTheDocument();
  });

  it('redirects root landing route to dashboard when session is active', () => {
    mockAuthState.user = { id: 'u1', email: 'user@company.com' };

    render(
      <ThemeProvider attribute="class" defaultTheme="light">
        <TooltipProvider>
          <MemoryRouter initialEntries={['/']}>
            <Routes>
              <Route path="/" element={<Landing />} />
              <Route path="/dashboard" element={<div>Dashboard Page</div>} />
            </Routes>
          </MemoryRouter>
        </TooltipProvider>
      </ThemeProvider>
    );

    expect(screen.getByText('Dashboard Page')).toBeInTheDocument();
  });
});
