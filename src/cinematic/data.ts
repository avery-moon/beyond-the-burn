import { useEffect, useState } from 'react';
import { publicUrl } from '../shared';

export type TimelineDay = { day: number; density: number; solar: number; pm25: number; validHours: number };
export const densities = ['No smoke mapped', 'Light', 'Medium', 'Heavy'];
export const isoSlides = 'https://www.iso-ne.com/static-assets/documents/100038/system-and-market-ops-report-aug-2026.pdf';

export function useReelData<T>(file: string) {
  const [result, setResult] = useState<{ data?: T; failed?: boolean }>({});
  useEffect(() => {
    const request = new AbortController();
    fetch(publicUrl(`data/cinematic/${file}`), { signal: request.signal })
      .then(response => {
        if (!response.ok) throw new Error('Unable to load the dataset');
        return response.json();
      })
      .then(data => { if (!request.signal.aborted) setResult({ data }); })
      .catch(() => { if (!request.signal.aborted) setResult({ failed: true }); });
    return () => request.abort();
  }, [file]);
  return result;
}
