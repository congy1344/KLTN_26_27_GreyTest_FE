// @vitest-environment jsdom

import '@testing-library/jest-dom/vitest';
import { cleanup, render, screen } from '@testing-library/react';
import { MemoryRouter, Route, Routes } from 'react-router-dom';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { RequireAdmin } from '../../App';
import { LanguageProvider } from '../../shared/i18n/language';
import { ThemeProvider } from '../../shared/theme/theme';

const auth = vi.hoisted(() => ({
  role: 'USER' as 'USER' | 'ADMIN' | null,
  isLoading: false,
}));
vi.mock('../auth/hooks/useAuth', () => ({
  useCurrentUser: () => ({
    data: auth.role ? { id: 1, email: 'user@test.dev', fullName: 'User', role: auth.role } : undefined,
    isLoading: auth.isLoading,
  }),
}));

afterEach(() => {
  cleanup();
  localStorage.clear();
  auth.role = 'USER';
  auth.isLoading = false;
});

function renderRoute(withToken = true) {
  if (withToken) localStorage.setItem('greytest.token', 'token');
  return render(
    <ThemeProvider>
      <LanguageProvider>
        <MemoryRouter initialEntries={['/admin']}>
          <Routes>
            <Route path="/admin" element={<RequireAdmin><div>Admin content</div></RequireAdmin>} />
            <Route path="/admin/login" element={<div>Admin login</div>} />
          </Routes>
        </MemoryRouter>
      </LanguageProvider>
    </ThemeProvider>
  );
}

describe('RequireAdmin', () => {
  it('redirects unauthenticated visitors to the admin login page', () => {
    renderRoute(false);
    expect(screen.getByText('Admin login')).toBeInTheDocument();
  });

  it('shows 403 Forbidden page for authenticated non-admin users', () => {
    renderRoute(true);
    expect(screen.getByText('HTTP 403')).toBeInTheDocument();
    expect(screen.getByRole('heading', { name: 'Không có quyền truy cập' })).toBeInTheDocument();
    expect(screen.queryByText('Admin content')).not.toBeInTheDocument();
  });

  it('allows users with ADMIN role', () => {
    auth.role = 'ADMIN';
    renderRoute(true);
    expect(screen.getByText('Admin content')).toBeInTheDocument();
  });

  it('shows loading indicator while auth state resolves without exposing admin content', () => {
    auth.role = null;
    auth.isLoading = true;
    renderRoute(true);
    expect(screen.getByText(/Đang kiểm tra quyền quản trị/i)).toBeInTheDocument();
    expect(screen.queryByText('Admin content')).not.toBeInTheDocument();
    expect(screen.queryByText('HTTP 403')).not.toBeInTheDocument();
  });

  it('redirects to admin login when token exists but user profile fails to resolve', () => {
    auth.role = null;
    auth.isLoading = false;
    renderRoute(true);
    expect(screen.getByText('Admin login')).toBeInTheDocument();
    expect(screen.queryByText('Admin content')).not.toBeInTheDocument();
  });
});
