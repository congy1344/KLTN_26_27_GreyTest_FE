// @vitest-environment jsdom

import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { act, renderHook, waitFor } from '@testing-library/react';
import type { ReactNode } from 'react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import type { TestCase } from '../types';
import { useApproveTestCases, useCreateTestCase, useUpdateTestCase } from './useTestCases';

const api = vi.hoisted(() => ({
  approveTestCases: vi.fn(),
  createTestCase: vi.fn(),
  deleteTestCase: vi.fn(),
  fetchTestCases: vi.fn(),
  generateTestCases: vi.fn(),
  updateTestCase: vi.fn(),
}));

vi.mock('../api/test-case-api', () => api);

const sampleCase: TestCase = {
  id: 1,
  testPlanId: 10,
  caseCode: 'TC-001',
  testType: 'EXCEPTION',
  description: 'Từ chối đơn giá null.',
  preconditions: 'unitPrice = null',
  testData: {},
  expectedResult: 'Thông điệp cũ',
  priority: 'HIGH',
  traceSource: 'BR-001 -> TP-001',
  status: 'APPROVED',
  isModified: false,
  createdAt: null,
};

describe('useTestCases cache synchronization', () => {
  afterEach(() => vi.clearAllMocks());

  it('updates scoped test-cases cache immediately and invalidates downstream queries on edit', async () => {
    const updated: TestCase = {
      ...sampleCase,
      expectedResult: 'Ném IllegalArgumentException với thông điệp "Ko được null".',
      status: 'PENDING_REVIEW',
      isModified: true,
    };
    api.updateTestCase.mockResolvedValue(updated);

    const client = new QueryClient({ defaultOptions: { queries: { retry: false, staleTime: 30_000 } } });
    const scopedKey = ['test-cases', 5, 'src/main/java/PricingService.java'];
    client.setQueryData(scopedKey, [sampleCase]);
    client.setQueryData(['unit-tests', 5, 'src/main/java/PricingService.java'], [{ id: 99, testCaseId: 1 }]);
    client.setQueryData(['unit-test-files', 5, 'src/main/java/PricingService.java'], [{ filePath: 'PricingServiceTest.java' }]);
    client.setQueryData(['traceability', 5, 'src/main/java/PricingService.java'], { rows: [], uncoveredRules: [] });
    client.setQueryData(['report', 5, 'markdown', 'src/main/java/PricingService.java'], '# old');
    client.setQueryData(['projects'], [{ id: 5 }]);

    const wrapper = ({ children }: { children: ReactNode }) => (
      <QueryClientProvider client={client}>{children}</QueryClientProvider>
    );
    const { result, unmount } = renderHook(() => useUpdateTestCase(5), { wrapper });

    await act(async () => {
      await result.current.mutateAsync({
        caseId: 1,
        input: {
          testType: 'EXCEPTION',
          priority: 'HIGH',
          description: updated.description,
          preconditions: updated.preconditions ?? '',
          expectedResult: updated.expectedResult,
          testData: {},
          traceSource: updated.traceSource,
        },
      });
    });

    expect(client.getQueryData<TestCase[]>(scopedKey)?.[0]?.expectedResult).toBe(updated.expectedResult);
    expect(client.getQueryData<TestCase[]>(scopedKey)?.[0]?.status).toBe('PENDING_REVIEW');
    await waitFor(() => {
      expect(client.getQueryState(scopedKey)?.isInvalidated).toBe(true);
      expect(client.getQueryState(['unit-tests', 5, 'src/main/java/PricingService.java'])?.isInvalidated).toBe(true);
      expect(client.getQueryState(['unit-test-files', 5, 'src/main/java/PricingService.java'])?.isInvalidated).toBe(true);
      expect(client.getQueryState(['traceability', 5, 'src/main/java/PricingService.java'])?.isInvalidated).toBe(true);
      expect(client.getQueryState(['report', 5, 'markdown', 'src/main/java/PricingService.java'])?.isInvalidated).toBe(true);
      expect(client.getQueryState(['projects'])?.isInvalidated).toBe(true);
    });

    unmount();
    client.clear();
  });

  it('invalidates all test-cases scopes and downstream unit-test/traceability caches on create and approve', async () => {
    api.createTestCase.mockResolvedValue({ ...sampleCase, id: 2, caseCode: 'TC-002', status: 'PENDING_REVIEW' });
    api.approveTestCases.mockResolvedValue([sampleCase]);

    const client = new QueryClient({ defaultOptions: { queries: { retry: false, staleTime: 30_000 } } });
    client.setQueryData(['test-cases', 5, 'auto'], [sampleCase]);
    client.setQueryData(['unit-tests', 5, '.'], []);
    client.setQueryData(['traceability', 5, '.'], { rows: [], uncoveredRules: [] });

    const wrapper = ({ children }: { children: ReactNode }) => (
      <QueryClientProvider client={client}>{children}</QueryClientProvider>
    );
    const { result, unmount } = renderHook(
      () => ({ create: useCreateTestCase(5, '.'), approve: useApproveTestCases(5, '.') }),
      { wrapper },
    );

    await act(async () => {
      await result.current.create.mutateAsync({
        testPlanId: 10,
        testType: 'HAPPY_PATH',
        priority: 'MEDIUM',
        description: 'New',
        preconditions: 'Setup',
        expectedResult: 'Ok',
        testData: {},
        traceSource: 'BR-001 -> TP-001',
      });
    });

    expect(client.getQueryState(['test-cases', 5, 'auto'])?.isInvalidated).toBe(true);
    expect(client.getQueryState(['traceability', 5, '.'])?.isInvalidated).toBe(true);

    await act(async () => {
      await result.current.approve.mutateAsync();
    });

    expect(client.getQueryState(['unit-tests', 5, '.'])?.isInvalidated).toBe(true);
    unmount();
    client.clear();
  });
});
