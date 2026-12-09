// @vitest-environment jsdom

import '@testing-library/jest-dom/vitest';
import { cleanup, fireEvent, render, screen, within } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { MemoryRouter } from 'react-router-dom';
import { ProfilePage } from './ProfilePage';
import * as authHooks from '../hooks/useAuth';
import { ThemeProvider } from '../../../shared/theme/theme';
import { LanguageProvider } from '../../../shared/i18n/language';

const changePasswordMutationMock = vi.hoisted(() => ({
  isPending: false,
  isError: false,
  isSuccess: false,
  error: null as any,
  reset: vi.fn(),
  mutate: vi.fn(),
}));

const updateProfileMutationMock = vi.hoisted(() => ({
  isPending: false,
  error: null as any,
  reset: vi.fn(),
  mutate: vi.fn(),
}));

vi.mock('../hooks/useAuth', () => ({
  useCurrentUser: vi.fn(() => ({ data: undefined, isLoading: false })),
  useUserQuota: vi.fn(() => ({ data: undefined, isLoading: false })),
  useLogout: vi.fn(() => vi.fn()),
  useCancelSubscription: vi.fn(() => ({ isPending: false, isError: false, isSuccess: false, reset: vi.fn(), mutate: vi.fn() })),
  useChangePassword: vi.fn(() => changePasswordMutationMock),
  useUpdateProfile: vi.fn(() => updateProfileMutationMock),
}));

function renderProfilePage(queryClient: QueryClient) {
  return render(
    <QueryClientProvider client={queryClient}>
      <ThemeProvider>
        <LanguageProvider>
          <MemoryRouter initialEntries={['/profile']}>
            <ProfilePage />
          </MemoryRouter>
        </LanguageProvider>
      </ThemeProvider>
    </QueryClientProvider>
  );
}

describe('ProfilePage', () => {
  let queryClient: QueryClient;

  beforeEach(() => {
    window.matchMedia = vi.fn().mockImplementation((query) => ({
      matches: false,
      media: query,
      onchange: null,
      addListener: vi.fn(),
      removeListener: vi.fn(),
      addEventListener: vi.fn(),
      removeEventListener: vi.fn(),
      dispatchEvent: vi.fn(),
    }));

    queryClient = new QueryClient({ defaultOptions: { queries: { retry: false } } });
    vi.clearAllMocks();
    vi.mocked(authHooks.useUserQuota).mockReturnValue({ data: undefined, isLoading: false } as any);
  });

  afterEach(() => {
    cleanup();
    queryClient.clear();
  });

  it('renders identity header without duplicate role text, tier badge, and link to subscription settings', () => {
    vi.mocked(authHooks.useCurrentUser).mockReturnValue({
      data: {
        id: 1,
        email: 'chuti@example.com',
        fullName: 'Nguyen ChuTi_Store Tien',
        phoneNumber: '0912345678',
        gender: 'MALE',
        dateOfBirth: '2002-05-15',
        role: 'USER',
        tier: 'FREE',
      },
      isLoading: false,
    } as any);

    const { rerender } = renderProfilePage(queryClient);

    expect(screen.getByRole('heading', { level: 1, name: 'Hồ sơ cá nhân' })).toBeInTheDocument();
    expect(screen.getByText('Tài khoản FREE')).toBeInTheDocument();

    const subscriptionLink = screen.getByRole('link', { name: /Quản lý gói & Hạn mức/i });
    expect(subscriptionLink).toHaveAttribute('href', '/settings?tab=subscription');

    const profileSection = screen.getByTestId('edit-profile-section');
    expect(within(profileSection).getByText('Nguyen ChuTi_Store Tien')).toBeInTheDocument();
    expect(within(profileSection).getByText('chuti@example.com')).toBeInTheDocument();
    expect(within(profileSection).getByText('0912345678')).toBeInTheDocument();
    expect(within(profileSection).getByText('15/05/2002')).toBeInTheDocument();

    // Chỉ có 1 Tag vai trò, không lặp lại text "Thành viên"
    expect(within(profileSection).getByText('Người dùng')).toBeInTheDocument();
    expect(within(profileSection).queryByText('Thành viên')).not.toBeInTheDocument();

    // Với tài khoản ADMIN, "Quản trị viên" chỉ xuất hiện 1 lần ở Tag vai trò cạnh tên
    vi.mocked(authHooks.useCurrentUser).mockReturnValue({
      data: {
        id: 2,
        email: 'admin@example.com',
        fullName: 'Admin User',
        role: 'ADMIN',
        tier: 'PRO',
      },
      isLoading: false,
    } as any);

    rerender(
      <QueryClientProvider client={queryClient}>
        <ThemeProvider>
          <LanguageProvider>
            <MemoryRouter initialEntries={['/profile']}>
              <ProfilePage />
            </MemoryRouter>
          </LanguageProvider>
        </ThemeProvider>
      </QueryClientProvider>
    );

    expect(screen.getByText('Tài khoản PRO')).toBeInTheDocument();
    expect(within(screen.getByTestId('edit-profile-section')).getAllByText('Quản trị viên')).toHaveLength(1);
  });

  it('does not render duplicated quota progress, tier pricing cards, upgrade modal button, or payment history', () => {
    vi.mocked(authHooks.useCurrentUser).mockReturnValue({
      data: {
        id: 1,
        email: 'chuti@example.com',
        fullName: 'Nguyen ChuTi_Store Tien',
        role: 'USER',
        tier: 'FREE',
      },
      isLoading: false,
    } as any);

    vi.mocked(authHooks.useUserQuota).mockReturnValue({
      data: {
        tier: 'FREE',
        limit: 100,
        used: 25,
        remaining: 75,
        periodStart: '2026-10-01',
        resetDate: '2026-11-01',
        exceeded: false,
      },
      isLoading: false,
    } as any);

    queryClient.setQueryData(['public-tier-packages'], [
      { code: 'FREE', name: 'Gói Miễn Phí (FREE)', price: 0, cycle: 'MONTHLY', quotaLimit: 100, batchConcurrency: 2, features: [], description: '', active: true },
      { code: 'PLUS', name: 'Gói Tiêu Chuẩn (PLUS)', price: 10000, cycle: 'WEEKLY', quotaLimit: 200, batchConcurrency: 3, features: [], description: '', active: true },
      { code: 'PRO', name: 'Gói Chuyên Nghiệp (PRO)', price: 20000, cycle: 'MONTHLY', quotaLimit: 300, batchConcurrency: 4, features: [], description: '', active: true },
    ]);

    const { container } = renderProfilePage(queryClient);
    const main = screen.getByRole('main');

    expect(within(main).queryByRole('heading', { name: /Hạn mức sử dụng|Hạn mức gọi AI/i })).not.toBeInTheDocument();
    expect(within(main).queryByText(/Còn lại:/i)).not.toBeInTheDocument();
    expect(within(main).queryByText(/Đã sử dụng:/i)).not.toBeInTheDocument();
    expect(within(main).queryByText(/Các gói dịch vụ GreyTest/i)).not.toBeInTheDocument();
    expect(container.querySelector('[data-tier]')).not.toBeInTheDocument();
    expect(within(main).queryByRole('button', { name: /Nâng cấp/i })).not.toBeInTheDocument();
    expect(within(main).queryByRole('heading', { name: /Lịch sử thanh toán/i })).not.toBeInTheDocument();
    expect(within(main).queryByRole('button', { name: /Hủy gói/i })).not.toBeInTheDocument();
  });

  it('allows editing user full name and saves changes via useUpdateProfile', () => {
    vi.mocked(authHooks.useCurrentUser).mockReturnValue({
      data: {
        id: 1,
        email: 'khaitien600@gmail.com',
        fullName: 'Khai Tien Nguyen',
        role: 'USER',
        tier: 'PRO',
      },
      isLoading: false,
    } as any);

    renderProfilePage(queryClient);

    const nameInput = screen.getByLabelText('Họ và tên');
    expect(nameInput).toHaveValue('Khai Tien Nguyen');

    fireEvent.change(nameInput, { target: { value: 'Nguyen Van Khai Tien' } });
    expect(nameInput).toHaveValue('Nguyen Van Khai Tien');

    const saveBtn = screen.getByTestId('save-profile-btn');
    expect(saveBtn).not.toBeDisabled();

    fireEvent.click(saveBtn);
    expect(updateProfileMutationMock.mutate).toHaveBeenCalledWith(
      expect.objectContaining({ fullName: 'Nguyen Van Khai Tien' }),
      expect.any(Object)
    );
  });

  it('allows editing additional profile fields (phone, gender, dateOfBirth) and saves changes', () => {
    vi.mocked(authHooks.useCurrentUser).mockReturnValue({
      data: {
        id: 1,
        email: 'khaitien600@gmail.com',
        fullName: 'Khai Tien Nguyen',
        role: 'USER',
        tier: 'PRO',
      },
      isLoading: false,
    } as any);

    renderProfilePage(queryClient);

    const phoneInput = screen.getByLabelText('Số điện thoại');
    const genderSelect = screen.getByLabelText('Giới tính');
    const dobInput = screen.getByLabelText('Ngày sinh');

    fireEvent.change(phoneInput, { target: { value: '0912345678' } });
    fireEvent.click(genderSelect);
    fireEvent.click(screen.getByRole('option', { name: 'Nam' }));
    fireEvent.change(dobInput, { target: { value: '2002-05-15' } });

    const saveBtn = screen.getByTestId('save-profile-btn');
    expect(saveBtn).not.toBeDisabled();

    fireEvent.click(saveBtn);
    expect(updateProfileMutationMock.mutate).toHaveBeenCalledWith(
      expect.objectContaining({
        fullName: 'Khai Tien Nguyen',
        phoneNumber: '0912345678',
        gender: 'MALE',
        dateOfBirth: '2002-05-15',
      }),
      expect.any(Object)
    );
  });

  it('preserves dirty non-fullName field edits across background user refetch and resets dirty state on save', () => {
    const initialUser = {
      id: 1,
      email: 'khaitien600@gmail.com',
      fullName: 'Khai Tien Nguyen',
      phoneNumber: '0900000001',
      gender: 'MALE',
      dateOfBirth: '2000-01-01',
      role: 'USER',
      tier: 'FREE',
    };

    vi.mocked(authHooks.useCurrentUser).mockReturnValue({
      data: initialUser,
      isLoading: false,
    } as any);

    const { rerender } = renderProfilePage(queryClient);

    // Người dùng chỉ sửa các trường không phải fullName
    fireEvent.change(screen.getByLabelText('Số điện thoại'), { target: { value: '0912345678' } });
    fireEvent.click(screen.getByLabelText('Giới tính'));
    fireEvent.click(screen.getByRole('option', { name: 'Nữ' }));
    fireEvent.change(screen.getByLabelText('Ngày sinh'), { target: { value: '2001-02-03' } });

    // Giả lập React Query background refetch trả về reference user mới với dữ liệu cũ trên server
    vi.mocked(authHooks.useCurrentUser).mockReturnValue({
      data: { ...initialUser },
      isLoading: false,
    } as any);

    rerender(
      <QueryClientProvider client={queryClient}>
        <ThemeProvider>
          <LanguageProvider>
            <MemoryRouter initialEntries={['/profile']}>
              <ProfilePage />
            </MemoryRouter>
          </LanguageProvider>
        </ThemeProvider>
      </QueryClientProvider>
    );

    expect(screen.getByLabelText('Số điện thoại')).toHaveValue('0912345678');
    expect(screen.getByLabelText('Ngày sinh')).toHaveValue('2001-02-03');

    // Submit thành công -> onSuccess đồng bộ lại và xóa trạng thái dirty
    updateProfileMutationMock.mutate.mockImplementationOnce((payload, options) => {
      options?.onSuccess?.({ ...initialUser, ...payload });
    });

    fireEvent.click(screen.getByTestId('save-profile-btn'));
    expect(updateProfileMutationMock.mutate).toHaveBeenCalledWith(
      {
        fullName: 'Khai Tien Nguyen',
        phoneNumber: '0912345678',
        gender: 'FEMALE',
        dateOfBirth: '2001-02-03',
      },
      expect.any(Object)
    );
    expect(screen.getByRole('status')).toHaveTextContent('Cập nhật thông tin cá nhân thành công!');
  });

  it('renders independent security section below save-profile-btn, validates live regex, and submits new password', () => {
    vi.mocked(authHooks.useCurrentUser).mockReturnValue({
      data: {
        id: 1,
        email: 'user@gmail.com',
        fullName: 'Nguyen Van A',
        role: 'USER',
        tier: 'FREE',
      },
      isLoading: false,
    } as any);

    renderProfilePage(queryClient);

    const editSection = screen.getByTestId('edit-profile-section');
    const securitySection = screen.getByTestId('security-section');
    const saveBtn = screen.getByTestId('save-profile-btn');
    const toggleBtn = screen.getByTestId('toggle-change-password-btn');

    expect(editSection).toContainElement(saveBtn);
    expect(securitySection).toContainElement(toggleBtn);
    expect(editSection).not.toContainElement(toggleBtn);
    expect(Boolean(saveBtn.compareDocumentPosition(securitySection) & Node.DOCUMENT_POSITION_FOLLOWING)).toBe(true);

    fireEvent.click(toggleBtn);
    const form = screen.getByTestId('change-password-form');
    expect(securitySection).toContainElement(form);
    expect(editSection).not.toContainElement(form);
    expect(Boolean(saveBtn.compareDocumentPosition(form) & Node.DOCUMENT_POSITION_FOLLOWING)).toBe(true);

    const currentPwdInput = screen.getByLabelText('Mật khẩu hiện tại');
    const newPwdInput = screen.getByLabelText('Mật khẩu mới');
    const confirmPwdInput = screen.getByLabelText('Xác nhận mật khẩu mới');

    fireEvent.change(currentPwdInput, { target: { value: 'OldPass123' } });
    fireEvent.change(newPwdInput, { target: { value: 'bad pass' } });
    expect(screen.getByTestId('new-password-error')).toHaveTextContent(/không được chứa khoảng trắng/i);

    fireEvent.change(newPwdInput, { target: { value: 'NewPass456' } });
    fireEvent.change(confirmPwdInput, { target: { value: 'Mismatch456' } });
    expect(screen.getByTestId('confirm-password-error')).toHaveTextContent(/không khớp/i);

    fireEvent.change(confirmPwdInput, { target: { value: 'NewPass456' } });
    fireEvent.submit(form);

    expect(changePasswordMutationMock.mutate).toHaveBeenCalledWith(
      {
        currentPassword: 'OldPass123',
        newPassword: 'NewPass456',
        confirmPassword: 'NewPass456',
      },
      expect.any(Object)
    );
  });

  it('scrolls to change-password form and focuses current password input when clicking Đổi mật khẩu', () => {
    vi.mocked(authHooks.useCurrentUser).mockReturnValue({
      data: {
        id: 1,
        email: 'user@gmail.com',
        fullName: 'Nguyen Van A',
        role: 'USER',
        tier: 'FREE',
      },
      isLoading: false,
    } as any);

    const originalDescriptor = Object.getOwnPropertyDescriptor(Element.prototype, 'scrollIntoView');
    const scrollIntoViewMock = vi.fn();
    Object.defineProperty(Element.prototype, 'scrollIntoView', {
      value: scrollIntoViewMock,
      configurable: true,
      writable: true,
    });

    try {
      renderProfilePage(queryClient);

      expect(screen.queryByTestId('change-password-form')).not.toBeInTheDocument();

      const toggleBtn = screen.getByTestId('toggle-change-password-btn');
      const saveBtn = screen.getByTestId('save-profile-btn');
      expect(Boolean(saveBtn.compareDocumentPosition(toggleBtn) & Node.DOCUMENT_POSITION_FOLLOWING)).toBe(true);

      fireEvent.click(toggleBtn);

      const form = screen.getByTestId('change-password-form');
      expect(form).toBeInTheDocument();
      expect(Boolean(saveBtn.compareDocumentPosition(form) & Node.DOCUMENT_POSITION_FOLLOWING)).toBe(true);
      expect(Boolean(toggleBtn.compareDocumentPosition(form) & Node.DOCUMENT_POSITION_FOLLOWING)).toBe(true);
      expect(scrollIntoViewMock).toHaveBeenCalledWith({ behavior: 'smooth', block: 'center' });
      expect(screen.getByLabelText('Mật khẩu hiện tại')).toHaveFocus();
    } finally {
      if (originalDescriptor) {
        Object.defineProperty(Element.prototype, 'scrollIntoView', originalDescriptor);
      } else {
        delete (Element.prototype as { scrollIntoView?: unknown }).scrollIntoView;
      }
    }
  });

  it('clears inputs and validation errors when closing and reopening change-password form', () => {
    vi.mocked(authHooks.useCurrentUser).mockReturnValue({
      data: {
        id: 1,
        email: 'user@gmail.com',
        fullName: 'Nguyen Van A',
        role: 'USER',
        tier: 'FREE',
      },
      isLoading: false,
    } as any);

    renderProfilePage(queryClient);

    const toggleBtn = screen.getByTestId('toggle-change-password-btn');
    fireEvent.click(toggleBtn);

    fireEvent.change(screen.getByLabelText('Mật khẩu hiện tại'), { target: { value: 'oldpass' } });
    fireEvent.change(screen.getByLabelText('Mật khẩu mới'), { target: { value: '123' } });
    fireEvent.click(screen.getByRole('button', { name: 'Lưu mật khẩu mới' }));

    expect(screen.getByTestId('new-password-error')).toBeInTheDocument();
    expect(screen.getByTestId('confirm-password-error')).toBeInTheDocument();

    fireEvent.click(toggleBtn);
    expect(screen.queryByTestId('change-password-form')).not.toBeInTheDocument();

    fireEvent.click(toggleBtn);
    expect(screen.getByLabelText('Mật khẩu hiện tại')).toHaveValue('');
    expect(screen.getByLabelText('Mật khẩu mới')).toHaveValue('');
    expect(screen.getByLabelText('Xác nhận mật khẩu mới')).toHaveValue('');
    expect(screen.queryByTestId('current-password-error')).not.toBeInTheDocument();
    expect(screen.queryByTestId('new-password-error')).not.toBeInTheDocument();
    expect(screen.queryByTestId('confirm-password-error')).not.toBeInTheDocument();
  });

  it('renders fallback name for empty fullName and "..." while user is loading', () => {
    vi.mocked(authHooks.useCurrentUser).mockReturnValue({
      data: {
        id: 1,
        email: 'empty-name@example.com',
        fullName: '',
        role: 'USER',
        tier: 'FREE',
      },
      isLoading: false,
    } as any);

    const { rerender } = renderProfilePage(queryClient);

    const profileSection = screen.getByTestId('edit-profile-section');
    const nameHeading = within(profileSection).getAllByRole('heading', { level: 2 })[0];
    expect(nameHeading).toHaveTextContent('Người dùng');

    vi.mocked(authHooks.useCurrentUser).mockReturnValue({
      data: undefined,
      isLoading: true,
    } as any);

    rerender(
      <QueryClientProvider client={queryClient}>
        <ThemeProvider>
          <LanguageProvider>
            <MemoryRouter initialEntries={['/profile']}>
              <ProfilePage />
            </MemoryRouter>
          </LanguageProvider>
        </ThemeProvider>
      </QueryClientProvider>
    );

    expect(within(screen.getByTestId('edit-profile-section')).getAllByRole('heading', { level: 2 })[0]).toHaveTextContent('...');
  });

  it('wraps long unbreakable 64-char fullName inside identity heading', () => {
    const longName = 'A'.repeat(64);
    vi.mocked(authHooks.useCurrentUser).mockReturnValue({
      data: {
        id: 1,
        email: 'long-name@example.com',
        fullName: longName,
        role: 'USER',
        tier: 'FREE',
      },
      isLoading: false,
    } as any);

    renderProfilePage(queryClient);

    const profileSection = screen.getByTestId('edit-profile-section');
    const nameHeading = within(profileSection).getByRole('heading', { level: 2, name: longName });
    expect(nameHeading).toBeInTheDocument();
    expect(nameHeading).toHaveClass('[overflow-wrap:anywhere]');
    expect(nameHeading.closest('.min-w-0')).toBeInTheDocument();
  });

  it('clears phone error and re-enables save-profile-btn when clearing invalid phoneNumber back to empty', () => {
    vi.mocked(authHooks.useCurrentUser).mockReturnValue({
      data: {
        id: 1,
        email: 'phone-reset@example.com',
        fullName: 'Khai Tien Nguyen',
        phoneNumber: '',
        role: 'USER',
        tier: 'FREE',
      },
      isLoading: false,
    } as any);

    renderProfilePage(queryClient);

    const phoneInput = screen.getByLabelText('Số điện thoại');
    const saveBtn = screen.getByTestId('save-profile-btn');

    fireEvent.change(phoneInput, { target: { value: '123' } });
    expect(screen.getByText(/Số điện thoại không hợp lệ/i)).toBeInTheDocument();
    expect(saveBtn).toBeDisabled();

    fireEvent.change(phoneInput, { target: { value: '' } });
    expect(screen.queryByText(/Số điện thoại không hợp lệ/i)).not.toBeInTheDocument();
    expect(saveBtn).toBeEnabled();
  });
});
