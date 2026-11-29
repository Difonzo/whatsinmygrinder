interface ErrorBody {
  error?: unknown;
}

export async function requestJson<T>(url: string, init: RequestInit, timeoutMs = 15_000): Promise<T> {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), timeoutMs);
  try {
    const response = await fetch(url, { ...init, signal: controller.signal });
    const text = await response.text();
    let body: unknown = null;
    try {
      body = text ? JSON.parse(text) : null;
    } catch {
      body = null;
    }
    if (!response.ok) {
      const message =
        body && typeof body === 'object' && typeof (body as ErrorBody).error === 'string'
          ? ((body as ErrorBody).error as string)
          : `Request failed (${response.status}).`;
      throw new Error(message);
    }
    if (body === null) throw new Error('The server returned an invalid response.');
    return body as T;
  } catch (error) {
    if (error instanceof DOMException && error.name === 'AbortError') {
      throw new Error('The request timed out. Is the local server still running?', { cause: error });
    }
    if (error instanceof TypeError) {
      throw new Error('The local server is not reachable.', { cause: error });
    }
    throw error;
  } finally {
    clearTimeout(timer);
  }
}
