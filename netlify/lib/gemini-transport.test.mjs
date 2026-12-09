import { afterEach, describe, expect, it, vi } from 'vitest';
import handler, { resolveGeminiTransport } from '../functions/ai-estimate.mjs';

const direct = { AI_GEMINI_ZERO_COST_VERIFIED: 'true', GEMINI_API_KEY: 'test-direct' };
const managed = {
  AI_GEMINI_TRANSPORT: 'netlify-managed',
  AI_NETLIFY_CREDIT_BUDGET_VERIFIED: 'true',
  NETLIFY_AI_GATEWAY_KEY: 'test-managed',
  NETLIFY_AI_GATEWAY_URL: 'https://synthetic.netlify.com',
  AI_NETLIFY_GEMINI_MODEL: 'gemini-3.8-flash',
  GEMINI_API_KEY: 'test-direct'
};

describe('Gemini transport: fail-closed, no real inference', () => {
  it.each([
    [{}, 'DIRECT_FREE_TIER_UNVERIFIED'],
    [{ ...direct, AI_GEMINI_ZERO_COST_VERIFIED: 'TRUE' }, 'DIRECT_FREE_TIER_UNVERIFIED'],
    [{ AI_GEMINI_ZERO_COST_VERIFIED: 'true' }, 'DIRECT_KEY_MISSING'],
    [{ ...direct, GEMINI_MODEL: '../unsafe' }, 'MODEL_INVALID'],
    [{ AI_GEMINI_TRANSPORT: 'other' }, 'ROUTE_INVALID'],
    [{ ...managed, AI_NETLIFY_CREDIT_BUDGET_VERIFIED: 'false' }, 'NETLIFY_BUDGET_UNVERIFIED'],
    [{ ...managed, NETLIFY_AI_GATEWAY_KEY: '' }, 'NETLIFY_RUNTIME_MISSING'],
    [{ ...managed, NETLIFY_AI_GATEWAY_URL: '', NETLIFY_AI_GATEWAY_BASE_URL: '' }, 'NETLIFY_RUNTIME_MISSING'],
    [{ ...managed, NETLIFY_AI_GATEWAY_URL: 'https://generativelanguage.googleapis.com' }, 'NETLIFY_ENDPOINT_UNVERIFIED'],
    [{ ...managed, NETLIFY_AI_GATEWAY_URL: 'https://netlify.com.attacker.example' }, 'NETLIFY_ENDPOINT_UNVERIFIED'],
    [{ ...managed, NETLIFY_AI_GATEWAY_URL: 'http://synthetic.netlify.com' }, 'NETLIFY_ENDPOINT_UNVERIFIED'],
    [{ ...managed, AI_NETLIFY_GEMINI_MODEL: '' }, 'NETLIFY_MODEL_UNVERIFIED'],
  ])('rejects unverified config %#', (env, code) => {
    expect(resolveGeminiTransport(env)).toMatchObject({ ok: false, code });
  });
  it('preserves the direct Gemini route', () => {
    expect(resolveGeminiTransport(direct)).toMatchObject({
      ok: true, route: 'direct', apiKey: 'test-direct',
      url: 'https://generativelanguage.googleapis.com/v1beta/models/gemini-4-hydrogen:generateContent'
    });
  });
  it('uses only the managed key on the explicitly selected candidate route', () => {
    expect(resolveGeminiTransport(managed)).toMatchObject({
      ok: true, route: 'netlify-managed', apiKey: 'test-managed',
      url: 'https://synthetic.netlify.com/v1beta/models/gemini-3.8-flash:generateContent'
    });
  });
});

describe('AI endpoint gate (mocked network)', () => {
  afterEach(() => { vi.unstubAllEnvs(); vi.unstubAllGlobals(); });
  it('does not touch network if direct cost gate is false', async () => {
    vi.stubEnv('AI_GEMINI_TRANSPORT', 'direct');
    vi.stubEnv('AI_GEMINI_ZERO_COST_VERIFIED', 'false');
    const fetchSpy = vi.fn();
    vi.stubGlobal('fetch', fetchSpy);
    const result = await handler(new Request('https://example.invalid', { method: 'POST' }));
    expect(result.status).toBe(503);
    expect((await result.json()).code).toBe('DIRECT_FREE_TIER_UNVERIFIED');
    expect(fetchSpy).not.toHaveBeenCalled();
  });
  it('does not touch network if managed budget gate is false', async () => {
    vi.stubEnv('AI_GEMINI_TRANSPORT', 'netlify-managed');
    vi.stubEnv('AI_NETLIFY_CREDIT_BUDGET_VERIFIED', 'false');
    const fetchSpy = vi.fn();
    vi.stubGlobal('fetch', fetchSpy);
    const result = await handler(new Request('https://example.invalid', { method: 'POST' }));
    expect(result.status).toBe(503);
    expect((await result.json()).code).toBe('NETLIFY_BUDGET_UNVERIFIED');
    expect(fetchSpy).not.toHaveBeenCalled();
  });
});
