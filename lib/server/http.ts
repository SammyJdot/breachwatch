const DEFAULT_TIMEOUT = 12000;

type NextFetchInit = RequestInit & {
  next?: {
    revalidate?: number;
  };
};

function wait(ms: number): Promise<void> {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

export async function fetchWithBackoff(
  url: string,
  init: NextFetchInit = {},
  retries = 3,
  timeoutMs = DEFAULT_TIMEOUT
): Promise<Response> {
  let lastError: unknown;

  for (let attempt = 0; attempt <= retries; attempt += 1) {
    const controller = new AbortController();
    const timeout = setTimeout(() => controller.abort(), timeoutMs);

    try {
      const response = await fetch(url, {
        ...init,
        signal: controller.signal,
        headers: {
          Accept: 'application/json',
          ...(init.headers || {})
        }
      });
      clearTimeout(timeout);

      if (response.ok) return response;

      const retryable = response.status === 429 || response.status >= 500;
      if (!retryable || attempt === retries) {
        throw new Error(`Request failed (${response.status}) ${url}`);
      }

      const delayMs = 400 * 2 ** attempt;
      console.warn(`[breachwatch] retrying ${url} in ${delayMs}ms (status ${response.status})`);
      await wait(delayMs);
    } catch (error) {
      clearTimeout(timeout);
      lastError = error;
      if (attempt === retries) break;
      const delayMs = 400 * 2 ** attempt;
      console.warn(`[breachwatch] transient fetch error for ${url}, retry in ${delayMs}ms`, error);
      await wait(delayMs);
    }
  }

  throw lastError instanceof Error ? lastError : new Error('Unknown fetch failure');
}


