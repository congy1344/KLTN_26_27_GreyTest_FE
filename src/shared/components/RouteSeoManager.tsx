import { useEffect } from 'react';
import { useLocation } from 'react-router-dom';
import { useLanguage } from '../i18n/language';

const DEFAULT_SITE_URL = 'https://kltn-greytest.duckdns.org';

const SITE_URL =
  (import.meta as unknown as { env?: Record<string, string | undefined> }).env?.VITE_SITE_URL?.replace(/\/+$/, '') ||
  DEFAULT_SITE_URL;

export interface RouteSeoMetadata {
  title: string;
  description: string;
  noIndex: boolean;
  canonicalPath?: string;
}

type Translator = (vi: string, en: string) => string;

function upsertMetaTag(attribute: 'name' | 'property', key: string, content: string) {
  let meta = document.head.querySelector(`meta[${attribute}="${key}"]`);
  if (!meta) {
    meta = document.createElement('meta');
    meta.setAttribute(attribute, key);
    document.head.appendChild(meta);
  }
  meta.setAttribute('content', content);
}

function syncCanonicalLink(href?: string) {
  const existing = document.head.querySelector('link[rel="canonical"]');
  if (!href) {
    existing?.remove();
    return;
  }
  const link = existing ?? document.createElement('link');
  link.setAttribute('rel', 'canonical');
  link.setAttribute('href', href);
  if (!existing) {
    document.head.appendChild(link);
  }
}

/**
 * Xác định tiêu đề, mô tả, thẻ canonical và chỉ thị robots phù hợp cho từng route hiện tại.
 */
export function resolveRouteSeo(pathname: string, t: Translator): RouteSeoMetadata {
  const path = pathname.length > 1 ? pathname.replace(/\/+$/, '') : pathname;

  if (path === '/') {
    return {
      title: t(
        'GreyTest — AI QA Agent sinh Test Plan, Test Case & Unit Test cho Java Spring Boot',
        'GreyTest — AI QA Agent for Java Spring Boot Test Plans, Cases & Unit Tests'
      ),
      description: t(
        'GreyTest — Hệ thống AI QA Agent theo hướng Grey-box hỗ trợ phân tích mã nguồn, sinh Test Plan, Test Case và Unit Test cho dự án Java Spring Boot.',
        'GreyTest — Grey-box AI QA Agent supporting static analysis, Test Plans, Test Cases, and JUnit 5 + Mockito Unit Tests for Java Spring Boot.'
      ),
      noIndex: false,
      canonicalPath: '/',
    };
  }

  if (path === '/help') {
    return {
      title: t('Hướng dẫn & Trợ giúp | GreyTest', 'Guide & Help | GreyTest'),
      description: t(
        'Hướng dẫn quy trình 7 bước kiểm thử Grey-box với GreyTest cho dự án Java Spring Boot và câu hỏi thường gặp.',
        '7-step Grey-box QA workflow guide for Java Spring Boot projects in GreyTest and frequently asked questions.'
      ),
      noIndex: false,
      canonicalPath: '/help',
    };
  }

  if (path === '/terms') {
    return {
      title: t('Điều khoản sử dụng | GreyTest', 'Terms of Use | GreyTest'),
      description: t(
        'Phạm vi kỹ thuật hỗ trợ, trách nhiệm người dùng, cơ chế duyệt kết quả AI và quy định sử dụng hệ thống GreyTest.',
        'Supported technical scope, user responsibilities, Human-in-the-Loop review, and acceptable use terms for GreyTest.'
      ),
      noIndex: false,
      canonicalPath: '/terms',
    };
  }

  if (path === '/privacy') {
    return {
      title: t('Chính sách bảo mật | GreyTest', 'Privacy Policy | GreyTest'),
      description: t(
        'Cách GreyTest thu thập, bảo vệ, cô lập xử lý mã nguồn Java Spring Boot và trao quyền kiểm soát dữ liệu cho người dùng.',
        'How GreyTest collects, protects, isolates processing, and empowers user control over Java Spring Boot projects.'
      ),
      noIndex: false,
      canonicalPath: '/privacy',
    };
  }

  if (path === '/about') {
    return {
      title: t('Về GreyTest | GreyTest', 'About GreyTest | GreyTest'),
      description: t(
        'Tìm hiểu triết lý kiểm thử Grey-box, kiến trúc phân tích tĩnh JavaParser, Human-in-the-Loop và nhóm phát triển GreyTest.',
        'Learn about the Grey-box QA methodology, JavaParser static analysis architecture, Human-in-the-Loop workflow, and the GreyTest team.'
      ),
      noIndex: false,
      canonicalPath: '/about',
    };
  }

  if (path === '/security') {
    return {
      title: t('An toàn & Sandbox | GreyTest', 'Security & Sandbox | GreyTest'),
      description: t(
        'Cơ chế cô lập Docker Sandbox ngắt mạng, bảo vệ mã nguồn Java Spring Boot và giới hạn ngữ cảnh AI trong GreyTest.',
        'How GreyTest isolates builds in an air-gapped Docker Sandbox, protects source code, and enforces scoped AI context.'
      ),
      noIndex: false,
      canonicalPath: '/security',
    };
  }

  if (path === '/contact') {
    return {
      title: t('Liên hệ & Hỗ trợ | GreyTest', 'Contact & Support | GreyTest'),
      description: t(
        'Kênh gửi phản hồi, báo lỗi kỹ thuật trong ứng dụng, tài liệu hướng dẫn và thông tin liên hệ nhóm phát triển GreyTest.',
        'In-app feedback and bug reporting channels, user guides, and GreyTest project team information.'
      ),
      noIndex: false,
      canonicalPath: '/contact',
    };
  }

  if (
    path === '/login' ||
    path === '/register' ||
    path === '/forgot-password' ||
    path === '/reset-password' ||
    path === '/auth/callback/github' ||
    path === '/admin/login'
  ) {
    return {
      title: t('Đăng nhập tài khoản | GreyTest', 'Sign In | GreyTest'),
      description: t(
        'Cổng xác thực và quản lý truy cập hệ thống kiểm thử GreyTest.',
        'Authentication portal for GreyTest.'
      ),
      noIndex: true,
    };
  }

  if (
    path === '/projects' ||
    path === '/projects/new' ||
    path.startsWith('/projects/') ||
    path === '/settings' ||
    path === '/profile' ||
    path === '/subscription' ||
    path === '/payment/vnpay-return'
  ) {
    return {
      title: t('Không gian làm việc | GreyTest', 'Workspace | GreyTest'),
      description: t(
        'Quản lý dự án và quy trình sinh kiểm thử tự động trong GreyTest.',
        'Manage Java Spring Boot projects and automated QA workflows in GreyTest.'
      ),
      noIndex: true,
    };
  }

  if (path === '/admin' || path.startsWith('/admin/')) {
    return {
      title: t('Quản trị hệ thống | GreyTest', 'Admin Console | GreyTest'),
      description: t(
        'Khu vực quản trị vận hành hệ thống GreyTest.',
        'GreyTest administration console.'
      ),
      noIndex: true,
    };
  }

  if (path === '/403') {
    return {
      title: t('403 — Không có quyền truy cập | GreyTest', '403 — Access Denied | GreyTest'),
      description: t(
        'Tài khoản hiện tại không có quyền truy cập khu vực này.',
        'Current account does not have permission to access this area.'
      ),
      noIndex: true,
    };
  }

  return {
    title: t('404 — Không tìm thấy trang | GreyTest', '404 — Page Not Found | GreyTest'),
    description: t(
      'Đường dẫn bạn truy cập không tồn tại hoặc đã được thay đổi.',
      'The requested page does not exist or has moved.'
    ),
    noIndex: true,
  };
}

/**
 * Component đồng bộ metadata SEO động (`document.title`, `description`, `robots`, `canonical`, Open Graph & Twitter)
 * mỗi khi người dùng chuyển route hoặc đổi ngôn ngữ.
 */
export function RouteSeoManager() {
  const { pathname } = useLocation();
  const { language, t } = useLanguage();

  useEffect(() => {
    if (typeof document === 'undefined') return;

    const seo = resolveRouteSeo(pathname, t);
    const pageUrl = seo.canonicalPath ? `${SITE_URL}${seo.canonicalPath}` : SITE_URL;

    document.title = seo.title;
    upsertMetaTag('name', 'description', seo.description);
    upsertMetaTag('name', 'robots', seo.noIndex ? 'noindex, nofollow' : 'index, follow');

    upsertMetaTag('property', 'og:title', seo.title);
    upsertMetaTag('property', 'og:description', seo.description);
    upsertMetaTag('property', 'og:url', pageUrl);

    upsertMetaTag('name', 'twitter:title', seo.title);
    upsertMetaTag('name', 'twitter:description', seo.description);

    syncCanonicalLink(seo.canonicalPath ? `${SITE_URL}${seo.canonicalPath}` : undefined);
  }, [pathname, language, t]);

  return null;
}
