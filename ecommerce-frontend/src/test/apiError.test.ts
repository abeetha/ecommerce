import { AxiosError, AxiosHeaders } from 'axios';
import { describe, expect, it } from 'vitest';
import { API_BASE_URL, parseApiError } from '../api/client';
import type { ApiErrorResponse } from '../types/api';

function buildAxiosError(status: number, body: ApiErrorResponse): AxiosError<ApiErrorResponse> {
  const headers = new AxiosHeaders();
  return new AxiosError<ApiErrorResponse>(
    body.message,
    'ERR_BAD_REQUEST',
    { headers },
    {},
    {
      status,
      statusText: body.error,
      headers,
      config: { headers },
      data: body,
    },
  );
}

describe('parseApiError', () => {
  it('extracts structured backend ApiErrorResponse with field errors', () => {
    const axiosErr = buildAxiosError(400, {
      timestamp: '2026-11-29T12:00:00Z',
      status: 400,
      error: 'Bad Request',
      code: 'VALIDATION_ERROR',
      message: 'Request validation failed. Please check the highlighted fields.',
      path: '/api/v1/orders',
      fieldErrors: {
        customerEmail: 'Please provide a valid email address',
        customerPhone: 'Customer phone is required',
      },
    });

    const parsed = parseApiError(axiosErr);

    expect(parsed.status).toBe(400);
    expect(parsed.code).toBe('VALIDATION_ERROR');
    expect(parsed.message).toContain('Request validation failed');
    expect(parsed.fieldErrors).toEqual({
      customerEmail: 'Please provide a valid email address',
      customerPhone: 'Customer phone is required',
    });
    expect(parsed.isNetworkError).toBe(false);
  });

  it('extracts domain conflict errors such as INSUFFICIENT_STOCK', () => {
    const axiosErr = buildAxiosError(409, {
      timestamp: '2026-11-29T12:00:00Z',
      status: 409,
      error: 'Conflict',
      code: 'INSUFFICIENT_STOCK',
      message: "Insufficient stock for 'ProBook 15' (SKU: SKU-LAPTOP-PRO15). Requested: 5, available: 2",
      path: '/api/v1/orders',
      fieldErrors: null,
    });

    const parsed = parseApiError(axiosErr);

    expect(parsed.status).toBe(409);
    expect(parsed.code).toBe('INSUFFICIENT_STOCK');
    expect(parsed.message).toContain('Requested: 5, available: 2');
    expect(parsed.fieldErrors).toBeNull();
  });

  it('identifies network errors when the backend is unreachable', () => {
    const networkErr = new AxiosError('Network Error', 'ERR_NETWORK');

    const parsed = parseApiError(networkErr);

    expect(parsed.isNetworkError).toBe(true);
    expect(parsed.code).toBe('NETWORK_ERROR');
    expect(parsed.status).toBeNull();
    expect(parsed.message).toContain(API_BASE_URL);
  });
});
