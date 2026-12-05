import { Tag } from './Tag';
import { useEffect, useRef, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import {
  ChevronDown,
  ChevronRight,
  HelpCircle,
  LogOut,
  Settings,
  User,
} from 'lucide-react';
import { useCurrentUser, useLogout } from '../../features/auth/hooks/useAuth';
import { useLanguage } from '../i18n/language';

interface UserDropdownMenuProps {
  logoutTo?: string;
}

export function UserDropdownMenu({ logoutTo = '/' }: UserDropdownMenuProps) {
  const [isOpen, setIsOpen] = useState(false);
  const dropdownRef = useRef<HTMLDivElement>(null);
  const hoverTimeout = useRef<ReturnType<typeof setTimeout> | null>(null);
  const { data: user } = useCurrentUser();
  const logout = useLogout();
  const navigate = useNavigate();
  const { t } = useLanguage();

  const clearHoverTimeout = () => {
    if (hoverTimeout.current) {
      clearTimeout(hoverTimeout.current);
      hoverTimeout.current = null;
    }
  };

  const handleMouseEnter = () => {
    clearHoverTimeout();
    setIsOpen(true);
  };

  const handleMouseLeave = () => {
    clearHoverTimeout();
    hoverTimeout.current = setTimeout(() => {
      if (dropdownRef.current?.contains(document.activeElement)) {
        return;
      }
      setIsOpen(false);
    }, 200);
  };

  useEffect(() => {
    return () => {
      clearHoverTimeout();
    };
  }, []);

  // Đóng menu khi click ra ngoài hoặc bấm Escape
  useEffect(() => {
    function handleClickOutside(event: MouseEvent) {
      if (dropdownRef.current && !dropdownRef.current.contains(event.target as Node)) {
        clearHoverTimeout();
        setIsOpen(false);
      }
    }
    function handleKeyDown(e: KeyboardEvent) {
      if (e.key === 'Escape') {
        clearHoverTimeout();
        setIsOpen(false);
      }
    }
    if (isOpen) {
      document.addEventListener('mousedown', handleClickOutside);
      document.addEventListener('keydown', handleKeyDown);
    }
    return () => {
      document.removeEventListener('mousedown', handleClickOutside);
      document.removeEventListener('keydown', handleKeyDown);
    };
  }, [isOpen]);

  const handleLogout = () => {
    clearHoverTimeout();
    setIsOpen(false);
    logout();
    navigate(logoutTo, { replace: true });
  };

  const initial = user?.fullName ? user.fullName.trim().charAt(0).toUpperCase() : 'U';
  const isPro = user?.tier === 'PRO';
  const isPlus = user?.tier === 'PLUS';

  return (
    <div
      className="relative inline-block text-left"
      ref={dropdownRef}
      onMouseEnter={handleMouseEnter}
      onMouseLeave={handleMouseLeave}
      onBlur={(e) => {
        if (!dropdownRef.current?.contains(e.relatedTarget as Node)) {
          clearHoverTimeout();
          setIsOpen(false);
        }
      }}
    >
      {/* Trigger Button */}
      <button
        type="button"
        data-testid="user-menu-trigger"
        onClick={() => {
          clearHoverTimeout();
          setIsOpen((prev) => !prev);
        }}
        className="group flex items-center gap-2 rounded-control border border-border-default bg-neutral-primary-soft py-1 pl-1.5 pr-2.5 text-[12px] font-medium text-heading transition-colors duration-200 hover:border-border-default-strong hover:bg-neutral-secondary-soft"
        aria-expanded={isOpen}
        aria-haspopup="true"
      >
        <span
          className={`flex h-6 w-6 shrink-0 items-center justify-center rounded-full text-xs font-semibold text-heading  ${isPro
            ? 'bg-neutral-secondary-medium text-heading '
            : isPlus
              ? 'bg-neutral-secondary-medium text-heading '
              : 'bg-neutral-secondary-medium text-heading'
            }`}
        >
          {initial}
        </span>
        <span className="hidden whitespace-nowrap sm:inline-block">
          {user?.fullName ?? t('Người dùng', 'User')}
        </span>
        {isPro ? (
          <Tag>
            PRO
          </Tag>
        ) : isPlus ? (
          <Tag>
            PLUS
          </Tag>
        ) : (
          <Tag>
            FREE
          </Tag>
        )}
        <ChevronDown
          size={13}
          className={`text-body-subtle transition-transform duration-200 ${isOpen ? 'rotate-180 text-heading' : ''}`}
        />
      </button>

      {/* Dropdown Menu Popup - Thiết kế kỹ thuật theo mẫu hình ảnh */}
      {isOpen && (
        <div
          role="menu"
          data-testid="user-dropdown-menu"
          className="absolute right-0 mt-2 w-56 origin-top-right rounded-base border border-border-default bg-neutral-primary-soft p-1.5 text-body shadow-xl animate-fade-in z-50 before:absolute before:-top-3 before:left-0 before:right-0 before:h-3"
        >
          {/* Header tóm tắt người dùng */}
          <div className="mb-1 border-b border-border-default-subtle px-3 py-2">
            <p className="truncate text-xs font-semibold text-heading">{user?.fullName ?? 'Người dùng'}</p>
            <p className="truncate text-xs text-body-subtle">{user?.email ?? ''}</p>
          </div>

          <div className="space-y-0.5">
            {/* Item 1: Profile */}
            <Link
              to="/profile"
              role="menuitem"
              data-testid="user-menu-profile"
              onClick={() => setIsOpen(false)}
              className="flex w-full items-center gap-2.5 rounded-control px-3 py-2 text-xs font-medium text-heading transition-colors hover:bg-neutral-secondary-soft"
            >
              <User size={16} className="text-body-subtle" />
              <span>{t('Hồ sơ cá nhân', 'Profile')}</span>
            </Link>

            {/* Item 2: Settings */}
            <Link
              to="/settings"
              role="menuitem"
              data-testid="user-menu-settings"
              onClick={() => setIsOpen(false)}
              className="flex w-full items-center gap-2.5 rounded-control px-3 py-2 text-xs font-medium text-heading transition-colors hover:bg-neutral-secondary-soft"
            >
              <Settings size={16} className="text-body-subtle" />
              <span>{t('Cài đặt', 'Settings')}</span>
            </Link>

            {/* Divider */}
            <div className="my-1 border-t border-border-default-subtle" />

            {/* Item 3: Help (điều hướng sang trang /help độc lập) */}
            <Link
              to="/help"
              role="menuitem"
              data-testid="user-menu-help"
              onClick={() => setIsOpen(false)}
              className="flex w-full items-center justify-between rounded-control px-3 py-2 text-xs font-medium text-heading transition-colors hover:bg-neutral-secondary-soft"
            >
              <div className="flex items-center gap-2.5">
                <HelpCircle size={16} className="text-body-subtle" />
                <span>{t('Trợ giúp', 'Help')}</span>
              </div>
              <ChevronRight size={14} className="text-body-subtle" />
            </Link>

            {/* Item 4: Log out */}
            <button
              type="button"
              role="menuitem"
              data-testid="user-menu-logout"
              onClick={handleLogout}
              className="flex w-full items-center justify-between rounded-control px-3 py-2 text-xs font-medium text-fg-danger-strong transition-colors hover:bg-danger-soft"
            >
              <div className="flex items-center gap-2.5">
                <LogOut size={16} className="text-fg-danger-strong" />
                <span>{t('Đăng xuất', 'Log out')}</span>
              </div>
              <ChevronRight size={14} className="text-fg-danger-strong" />
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
