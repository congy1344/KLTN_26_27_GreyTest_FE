// @vitest-environment jsdom

import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { act, renderHook, waitFor } from '@testing-library/react';
import type { ReactNode } from 'react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import type { BusinessRule } from '../types';
import { useReviewBusinessRules, useUpdateBusinessRule } from './useBusinessRules';

const api = vi.hoisted(() => ({
  acceptBusinessRuleSuggestion: vi.fn(),
  approveBusinessRules: vi.fn(),
  createBusinessRule: vi.fn(),
  deleteBusinessRule: vi.fn(),
  fetchBusinessRules: vi.fn(),
  generateBusinessRules: vi.fn(),
  reviewBusinessRules: vi.fn(),
  updateBusinessRule: vi.fn(),
}));

vi.mock('../api/business-rule-api', () => api);

const sampleRule: BusinessRule = {
  id: 1,
  projectId: 5,
  methodId: 11,
  ruleCode: 'BR-001',
  description: 'Old rule',
  reviewNote: null,
  suggestedDescription: null,
  source: 'AI_GENERATED',
  status: 'APPROVED',
  isModified: false,
  createdAt: '',
  updatedAt: '',
  sourceBranchId: 'IF-1',
};

describe('useBusinessRules cache synchronization', () => {
  afterEach(() => vi.clearAllMocks());

  it('updates scoped business-rules cache immediately and invalidates traceability/coverage/report on edit', async () => {
    const updated: BusinessRule = {
      ...sampleRule,
      description: 'Updated rule',
      status: 'PENDING_REVIEW',
      isModified: true,
      source: 'USER_MODIFIED',
    };
    api.updateBusinessRule.mockResolvedValue(updated);

    const client = new QueryClient({ defaultOptions: { queries: { retry: false, staleTime: 30_000 } } });
    const scopedKey = ['business-rules', 5, '.'];
    client.setQueryData(scopedKey, [sampleRule]);
    client.setQueryData(['traceability', 5, '.'], { rows: [{ ruleId: 1 }], uncoveredRules: [] });
    client.setQueryData(['coverage', 5, '.'], {});
    client.setQueryData(['report', 5, 'markdown', '.'], '# old');

    const wrapper = ({ children }: { children: ReactNode }) => (
      <QueryClientProvider client={client}>{children}</QueryClientProvider>
    );
    const { result, unmount } = renderHook(() => useUpdateBusinessRule(5), { wrapper });

    await act(async () => {
      await result.current.mutateAsync({ rule: sampleRule, description: 'Updated rule' });
    });

    expect(client.getQueryData<BusinessRule[]>(scopedKey)?.[0]?.description).toBe('Updated rule');
    await waitFor(() => {
      expect(client.getQueryState(['traceability', 5, '.'])?.isInvalidated).toBe(true);
      expect(client.getQueryState(['coverage', 5, '.'])?.isInvalidated).toBe(true);
      expect(client.getQueryState(['report', 5, 'markdown', '.'])?.isInvalidated).toBe(true);
    });

    unmount();
    client.clear();
  });

  it('invalidates user quota and all business-rules scopes after AI review', async () => {
    api.reviewBusinessRules.mockResolvedValue({ reviewedRules: [], suggestedRules: [] });

    const client = new QueryClient({ defaultOptions: { queries: { retry: false, staleTime: 30_000 } } });
    client.setQueryData(['business-rules', 5, 'auto'], [sampleRule]);
    client.setQueryData(['user', 'quota'], { used: 1, limit: 100 });

    const wrapper = ({ children }: { children: ReactNode }) => (
      <QueryClientProvider client={client}>{children}</QueryClientProvider>
    );
    const { result, unmount } = renderHook(() => useReviewBusinessRules(5, '.'), { wrapper });

    await act(async () => {
      await result.current.mutateAsync();
    });

    expect(client.getQueryState(['business-rules', 5, 'auto'])?.isInvalidated).toBe(true);
    expect(client.getQueryState(['user', 'quota'])?.isInvalidated).toBe(true);
    unmount();
    client.clear();
  });
});
