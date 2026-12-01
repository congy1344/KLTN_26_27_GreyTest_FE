// @vitest-environment jsdom

import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { act, renderHook, waitFor } from '@testing-library/react';
import type { ReactNode } from 'react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import type { TestPlan } from '../types';
import { useUpdateTestPlan } from './useTestPlans';

const api = vi.hoisted(() => ({
  approveTestPlans: vi.fn(),
  createTestPlan: vi.fn(),
  deleteTestPlan: vi.fn(),
  fetchTestPlans: vi.fn(),
  generateTestPlans: vi.fn(),
  updateTestPlan: vi.fn(),
}));

vi.mock('../api/test-plan-api', () => api);

const samplePlan: TestPlan = {
  id: 10,
  projectId: 5,
  businessRuleId: 1,
  coveredRuleIds: [1],
  planCode: 'TP-001',
  title: 'Old plan title',
  description: 'Old description',
  testType: 'HAPPY_PATH',
  status: 'APPROVED',
  isModified: false,
  createdAt: '',
};

describe('useTestPlans cache synchronization', () => {
  afterEach(() => vi.clearAllMocks());

  it('updates scoped test-plans cache immediately and invalidates downstream caches on edit', async () => {
    const updated: TestPlan = {
      ...samplePlan,
      title: 'Updated plan title',
      status: 'PENDING_REVIEW',
      isModified: true,
    };
    api.updateTestPlan.mockResolvedValue(updated);

    const client = new QueryClient({ defaultOptions: { queries: { retry: false, staleTime: 30_000 } } });
    const scopedKey = ['test-plans', 5, '.'];
    client.setQueryData(scopedKey, [samplePlan]);
    client.setQueryData(['test-cases', 5, '.'], []);
    client.setQueryData(['unit-tests', 5, '.'], []);
    client.setQueryData(['traceability', 5, '.'], { rows: [], uncoveredRules: [] });
    client.setQueryData(['report', 5, 'markdown', '.'], '# old');

    const wrapper = ({ children }: { children: ReactNode }) => (
      <QueryClientProvider client={client}>{children}</QueryClientProvider>
    );
    const { result, unmount } = renderHook(() => useUpdateTestPlan(5), { wrapper });

    await act(async () => {
      await result.current.mutateAsync({
        planId: 10,
        input: {
          businessRuleId: 1,
          title: updated.title,
          description: updated.description,
          testType: updated.testType,
        },
      });
    });

    expect(client.getQueryData<TestPlan[]>(scopedKey)?.[0]?.title).toBe('Updated plan title');
    await waitFor(() => {
      expect(client.getQueryState(['test-cases', 5, '.'])?.isInvalidated).toBe(true);
      expect(client.getQueryState(['unit-tests', 5, '.'])?.isInvalidated).toBe(true);
      expect(client.getQueryState(['traceability', 5, '.'])?.isInvalidated).toBe(true);
      expect(client.getQueryState(['report', 5, 'markdown', '.'])?.isInvalidated).toBe(true);
    });

    unmount();
    client.clear();
  });
});
