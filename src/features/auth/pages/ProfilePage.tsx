import { FormEvent, useEffect, useRef, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import {
  AlertCircle,
  ArrowLeft,
  Calendar,
  CheckCircle2,
  CreditCard,
  KeyRound,
  Loader2,
  Lock,
  Mail,
  Phone,
  Save,
  Sparkles,
  User,
  Users,
  Zap,
} from 'lucide-react';
import { AppShell } from '../../../shared/components/AppShell';
import { IconButton } from '../../../shared/components/IconButton';
import { SelectMenu } from '../../../shared/components/SelectMenu';
import { formatSemanticLabel } from '../../../shared/components/SemanticBadge';
import { Tag } from '../../../shared/components/Tag';
import { getErrorMessage } from '../../../shared/api/api-client';
import { useLanguage } from '../../../shared/i18n/language';
import { useChangePassword, useCurrentUser, useUpdateProfile } from '../hooks/useAuth';
import type { AuthUser, UserTier } from '../types';
import {
  MAX_FULL_NAME_LENGTH,
  MAX_PASSWORD_LENGTH,
  MIN_PASSWORD_LENGTH,
  validateFullNameInput,
  validatePasswordInput,
} from './LoginPage';

interface ProfileFormState {
  fullName: string;
  phoneNumber: string;
  gender: string;
  dateOfBirth: string;
  fullNameTouched: boolean;
  isProfileDirty: boolean;
  successMsg: string | null;
}

interface PasswordFormState {
  isOpen: boolean;
  currentPassword: string;
  newPassword: string;
  confirmPassword: string;
  currentTouched: boolean;
  newTouched: boolean;
  confirmTouched: boolean;
  submitted: boolean;
  successMsg: string | null;
}

const INITIAL_PASSWORD_STATE: PasswordFormState = {
  isOpen: false,
  currentPassword: '',
  newPassword: '',
  confirmPassword: '',
  currentTouched: false,
  newTouched: false,
  confirmTouched: false,
  submitted: false,
  successMsg: null,
};

/**
 * Hiển thị thông báo trạng thái thành công hoặc lỗi API thống nhất cho form.
 */
function FormAlertBanner({ tone, message }: { tone: 'success' | 'error'; message: string }) {
  const isSuccess = tone === 'success';
  return (
    <div
      role={isSuccess ? 'status' : 'alert'}
      className={`flex items-center gap-2 rounded-base border p-3 text-xs font-medium animate-fade-in ${
        isSuccess
          ? 'border-border-success-subtle bg-success-soft text-fg-success-strong dark:text-fg-success-strong'
          : 'border-border-danger-subtle bg-danger-soft text-fg-danger-strong'
      }`}
    >
      {isSuccess ? <CheckCircle2 size={15} className="shrink-0" /> : <AlertCircle size={15} className="shrink-0" />}
      <span>{message}</span>
    </div>
  );
}

/**
 * Header danh tính cá nhân ở đầu thẻ Thông tin cá nhân.
 */
function ProfileIdentityHeader({ user, isUserLoading, tier }: { user?: AuthUser; isUserLoading: boolean; tier: UserTier }) {
  const { t, language } = useLanguage();
  const isPaidTier = tier === 'PRO' || tier === 'PLUS';
  const trimmedFullName = user?.fullName?.trim();

  return (
    <div className="flex items-center gap-4">
      <div
        className={`flex h-14 w-14 shrink-0 items-center justify-center rounded-base text-lg font-semibold ${
          isPaidTier ? 'bg-neutral-secondary-medium text-heading' : 'bg-neutral-secondary text-heading border border-border-default'
        }`}
      >
        {trimmedFullName ? trimmedFullName.charAt(0).toUpperCase() : <User size={24} />}
      </div>
      <div className="min-w-0 flex-1">
        <div className="flex flex-wrap items-center gap-2">
          <h2 className="min-w-0 max-w-full font-semibold text-heading text-lg font-display [overflow-wrap:anywhere]">
            {trimmedFullName || (isUserLoading ? '...' : t('Người dùng', 'User'))}
          </h2>
          <Tag>{formatSemanticLabel(user?.role ?? 'USER', language)}</Tag>
        </div>
        <div className="mt-1 flex flex-wrap items-center gap-x-4 gap-y-1.5 text-xs text-body-subtle">
          <span className="flex min-w-0 items-center gap-1.5">
            <Mail size={13} className="shrink-0 text-body-subtle" />
            <span className="min-w-0 break-all">{user?.email ?? '—'}</span>
          </span>
          {user?.phoneNumber && (
            <span className="flex items-center gap-1.5">
              <Phone size={13} className="shrink-0 text-body-subtle" />
              <span>{user.phoneNumber}</span>
            </span>
          )}
          {user?.gender && (
            <span className="flex items-center gap-1.5">
              <Users size={13} className="shrink-0 text-body-subtle" />
              <span>{user.gender === 'MALE' ? t('Nam', 'Male') : user.gender === 'FEMALE' ? t('Nữ', 'Female') : t('Khác', 'Other')}</span>
            </span>
          )}
          {user?.dateOfBirth && (
            <span className="flex items-center gap-1.5">
              <Calendar size={13} className="shrink-0 text-body-subtle" />
              <span>{user.dateOfBirth.split('-').reverse().join('/')}</span>
            </span>
          )}
        </div>
      </div>
    </div>
  );
}

/**
 * Khối hiển thị danh tính người dùng và form chỉnh sửa thông tin cá nhân.
 */
function ProfileInfoSection({ user, isUserLoading, tier }: { user?: AuthUser; isUserLoading: boolean; tier: UserTier }) {
  const { t } = useLanguage();
  const updateProfileMutation = useUpdateProfile();
  const [form, setForm] = useState<ProfileFormState>({
    fullName: user?.fullName ?? '',
    phoneNumber: user?.phoneNumber ?? '',
    gender: user?.gender ?? '',
    dateOfBirth: user?.dateOfBirth ?? '',
    fullNameTouched: false,
    isProfileDirty: false,
    successMsg: null,
  });

  // Chỉ đồng bộ dữ liệu user từ cache/API khi người dùng chưa chỉnh sửa trường nào để tránh mất dữ liệu đang nhập khi background refetch
  useEffect(() => {
    if (user && !form.isProfileDirty) {
      setForm((prev) => ({
        ...prev,
        fullName: user.fullName ?? '',
        phoneNumber: user.phoneNumber ?? '',
        gender: user.gender ?? '',
        dateOfBirth: user.dateOfBirth ?? '',
      }));
    }
  }, [user, form.isProfileDirty]);

  const fullNameError = validateFullNameInput(form.fullName, t);
  const phoneError =
    form.phoneNumber.trim() && !/^(0|\+84)[0-9]{9,10}$/.test(form.phoneNumber.trim())
      ? t('Số điện thoại không hợp lệ (10-11 chữ số)', 'Invalid phone number (10-11 digits)')
      : null;

  const updateField = <K extends 'fullName' | 'phoneNumber' | 'gender' | 'dateOfBirth'>(field: K, value: string) => {
    setForm((prev) => ({
      ...prev,
      [field]: value,
      fullNameTouched: field === 'fullName' ? true : prev.fullNameTouched,
      isProfileDirty: true,
      successMsg: null,
    }));
  };

  const handleUpdateProfile = (event: FormEvent) => {
    event.preventDefault();
    setForm((prev) => ({ ...prev, fullNameTouched: true, successMsg: null }));
    if (fullNameError || phoneError) return;

    updateProfileMutation.mutate(
      {
        fullName: form.fullName.trim(),
        phoneNumber: form.phoneNumber.trim() || null,
        gender: form.gender || null,
        dateOfBirth: form.dateOfBirth || null,
      },
      {
        onSuccess: (updated) => {
          setForm({
            fullName: updated.fullName,
            phoneNumber: updated.phoneNumber ?? '',
            gender: updated.gender ?? '',
            dateOfBirth: updated.dateOfBirth ?? '',
            fullNameTouched: false,
            isProfileDirty: false,
            successMsg: t('Cập nhật thông tin cá nhân thành công!', 'Profile updated successfully!'),
          });
        },
      }
    );
  };

  return (
    <div className="rounded-base border border-border-default bg-neutral-primary-soft p-5" data-testid="edit-profile-section">
      <ProfileIdentityHeader user={user} isUserLoading={isUserLoading} tier={tier} />

      {/* Form chỉnh sửa thông tin cá nhân */}
      <form id="profile-info-form" onSubmit={handleUpdateProfile} noValidate className="mt-6 border-t border-border-default pt-5">
        <h2 className="text-base font-semibold text-heading mb-1 font-display">
          {t('Chỉnh sửa thông tin cá nhân', 'Edit Personal Information')}
        </h2>
        <p className="text-xs text-body-subtle mb-4">
          {t(
            'Cập nhật họ tên và thông tin liên hệ trên hệ thống. Email đăng ký được cố định để xác thực tài khoản.',
            'Update your display name and contact details. Registered email is permanent for account verification.'
          )}
        </p>

        {form.successMsg && <div className="mb-4"><FormAlertBanner tone="success" message={form.successMsg} /></div>}
        {updateProfileMutation.error && <div className="mb-4"><FormAlertBanner tone="error" message={getErrorMessage(updateProfileMutation.error)} /></div>}

        <div className="space-y-4">
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <label className="block">
              <div className="mb-1.5 flex items-center justify-between">
                <span className="text-xs font-semibold text-heading">{t('Họ và tên', 'Full name')}</span>
                <span className="text-xs font-mono text-body-subtle">{form.fullName.trim().length}/{MAX_FULL_NAME_LENGTH}</span>
              </div>
              <input
                aria-label={t('Họ và tên', 'Full name')}
                className={`form-input ${form.fullNameTouched && fullNameError ? 'border-border-danger' : ''}`}
                value={form.fullName}
                maxLength={MAX_FULL_NAME_LENGTH}
                onChange={(e) => updateField('fullName', e.target.value)}
                required
              />
              {form.fullNameTouched && fullNameError && (
                <p className="mt-1.5 flex items-center gap-1 text-xs font-medium text-fg-danger-strong">
                  <AlertCircle size={12} className="shrink-0" />
                  <span>{fullNameError}</span>
                </p>
              )}
            </label>

            <label className="block">
              <div className="mb-1.5 flex items-center justify-between">
                <span className="text-xs font-semibold text-heading">Email</span>
                <span className="inline-flex items-center gap-1 text-xs text-body-subtle"><Lock size={11} /> {t('Không thể sửa', 'Read-only')}</span>
              </div>
              <input aria-label="Email" disabled value={user?.email ?? ''} className="form-input bg-neutral-secondary-soft text-body-subtle cursor-not-allowed" />
            </label>
          </div>

          <div className="grid grid-cols-1 gap-4 md:grid-cols-3">
            <label className="block min-w-0">
              <div className="mb-1.5 flex items-center justify-between">
                <span className="text-xs font-semibold text-heading">{t('Số điện thoại', 'Phone number')}</span>
                <span className="text-xs text-body-subtle">{t('Tùy chọn', 'Optional')}</span>
              </div>
              <input
                type="tel"
                aria-label={t('Số điện thoại', 'Phone number')}
                placeholder={t('Ví dụ: 0912345678', 'e.g. 0912345678')}
                className={`form-input placeholder:text-body-subtle ${phoneError ? 'border-border-danger' : ''}`}
                value={form.phoneNumber}
                maxLength={20}
                onChange={(e) => updateField('phoneNumber', e.target.value)}
              />
              {phoneError && (
                <p className="mt-1.5 flex items-center gap-1 text-xs font-medium text-fg-danger-strong">
                  <AlertCircle size={12} className="shrink-0" />
                  <span>{phoneError}</span>
                </p>
              )}
            </label>

            <label className="block min-w-0">
              <div className="mb-1.5 flex items-center justify-between">
                <span className="text-xs font-semibold text-heading">{t('Giới tính', 'Gender')}</span>
                <span className="text-xs text-body-subtle">{t('Tùy chọn', 'Optional')}</span>
              </div>
              <SelectMenu
                aria-label={t('Giới tính', 'Gender')}
                value={form.gender}
                onChange={(selectedValue) => updateField('gender', selectedValue)}
                options={[
                  { value: '', label: String(t('— Chọn giới tính —', '— Select gender —')) },
                  { value: 'MALE', label: String(t('Nam', 'Male')) },
                  { value: 'FEMALE', label: String(t('Nữ', 'Female')) },
                  { value: 'OTHER', label: String(t('Khác', 'Other')) },
                ]}
              />
            </label>

            <label className="block min-w-0">
              <div className="mb-1.5 flex items-center justify-between">
                <span className="text-xs font-semibold text-heading">{t('Ngày sinh', 'Date of birth')}</span>
                <span className="text-xs text-body-subtle">{t('Tùy chọn', 'Optional')}</span>
              </div>
              <input
                type="date"
                aria-label={t('Ngày sinh', 'Date of birth')}
                className="form-input"
                value={form.dateOfBirth}
                max={new Date().toISOString().split('T')[0]}
                onChange={(e) => updateField('dateOfBirth', e.target.value)}
              />
            </label>
          </div>
        </div>

        <div className="mt-5 flex items-center justify-end gap-3 border-t border-border-default-subtle pt-4">
          <button
            type="submit"
            data-testid="save-profile-btn"
            disabled={updateProfileMutation.isPending || Boolean(fullNameError) || Boolean(phoneError)}
            className="btn btn-brand px-4 py-2 text-xs font-semibold flex items-center gap-1.5"
          >
            {updateProfileMutation.isPending ? <Loader2 size={13} className="animate-spin" /> : <Save size={13} />}
            <span>{updateProfileMutation.isPending ? t('Đang lưu...', 'Saving...') : t('Lưu thông tin', 'Save Changes')}</span>
          </button>
        </div>
      </form>
    </div>
  );
}

/**
 * Khối bảo mật tài khoản độc lập cho phép mở form đổi mật khẩu và xác thực hợp lệ.
 */
function ChangePasswordSection() {
  const { t } = useLanguage();
  const changePasswordMutation = useChangePassword();
  const [pwdState, setPwdState] = useState<PasswordFormState>(INITIAL_PASSWORD_STATE);
  const changePasswordFormRef = useRef<HTMLFormElement>(null);
  const currentPasswordInputRef = useRef<HTMLInputElement>(null);

  // Tự cuộn tới form đổi mật khẩu và focus vào ô mật khẩu hiện tại khi người dùng mở form
  useEffect(() => {
    if (!pwdState.isOpen) return;
    changePasswordFormRef.current?.scrollIntoView?.({ behavior: 'smooth', block: 'center' });
    currentPasswordInputRef.current?.focus({ preventScroll: true });
  }, [pwdState.isOpen]);

  const currentPasswordError = !pwdState.currentPassword
    ? t('Mật khẩu hiện tại không được để trống', 'Current password is required')
    : null;
  const rawNewPasswordError = validatePasswordInput(pwdState.newPassword, t);
  const newPasswordError = rawNewPasswordError
    ? rawNewPasswordError
    : pwdState.currentPassword && pwdState.newPassword === pwdState.currentPassword
      ? t('Mật khẩu mới không được trùng với mật khẩu hiện tại', 'New password must be different from current password')
      : null;
  const confirmPasswordError = !pwdState.confirmPassword
    ? t('Xác nhận mật khẩu mới không được để trống', 'Confirm password is required')
    : pwdState.confirmPassword !== pwdState.newPassword
      ? t('Xác nhận mật khẩu mới không khớp', 'Passwords do not match')
      : null;

  const handleToggle = () => {
    setPwdState((prev) => ({ ...INITIAL_PASSWORD_STATE, isOpen: !prev.isOpen }));
    changePasswordMutation.reset();
  };

  const handlePasswordChangeSubmit = (event: FormEvent) => {
    event.preventDefault();
    setPwdState((prev) => ({
      ...prev,
      submitted: true,
      currentTouched: true,
      newTouched: true,
      confirmTouched: true,
      successMsg: null,
    }));

    if (currentPasswordError || newPasswordError || confirmPasswordError) return;

    changePasswordMutation.mutate(
      {
        currentPassword: pwdState.currentPassword,
        newPassword: pwdState.newPassword,
        confirmPassword: pwdState.confirmPassword,
      },
      {
        onSuccess: (res) => {
          setPwdState((prev) => ({
            ...INITIAL_PASSWORD_STATE,
            isOpen: prev.isOpen,
            successMsg: res.message || t('Đổi mật khẩu thành công', 'Password changed successfully'),
          }));
        },
      }
    );
  };

  return (
    <div className="rounded-base border border-border-default bg-neutral-primary-soft p-5" data-testid="security-section">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h2 className="text-base font-semibold text-heading flex items-center gap-1.5 font-display">
            <KeyRound size={15} className="text-fg-brand shrink-0" />
            <span>{t('Bảo mật tài khoản', 'Account Security')}</span>
          </h2>
          <p className="text-xs text-body-subtle mt-0.5">
            {t(
              'Mật khẩu mới phải từ 6–72 ký tự, có chữ hoặc số và không chứa khoảng trắng.',
              'New password must be 6–72 characters, contain letters or digits, and have no spaces.'
            )}
          </p>
        </div>

        <button
          type="button"
          data-testid="toggle-change-password-btn"
          onClick={handleToggle}
          className="btn btn-secondary px-3.5 py-2 text-xs font-semibold flex items-center justify-center gap-1.5 shrink-0 self-start sm:self-center"
        >
          <KeyRound size={13} />
          <span>{pwdState.isOpen ? t('Đóng đổi mật khẩu', 'Close password form') : t('Đổi mật khẩu', 'Change password')}</span>
        </button>
      </div>

      {pwdState.isOpen && (
        <form
          ref={changePasswordFormRef}
          onSubmit={handlePasswordChangeSubmit}
          noValidate
          data-testid="change-password-form"
          className="mt-4 border-t border-border-default pt-4 space-y-4 animate-fade-in"
        >
          {pwdState.successMsg && <FormAlertBanner tone="success" message={pwdState.successMsg} />}
          {changePasswordMutation.error && <FormAlertBanner tone="error" message={getErrorMessage(changePasswordMutation.error)} />}

          <div className="grid grid-cols-1 gap-4 md:grid-cols-3">
            <label className="block">
              <span className="mb-1.5 block text-xs font-semibold text-heading">{t('Mật khẩu hiện tại', 'Current password')}</span>
              <input
                ref={currentPasswordInputRef}
                aria-label={t('Mật khẩu hiện tại', 'Current password')}
                className={`form-input ${(pwdState.currentTouched || pwdState.submitted) && currentPasswordError ? 'border-border-danger' : ''}`}
                type="password"
                autoComplete="current-password"
                maxLength={MAX_PASSWORD_LENGTH}
                value={pwdState.currentPassword}
                onChange={(e) => setPwdState((prev) => ({ ...prev, currentPassword: e.target.value, currentTouched: true }))}
                required
              />
              {(pwdState.currentTouched || pwdState.submitted) && currentPasswordError && (
                <p data-testid="current-password-error" className="mt-1.5 flex items-center gap-1 text-xs font-medium text-fg-danger-strong">
                  <AlertCircle size={12} className="shrink-0" />
                  <span>{currentPasswordError}</span>
                </p>
              )}
            </label>

            <label className="block">
              <div className="mb-1.5 flex items-center justify-between">
                <span className="text-xs font-semibold text-heading">{t('Mật khẩu mới', 'New password')}</span>
                <span className="text-xs font-mono text-body-subtle">{pwdState.newPassword.length}/{MAX_PASSWORD_LENGTH}</span>
              </div>
              <input
                aria-label={t('Mật khẩu mới', 'New password')}
                className={`form-input ${
                  (pwdState.newTouched || pwdState.newPassword.length > 0 || pwdState.submitted) && newPasswordError
                    ? 'border-border-danger'
                    : (pwdState.newTouched || pwdState.newPassword.length > 0) && !newPasswordError
                      ? 'border-border-success-subtle'
                      : ''
                }`}
                type="password"
                autoComplete="new-password"
                minLength={MIN_PASSWORD_LENGTH}
                maxLength={MAX_PASSWORD_LENGTH}
                value={pwdState.newPassword}
                onChange={(e) => setPwdState((prev) => ({ ...prev, newPassword: e.target.value, newTouched: true }))}
                required
              />
              {(pwdState.newTouched || pwdState.newPassword.length > 0 || pwdState.submitted) && newPasswordError && (
                <p data-testid="new-password-error" className="mt-1.5 flex items-center gap-1 text-xs font-medium text-fg-danger-strong">
                  <AlertCircle size={12} className="shrink-0" />
                  <span>{newPasswordError}</span>
                </p>
              )}
            </label>

            <label className="block">
              <span className="mb-1.5 block text-xs font-semibold text-heading">{t('Xác nhận mật khẩu mới', 'Confirm new password')}</span>
              <input
                aria-label={t('Xác nhận mật khẩu mới', 'Confirm new password')}
                className={`form-input ${
                  (pwdState.confirmTouched || pwdState.confirmPassword.length > 0 || pwdState.submitted) && confirmPasswordError
                    ? 'border-border-danger'
                    : (pwdState.confirmTouched || pwdState.confirmPassword.length > 0) && !confirmPasswordError
                      ? 'border-border-success-subtle'
                      : ''
                }`}
                type="password"
                autoComplete="new-password"
                maxLength={MAX_PASSWORD_LENGTH}
                value={pwdState.confirmPassword}
                onChange={(e) => setPwdState((prev) => ({ ...prev, confirmPassword: e.target.value, confirmTouched: true }))}
                required
              />
              {(pwdState.confirmTouched || pwdState.confirmPassword.length > 0 || pwdState.submitted) && confirmPasswordError && (
                <p data-testid="confirm-password-error" className="mt-1.5 flex items-center gap-1 text-xs font-medium text-fg-danger-strong">
                  <AlertCircle size={12} className="shrink-0" />
                  <span>{confirmPasswordError}</span>
                </p>
              )}
              {(pwdState.confirmTouched || pwdState.confirmPassword.length > 0) && !confirmPasswordError && (
                <p className="mt-1.5 flex items-center gap-1 text-xs font-medium text-fg-success-strong dark:text-fg-success-strong">
                  <CheckCircle2 size={12} className="shrink-0" />
                  <span>{t('Mật khẩu xác nhận khớp', 'Passwords match')}</span>
                </p>
              )}
            </label>
          </div>

          <div className="flex justify-end pt-2">
            <button type="submit" disabled={changePasswordMutation.isPending} className="btn btn-secondary px-4 py-2 text-xs font-semibold">
              {changePasswordMutation.isPending ? t('Đang cập nhật...', 'Updating...') : t('Lưu mật khẩu mới', 'Save new password')}
            </button>
          </div>
        </form>
      )}
    </div>
  );
}

/**
 * Trang Hồ sơ cá nhân (User Profile Page).
 * Cho phép xem, cập nhật thông tin cá nhân và đổi mật khẩu tài khoản;
 * điều hướng sang trang Cài đặt để quản lý gói dịch vụ và hạn mức AI.
 */
export function ProfilePage() {
  const navigate = useNavigate();
  const { data: user, isLoading: isUserLoading } = useCurrentUser();
  const { t } = useLanguage();

  const tier: UserTier = user?.tier ?? 'FREE';

  return (
    <AppShell maxWidth="wide">
      <div className="space-y-6">
        {/* Header điều hướng */}
        <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
          <div className="flex items-center gap-3">
            <IconButton
              icon={ArrowLeft}
              label={t('Quay lại danh sách dự án', 'Back to projects')}
              title={t('Quay lại danh sách dự án', 'Back to projects')}
              onClick={() => navigate('/projects')}
            />
            <div>
              <h1 className="font-semibold text-heading text-xl sm:text-2xl md:text-[28px] font-display">
                {t('Hồ sơ cá nhân', 'User Profile')}
              </h1>
              <p className="text-xs text-body-subtle">
                {t(
                  'Quản lý thông tin danh tính cá nhân và bảo mật tài khoản của bạn.',
                  'Manage your personal identity details and account security.'
                )}
              </p>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            {tier === 'PRO' ? (
              <Tag>
                <Sparkles size={12} aria-hidden="true" /> {t('Tài khoản PRO', 'PRO Account')}
              </Tag>
            ) : tier === 'PLUS' ? (
              <Tag>
                <Zap size={12} aria-hidden="true" /> {t('Tài khoản PLUS', 'PLUS Account')}
              </Tag>
            ) : (
              <Tag>{t('Tài khoản FREE', 'FREE Account')}</Tag>
            )}
            <Link
              to="/settings?tab=subscription"
              className="btn btn-secondary px-3.5 py-1.5 text-xs font-semibold flex items-center gap-1.5"
            >
              <CreditCard size={13} aria-hidden="true" />
              <span>{t('Quản lý gói & Hạn mức', 'Manage Plan & Quota')}</span>
            </Link>
          </div>
        </div>

        <ProfileInfoSection user={user} isUserLoading={isUserLoading} tier={tier} />
        <ChangePasswordSection />
      </div>
    </AppShell>
  );
}

export default ProfilePage;
