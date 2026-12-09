// @vitest-environment jsdom

import { act, cleanup, renderHook, waitFor } from '@testing-library/react';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import type { ReactNode } from 'react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { useAdminLogin, useChangePassword, useGoogleLogin, useLogin, useLogout, useVerifyRegistration } from './useAuth';
import { adminLogin, changePassword, googleLogin, login, verifyRegistration } from '../api/auth-api';

vi.mock('../api/auth-api', () => ({
  adminLogin: vi.fn(),
  changePassword: vi.fn(),
  googleLogin: vi.fn(),
  login: vi.fn(),
  verifyRegistration: vi.fn(),
  fetchCurrentUser: vi.fn(),
  fetchGoogleConfig: vi.fn(),
}));

afterEach(() => { cleanup(); localStorage.clear(); vi.clearAllMocks(); });

function setup() {
  const client = new QueryClient({ defaultOptions: { queries: { retry: false } } });
  client.setQueryData(['projects'], [{ id: 1, name: 'Previous user private project' }]);
  return { client, wrapper: ({ children }: { children: ReactNode }) =>
    <QueryClientProvider client={client}>{children}</QueryClientProvider> };
}

describe('auth session cache isolation', () => {
  it.each([
    ['login', useLogin, login],
    ['admin login', useAdminLogin, adminLogin],
    ['verify registration', useVerifyRegistration, verifyRegistration],
  ] as const)('clears old user projects when %s succeeds', async (_name, useMutation, api) => {
    const { client, wrapper } = setup();
    const response = { token: 'new-jwt', user: { id: 2, email: 'new@greytest.dev', fullName: 'New User', role: 'USER' as const, tier: 'FREE' as const } };
    vi.mocked(api).mockResolvedValue(response);
    const { result } = renderHook(() => useMutation(), { wrapper });

    await act(async () => {
      await result.current.mutateAsync({ email: 'new@greytest.dev', password: 'correct-password', otp: '123456' } as any);
    });

    await waitFor(() => expect(localStorage.getItem('greytest.token')).toBe('new-jwt'));
    expect(client.getQueryData(['projects'])).toBeUndefined();
    expect(client.getQueryData(['auth', 'me'])).toEqual(response.user);
  });

  it('clears old user projects when google login succeeds', async () => {
    const { client, wrapper } = setup();
    const response = { token: 'google-jwt', user: { id: 3, email: 'user@gmail.com', fullName: 'Google User', role: 'USER' as const, tier: 'FREE' as const } };
    vi.mocked(googleLogin).mockResolvedValue(response);
    const { result } = renderHook(() => useGoogleLogin(), { wrapper });

    await act(async () => {
      await result.current.mutateAsync({ credential: 'google-id-token' });
    });

    await waitFor(() => expect(localStorage.getItem('greytest.token')).toBe('google-jwt'));
    expect(client.getQueryData(['projects'])).toBeUndefined();
    expect(client.getQueryData(['auth', 'me'])).toEqual(response.user);
  });

  it('updates stored token when changePassword returns a refreshed token', async () => {
    const { wrapper } = setup();
    localStorage.setItem('greytest.token', 'old-jwt');
    vi.mocked(changePassword).mockResolvedValue({ message: 'Đổi mật khẩu thành công', token: 'refreshed-jwt' });
    const { result } = renderHook(() => useChangePassword(), { wrapper });

    await act(async () => {
      await result.current.mutateAsync({
        currentPassword: 'old-password',
        newPassword: 'new-password-123',
        confirmPassword: 'new-password-123',
      });
    });

    expect(localStorage.getItem('greytest.token')).toBe('refreshed-jwt');
  });

  it('clears all user data when logging out', () => {
    const { client, wrapper } = setup();
    localStorage.setItem('greytest.token', 'old-jwt');
    client.setQueryData(['auth', 'me'], { id: 1 });
    const { result } = renderHook(useLogout, { wrapper });

    act(() => result.current());

    expect(localStorage.getItem('greytest.token')).toBeNull();
    expect(client.getQueryCache().getAll()).toHaveLength(0);
  });
});
