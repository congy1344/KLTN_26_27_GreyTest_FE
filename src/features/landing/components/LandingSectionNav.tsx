import { useEffect, useLayoutEffect, useRef, useState, type MouseEvent } from 'react';

export interface LandingNavItem {
  id: string;
  label: string;
}

interface LandingSectionNavProps {
  items: readonly LandingNavItem[];
  activeSection: string;
  ariaLabel: string;
  onSelect: (event: MouseEvent<HTMLAnchorElement>, id: string) => void;
}

interface PillPosition {
  left: number;
  width: number;
  visible: boolean;
  instant: boolean;
}

/**
 * Thanh điều hướng giữa các phần trên LandingPage với viên pill trượt mượt
 * theo mục đang hoạt động, tránh giật chữ khi chuyển trạng thái active.
 */
export function LandingSectionNav({
  items,
  activeSection,
  ariaLabel,
  onSelect,
}: LandingSectionNavProps) {
  const navRef = useRef<HTMLElement>(null);
  const itemRefs = useRef<Record<string, HTMLAnchorElement | null>>({});
  const wasVisibleRef = useRef(false);
  const rafRef = useRef<number | null>(null);

  const [pill, setPill] = useState<PillPosition>({
    left: 0,
    width: 0,
    visible: false,
    instant: false,
  });

  const labelsKey = items.map((item) => item.label).join('|');

  useLayoutEffect(() => {
    if (rafRef.current !== null && typeof window !== 'undefined') {
      window.cancelAnimationFrame(rafRef.current);
      rafRef.current = null;
    }

    const syncPill = () => {
      const target = activeSection ? itemRefs.current[activeSection] : null;
      if (!target) {
        wasVisibleRef.current = false;
        setPill((prev) => (prev.visible ? { ...prev, visible: false, instant: false } : prev));
        return;
      }

      const left = target.offsetLeft;
      const width = target.offsetWidth;
      const shouldSnap = !wasVisibleRef.current;
      wasVisibleRef.current = true;

      setPill((prev) => {
        // Bỏ qua nếu vị trí và kích thước không đổi (ví dụ callback khởi tạo của ResizeObserver) để giữ nguyên trạng thái snap ban đầu.
        if (prev.visible && prev.left === left && prev.width === width) {
          return prev;
        }
        return { left, width, visible: true, instant: shouldSnap };
      });

      // Khi mới xuất hiện từ vùng Hero, đặt pill đúng vị trí rồi mới bật transition cho các lần trượt tiếp theo.
      if (shouldSnap && typeof window !== 'undefined') {
        rafRef.current = window.requestAnimationFrame(() => {
          rafRef.current = null;
          setPill((prev) => (prev.instant ? { ...prev, instant: false } : prev));
        });
      }
    };

    syncPill();

    if (typeof window === 'undefined') return;

    window.addEventListener('resize', syncPill, { passive: true });

    let observer: ResizeObserver | null = null;
    if (typeof ResizeObserver !== 'undefined' && navRef.current) {
      observer = new ResizeObserver(syncPill);
      observer.observe(navRef.current);
    }

    let cancelled = false;
    if (typeof document !== 'undefined' && document.fonts?.ready) {
      document.fonts.ready.then(() => {
        if (!cancelled) syncPill();
      });
    }

    return () => {
      cancelled = true;
      window.removeEventListener('resize', syncPill);
      observer?.disconnect();
      if (rafRef.current !== null) {
        window.cancelAnimationFrame(rafRef.current);
        rafRef.current = null;
      }
    };
  }, [activeSection, labelsKey]);

  useEffect(() => {
    return () => {
      if (rafRef.current !== null && typeof window !== 'undefined') {
        window.cancelAnimationFrame(rafRef.current);
      }
    };
  }, []);

  return (
    <nav
      ref={navRef}
      aria-label={ariaLabel}
      data-pill-active={pill.width > 0 ? 'true' : undefined}
      className="landing-nav-links hidden items-center gap-1 text-sm md:flex"
    >
      <span
        aria-hidden="true"
        data-testid="landing-nav-pill"
        data-instant={pill.instant ? 'true' : undefined}
        className="landing-nav-pill"
        style={{
          width: `${pill.width}px`,
          transform: `translate3d(${pill.left}px, 0, 0)`,
          opacity: pill.visible && pill.width > 0 ? 1 : 0,
        }}
      />
      {items.map((item) => (
        <a
          key={item.id}
          ref={(el) => {
            itemRefs.current[item.id] = el;
          }}
          href={`#${item.id}`}
          aria-current={activeSection === item.id ? 'location' : undefined}
          onClick={(event) => onSelect(event, item.id)}
          className="landing-link"
        >
          {item.label}
        </a>
      ))}
    </nav>
  );
}
