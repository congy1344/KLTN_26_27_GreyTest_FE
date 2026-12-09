// @vitest-environment jsdom
import '@testing-library/jest-dom/vitest';
import { cleanup, render, screen, within } from '@testing-library/react';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { MemoryRouter } from 'react-router-dom';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { SettingsPage } from './SettingsPage';
import { ProfilePage } from './ProfilePage';
import { UpgradeToProModal } from '../../../shared/components/UpgradeToProModal';
import type { UserQuota } from '../types';

const state = vi.hoisted(() => ({ quota: undefined as UserQuota | undefined, language: 'vi' }));
vi.mock('../hooks/useAuth', () => ({
  useCurrentUser: () => ({ data: { id: 1, email: 'pro@example.com', fullName: 'User', role: 'USER', tier: 'PRO' } }),
  useUserQuota: () => ({ data: state.quota }),
  useCancelSubscription: () => ({ isPending: false, isError: false, isSuccess: false, reset: vi.fn(), mutate: vi.fn() }),
  useUpdateProfile: () => ({ isPending: false, error: null, reset: vi.fn(), mutate: vi.fn() }),
  useChangePassword: () => ({ isPending: false, isError: false, isSuccess: false, error: null, reset: vi.fn(), mutate: vi.fn() }),
}));
vi.mock('../../../shared/components/AppShell', () => ({ AppShell: ({ children }: { children: React.ReactNode }) => <main>{children}</main> }));
vi.mock('../../../shared/i18n/language', () => ({
  useLanguage: () => ({ t: (vi: string, en: string) => state.language === 'vi' ? vi : en, language: state.language, setLanguage: vi.fn() }),
}));
vi.mock('../../../shared/theme/theme', () => ({ useTheme: () => ({ theme: 'light', toggleTheme: vi.fn() }) }));
vi.mock('../../payment/components/PaymentHistory', () => ({ PaymentHistory: () => null }));
vi.mock('../../payment/api/payment-api', () => ({ fetchPublicTierPackages: async () => [] }));

let client: QueryClient;
beforeEach(() => {
  client = new QueryClient({ defaultOptions: { queries: { retry: false, staleTime: Infinity } } });
  client.setQueryData(['public-tier-packages'], []);
  state.language = 'vi';
  state.quota = { tier: 'PRO', used: 2020, limit: null, remaining: null, periodStart: '', resetDate: '', exceeded: false };
});
afterEach(() => { cleanup(); client.clear(); });

function showSettingsSubscription() {
  render(
    <QueryClientProvider client={client}>
      <MemoryRouter initialEntries={['/settings?tab=subscription']}>
        <SettingsPage />
      </MemoryRouter>
    </QueryClientProvider>
  );
  const heading = screen.getByRole('heading', { name: /Hạn mức sử dụng|Usage quota/ });
  return heading.closest('.rounded-base') as HTMLElement;
}

describe('Settings quota display', () => {
  it.each(['vi', 'en'])('shows usage and unlimited status without remaining or percentage (%s)', (language) => {
    state.language = language;
    const quota = showSettingsSubscription();
    expect(quota).toHaveTextContent(language === 'vi' ? 'Đã dùng 2020 lượt' : 'Used 2020 credits');
    expect(within(quota).getByText(language === 'vi' ? 'Không giới hạn' : 'Unlimited')).toBeVisible();
    expect(quota).not.toHaveTextContent(/Còn lại|Remaining|%|\//);
    expect(quota.querySelector('[style*="width"]')).not.toBeInTheDocument();
  });

  it.each([17, 0, null])('keeps finite limits and prefers API remaining (%s)', (remaining) => {
    state.quota = { ...state.quota!, used: 30, limit: 100, remaining };
    const quota = showSettingsSubscription();
    expect(quota).toHaveTextContent('30 / 100 lượt');
    expect(within(quota).getByText('30%')).toBeVisible();
    expect(quota).toHaveTextContent(`Còn lại: ${remaining ?? 70} lượt`);
    expect(quota.querySelector('[style*="width: 30%"]')).toBeInTheDocument();
  });
});

it('does not render duplicate quota progress card on ProfilePage', () => {
  state.quota = { tier: 'PRO', used: 30, limit: 100, remaining: 70, periodStart: '2026-10-01', resetDate: '2026-11-01', exceeded: false };
  render(
    <QueryClientProvider client={client}>
      <MemoryRouter initialEntries={['/profile']}>
        <ProfilePage />
      </MemoryRouter>
    </QueryClientProvider>
  );
  expect(screen.queryByRole('heading', { name: /Hạn mức sử dụng|Usage quota|Hạn mức gọi AI|AI quota/ })).not.toBeInTheDocument();
  expect(screen.queryByText(/Còn lại:|Remaining:/)).not.toBeInTheDocument();
  expect(screen.queryByText(/Đã sử dụng:|Used:/)).not.toBeInTheDocument();
  expect(screen.getByRole('link', { name: /Quản lý gói & Hạn mức|Manage Plan & Quota/i })).toHaveAttribute('href', '/settings?tab=subscription');
});

it('stacks theme and language groups, retaining two choices side by side in each', () => {
  render(<QueryClientProvider client={client}><MemoryRouter><SettingsPage /></MemoryRouter></QueryClientProvider>);
  expect(screen.queryByRole('heading', { name: 'Hạn mức sử dụng' })).not.toBeInTheDocument();
  const theme = screen.getByText('Chế độ giao diện').parentElement!;
  const language = screen.getByText('Ngôn ngữ hiển thị').parentElement!;
  expect(theme.parentElement).toBe(language.parentElement);
  expect(theme.parentElement).toHaveClass('grid-cols-1');
  expect(theme.parentElement).not.toHaveClass('sm:grid-cols-2');
  expect(screen.getByTestId('theme-light-btn').parentElement).toHaveClass('grid-cols-2');
  expect(screen.getByTestId('lang-vi-btn').parentElement).toHaveClass('grid-cols-2');
});

it('also handles unlimited quota in the upgrade modal outside admin', () => {
  render(<QueryClientProvider client={client}><UpgradeToProModal open /></QueryClientProvider>);
  const dialog = screen.getByRole('dialog');
  expect(dialog).toHaveTextContent('Đã dùng 2020 lượt');
  expect(within(dialog).getByText('Không giới hạn')).toBeVisible();
  expect(dialog).not.toHaveTextContent('Lượt AI còn lại:');
});
