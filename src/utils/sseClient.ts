export async function postSseJson<T>(
  url: string,
  payload: unknown,
  onProgress?: (message: string) => void
): Promise<T> {
  const resp = await fetch(url, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(payload),
  });

  const contentType = (resp.headers.get('content-type') || '').toLowerCase();

  if (contentType.includes('text/event-stream') && resp.body) {
    const reader = resp.body.getReader();
    const decoder = new TextDecoder();
    let buffer = '';
    let finalResult: T | null = null;

    while (true) {
      const { value, done } = await reader.read();
      if (done) break;
      buffer += decoder.decode(value, { stream: true });

      const chunks = buffer.split('\n\n');
      buffer = chunks.pop() || '';

      for (const chunk of chunks) {
        const lines = chunk
          .split('\n')
          .map((l) => l.trim())
          .filter((l) => l.startsWith('data:'));

        for (const line of lines) {
          const jsonText = line.slice(5).trim();
          if (!jsonText) continue;
          let evt: any;
          try {
            evt = JSON.parse(jsonText);
          } catch {
            continue;
          }

          if (evt.type === 'progress' && evt.message && onProgress) {
            onProgress(String(evt.message));
          } else if (evt.type === 'error') {
            throw new Error(evt.error || 'Ralat pelayan semasa memproses permintaan AI.');
          } else if (evt.type === 'result') {
            finalResult = evt.data as T;
          }
        }
      }
    }

    if (finalResult !== null) {
      return finalResult;
    }
    throw new Error('Sambungan terputus sebelum hasil RPH diterima. Sila cuba lagi.');
  }

  if (contentType.includes('application/json')) {
    const data = await resp.json();
    if (!resp.ok) {
      throw new Error(data?.error || `Ralat pelayan (${resp.status}).`);
    }
    return data as T;
  }

  // Fallback for non-JSON responses (e.g. HTML 502/504 gateway pages)
  await resp.text().catch(() => '');
  throw new Error(
    `Pelayan mengembalikan respons tidak sah (Kod ${resp.status}). Sila cuba semula sebentar lagi.`
  );
}
