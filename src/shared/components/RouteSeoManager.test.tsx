// @vitest-environment jsdom

import '@testing-library/jest-dom/vitest';
import { cleanup, render } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import { afterEach, describe, expect, it } from 'vitest';
import { LanguageProvider } from '../i18n/language';
import { RouteSeoManager } from './RouteSeoManager';

function renderAt(path: string) {
  return render(
    <LanguageProvider>
      <MemoryRouter initialEntries={[path]}>
        <RouteSeoManager />
      </MemoryRouter>
    </LanguageProvider>
  );
}

afterEach(() => {
  cleanup();
  localStorage.clear();
  document.title = '';
  document.head
    .querySelectorAll(
      'meta[name="description"], meta[name="robots"], meta[property^="og:"], meta[name^="twitter:"], link[rel="canonical"]'
    )
    .forEach((node) => node.remove());
});

describe('RouteSeoManager', () => {
  it('sets indexable metadata and canonical URL for public landing and legal pages', () => {
    renderAt('/');
    expect(document.title).toContain('GreyTest');
    expect(document.head.querySelector('meta[name="robots"]')).toHaveAttribute('content', 'index, follow');
    expect(document.head.querySelector('link[rel="canonical"]')).toHaveAttribute(
      'href',
      'https://kltn-greytest.duckdns.org/'
    );
    expect(document.head.querySelector('meta[property="og:url"]')).toHaveAttribute(
      'content',
      'https://kltn-greytest.duckdns.org/'
    );

    cleanup();
    renderAt('/help');
    expect(document.title).toBe('Hướng dẫn & Trợ giúp | GreyTest');
    expect(document.head.querySelector('link[rel="canonical"]')).toHaveAttribute(
      'href',
      'https://kltn-greytest.duckdns.org/help'
    );

    cleanup();
    renderAt('/terms');
    expect(document.title).toBe('Điều khoản sử dụng | GreyTest');
    expect(document.head.querySelector('link[rel="canonical"]')).toHaveAttribute(
      'href',
      'https://kltn-greytest.duckdns.org/terms'
    );

    cleanup();
    renderAt('/privacy');
    expect(document.title).toBe('Chính sách bảo mật | GreyTest');
    expect(document.head.querySelector('link[rel="canonical"]')).toHaveAttribute(
      'href',
      'https://kltn-greytest.duckdns.org/privacy'
    );

    cleanup();
    renderAt('/about');
    expect(document.title).toBe('Về GreyTest | GreyTest');
    expect(document.head.querySelector('meta[name="robots"]')).toHaveAttribute('content', 'index, follow');
    expect(document.head.querySelector('link[rel="canonical"]')).toHaveAttribute(
      'href',
      'https://kltn-greytest.duckdns.org/about'
    );

    cleanup();
    renderAt('/security');
    expect(document.title).toBe('An toàn & Sandbox | GreyTest');
    expect(document.head.querySelector('meta[name="robots"]')).toHaveAttribute('content', 'index, follow');
    expect(document.head.querySelector('link[rel="canonical"]')).toHaveAttribute(
      'href',
      'https://kltn-greytest.duckdns.org/security'
    );

    cleanup();
    renderAt('/contact');
    expect(document.title).toBe('Liên hệ & Hỗ trợ | GreyTest');
    expect(document.head.querySelector('meta[name="robots"]')).toHaveAttribute('content', 'index, follow');
    expect(document.head.querySelector('link[rel="canonical"]')).toHaveAttribute(
      'href',
      'https://kltn-greytest.duckdns.org/contact'
    );
  });

  it('sets noindex and omits canonical link on auth, workspace, admin, and error pages', () => {
    const privatePaths = ['/login', '/projects/105/test-cases', '/admin', '/403', '/unknown-xyz'];

    for (const path of privatePaths) {
      cleanup();
      renderAt(path);
      expect(document.head.querySelector('meta[name="robots"]')).toHaveAttribute('content', 'noindex, nofollow');
      expect(document.head.querySelector('link[rel="canonical"]')).toBeNull();
    }
  });
});
