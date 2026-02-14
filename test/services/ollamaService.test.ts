import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';
import { getFingerBriefing } from '../../ollamaService';
import { fetchPortData } from '../../services/mockData';

const OLLAMA_URL = 'http://localhost:11434/api/generate';
const MODEL = 'qwen3:8b';

describe('ollamaService - getFingerBriefing', () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  afterEach(() => {
    vi.restoreAllMocks();
  });

  it('should call the Ollama REST endpoint with POST', async () => {
    const mockFetch = vi.fn().mockResolvedValue({
      ok: true,
      json: async () => ({ response: 'Increase crane speed on T21.' }),
    });
    vi.stubGlobal('fetch', mockFetch);

    const data = fetchPortData();
    await getFingerBriefing(data, '2');

    expect(mockFetch).toHaveBeenCalledTimes(1);
    expect(mockFetch).toHaveBeenCalledWith(
      OLLAMA_URL,
      expect.objectContaining({ method: 'POST' }),
    );
  });

  it('should include the target finger number in the prompt', async () => {
    const mockFetch = vi.fn().mockResolvedValue({
      ok: true,
      json: async () => ({ response: 'Deploy more AGVs.' }),
    });
    vi.stubGlobal('fetch', mockFetch);

    const data = fetchPortData();
    await getFingerBriefing(data, '3');

    const callBody = JSON.parse(mockFetch.mock.calls[0][1].body);
    expect(callBody.prompt).toContain('Finger 3');
  });

  it('should use qwen3:8b model with stream: false', async () => {
    const mockFetch = vi.fn().mockResolvedValue({
      ok: true,
      json: async () => ({ response: 'OK' }),
    });
    vi.stubGlobal('fetch', mockFetch);

    const data = fetchPortData();
    await getFingerBriefing(data, '2');

    const callBody = JSON.parse(mockFetch.mock.calls[0][1].body);
    expect(callBody.model).toBe(MODEL);
    expect(callBody.stream).toBe(false);
  });

  it('should return the trimmed Ollama response string', async () => {
    const mockFetch = vi.fn().mockResolvedValue({
      ok: true,
      json: async () => ({ response: '  Prioritise T31 yard block clearance now.  ' }),
    });
    vi.stubGlobal('fetch', mockFetch);

    const data = fetchPortData();
    const result = await getFingerBriefing(data, '3');

    expect(result).toBe('Prioritise T31 yard block clearance now.');
  });

  it('should return fallback message when Ollama is unreachable', async () => {
    vi.stubGlobal('fetch', vi.fn().mockRejectedValue(new Error('ECONNREFUSED')));

    const data = fetchPortData();
    const result = await getFingerBriefing(data, '2');

    expect(result).toContain('unavailable');
  });

  it('should return fallback when Ollama returns a non-ok HTTP status', async () => {
    vi.stubGlobal('fetch', vi.fn().mockResolvedValue({
      ok: false,
      status: 503,
    }));

    const data = fetchPortData();
    const result = await getFingerBriefing(data, '2');

    expect(result).toContain('unavailable');
  });

  it('should return fallback when response.response is empty', async () => {
    const mockFetch = vi.fn().mockResolvedValue({
      ok: true,
      json: async () => ({ response: '' }),
    });
    vi.stubGlobal('fetch', mockFetch);

    const data = fetchPortData();
    const result = await getFingerBriefing(data, '2');

    // Empty string after trim → fallback text
    expect(result).toBe('No recommendation available.');
  });

  it('should include GMPH and AGV SOC context in the prompt body', async () => {
    const mockFetch = vi.fn().mockResolvedValue({
      ok: true,
      json: async () => ({ response: 'OK' }),
    });
    vi.stubGlobal('fetch', mockFetch);

    const data = fetchPortData();
    await getFingerBriefing(data, '2');

    const callBody = JSON.parse(mockFetch.mock.calls[0][1].body);
    // Prompt should mention GMPH and AGV battery context
    expect(callBody.prompt).toMatch(/GMPH/i);
    expect(callBody.prompt).toMatch(/AGV/i);
  });
});
