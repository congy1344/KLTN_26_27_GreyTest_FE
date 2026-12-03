// @vitest-environment jsdom

import '@testing-library/jest-dom/vitest';
import { cleanup, fireEvent, render, screen, within } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { AxiosError } from 'axios';
import { ReportPanel } from './ReportPanel';
import { LanguageProvider } from '../../../shared/i18n/language';
import { LanguageToggle } from '../../../shared/components/LanguageToggle';

const mockUseReportExport = vi.fn();

vi.mock('../hooks/useReport', async (importOriginal) => ({
  ...(await importOriginal<typeof import('../hooks/useReport')>()),
  useReportExport: (projectId: number, format: string) => mockUseReportExport(projectId, format),
}));

function renderReportPanel(props: { projectId: number; servicePath?: string }) {
  const client = new QueryClient({
    defaultOptions: { queries: { retry: false } },
  });
  return render(
    <QueryClientProvider client={client}>
      <ReportPanel {...props} />
    </QueryClientProvider>,
  );
}

afterEach(() => {
  cleanup();
  localStorage.removeItem('greytest.language');
  vi.clearAllMocks();
  vi.restoreAllMocks();
  vi.unstubAllGlobals();
});

const jsonBody = JSON.stringify({
  projectName: 'Demo',
  requirementCoverage: 92,
  lineCoverage: 80,
  branchCoverage: 75,
  totalUnitTests: 12,
  traceability: [{}, {}, {}],
  coverageGaps: [],
  uncoveredRuleCodes: [],
  testRun: { status: 'TESTS_FAILED', tests: 12, passed: 10, failed: 2, message: 'x' },
});

function stubExports(markdown = '# GreyTest Report — Demo') {
  mockUseReportExport.mockImplementation((_projectId: number, format: string) => ({
    data: format === 'json' ? jsonBody : markdown,
    isLoading: false,
    isError: false,
    error: null,
    refetch: vi.fn(),
  }));
}

describe('ReportPanel', () => {
  it('shows branch coverage and the latest test run in the summary cards', () => {
    stubExports();
    renderReportPanel({ projectId: 5 });
    expect(screen.getByText('75%')).toBeInTheDocument();
    expect(screen.getByText('10/12')).toBeInTheDocument();
    expect(screen.getByText('2 test không đạt')).toBeInTheDocument();
  });

  it('explains why the summary cards are empty when the JSON report fails', () => {
    mockUseReportExport.mockImplementation((_projectId: number, format: string) => format === 'json'
      ? { data: undefined, isLoading: false, isError: true, refetch: vi.fn(),
        error: new AxiosError('Request failed', '400', undefined, undefined, { data: JSON.stringify({ message: 'Chỉ xuất báo cáo sau khi đã phân tích coverage.' }), status: 400, statusText: '', headers: {}, config: {} } as never) }
      : { data: '# r', isLoading: false, isError: false, error: null, refetch: vi.fn() });
    renderReportPanel({ projectId: 5 });
    expect(screen.getByText('Chỉ xuất báo cáo sau khi đã phân tích coverage.')).toBeInTheDocument();
  });

  it('updates status tags in an already rendered markdown report when language changes', () => {
    stubExports('# Report\n\n## Results\n\n| Status | Priority |\n| --- | --- |\n| APPROVED | HIGH |');
    const client = new QueryClient({ defaultOptions: { queries: { retry: false } } });
    render(<LanguageProvider><LanguageToggle /><QueryClientProvider client={client}><ReportPanel projectId={7} /></QueryClientProvider></LanguageProvider>);
    expect(screen.getByText('Đã duyệt')).toBeVisible();
    expect(screen.getByText('Cao')).toBeVisible();
    fireEvent.click(screen.getByRole('button', { name: 'EN' }));
    expect(screen.getByText('Approved')).toBeVisible();
    expect(screen.getByText('High')).toBeVisible();
    expect(screen.queryByText('Đã duyệt')).not.toBeInTheDocument();
  });

  it('renders backend markdown and switches to JSON', () => {
    stubExports('# GreyTest Report\n\n## Coverage Overview\n\n| Metric | Value |\n| --- | --- |\n| Requirement Coverage | 100% |');

    renderReportPanel({ projectId: 7 });

    expect(screen.getByRole('heading', { name: 'GreyTest Report', level: 1 })).toBeInTheDocument();
    expect(screen.getByRole('heading', { name: 'Coverage Overview', level: 2 })).toBeInTheDocument();
    expect(screen.queryByText('Mở rộng')).not.toBeInTheDocument();
    expect(screen.queryByText('Thu gọn')).not.toBeInTheDocument();
    expect(screen.getByRole('table')).toHaveTextContent('Requirement Coverage');
    expect(screen.getByText('92%')).toBeInTheDocument();
    expect(screen.getByText('12')).toBeInTheDocument();

    const formatGroup = screen.getByRole('group', { name: /Report format/i });
    fireEvent.click(within(formatGroup).getByRole('button', { name: /JSON/i }));

    expect(within(formatGroup).getByRole('button', { name: /JSON/i })).toHaveAttribute('aria-pressed', 'true');
    expect(screen.getByLabelText(/Report preview/i)).toHaveTextContent('"requirementCoverage":92');
  });

  it('does not render remote images from backend markdown', () => {
    stubExports('![tracking](https://tracker.example/pixel.png)');

    renderReportPanel({ projectId: 7 });

    expect(screen.queryByRole('img')).not.toBeInTheDocument();
  });

  it('downloads the active report format with the project-scoped filename', () => {
    stubExports();
    const createObjectURL = vi.fn(() => 'blob:report');
    const revokeObjectURL = vi.fn();
    const click = vi.fn();
    const anchor = document.createElement('a');
    anchor.click = click;
    const originalCreateElement = document.createElement.bind(document);
    vi.stubGlobal('URL', { ...URL, createObjectURL, revokeObjectURL });
    vi.spyOn(document, 'createElement').mockImplementation(((tagName: string, options?: ElementCreationOptions) => (
      tagName === 'a' ? anchor : originalCreateElement(tagName, options)
    )) as typeof document.createElement);

    renderReportPanel({ projectId: 7 });

    const formatGroup = screen.getByRole('group', { name: /Report format/i });
    fireEvent.click(within(formatGroup).getByRole('button', { name: /JSON/i }));
    fireEvent.click(screen.getByRole('button', { name: /Download JSON/i }));

    expect(anchor.download).toBe('greytest-report-7.json');
    expect(anchor.href).toContain('blob:report');
    expect(click).toHaveBeenCalledTimes(1);
    expect(createObjectURL).toHaveBeenCalledWith(expect.any(Blob));
    expect(revokeObjectURL).toHaveBeenCalledWith('blob:report');
  });
});
