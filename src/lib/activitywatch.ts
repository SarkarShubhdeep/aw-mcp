import type { Bucket, RawEvent, WatcherKind } from "./types.js";

const DEFAULT_BASE_URL = "http://localhost:5600/api/0";

export class ActivityWatchError extends Error {
  constructor(
    message: string,
    readonly status?: number
  ) {
    super(message);
    this.name = "ActivityWatchError";
  }
}

function getBaseUrl(): string {
  const url = process.env.ACTIVITYWATCH_BASE_URL || DEFAULT_BASE_URL;
  return url.replace(/\/+$/, "");
}

function createSignal(timeoutMs: number): AbortSignal {
  return AbortSignal.timeout(timeoutMs);
}

export async function fetchBuckets(
  options: { timeoutMs?: number } = {}
): Promise<Bucket[]> {
  const { timeoutMs = 5_000 } = options;
  const url = `${getBaseUrl()}/buckets`;

  let res: Response;
  try {
    res = await fetch(url, {
      cache: "no-store",
      signal: createSignal(timeoutMs),
    });
  } catch (err) {
    throw new ActivityWatchError(
      `Could not reach ActivityWatch at ${getBaseUrl()}: ${(err as Error).message}`
    );
  }

  if (!res.ok) {
    throw new ActivityWatchError(
      `ActivityWatch buckets request failed (${res.status})`,
      res.status
    );
  }

  const body = (await res.json()) as Record<string, Bucket>;
  return Object.entries(body).map(([id, b]) => ({
    id,
    type: b.type,
    client: b.client,
    hostname: b.hostname,
  }));
}

export async function fetchEvents(
  bucketId: string,
  args: {
    start: string;
    end: string;
    limit: number;
    timeoutMs?: number;
  }
): Promise<RawEvent[]> {
  const { start, end, limit, timeoutMs = 12_000 } = args;
  const params = new URLSearchParams({
    start,
    end,
    limit: String(limit),
  });

  const url = `${getBaseUrl()}/buckets/${encodeURIComponent(bucketId)}/events?${params}`;

  let res: Response;
  try {
    res = await fetch(url, {
      cache: "no-store",
      signal: createSignal(timeoutMs),
    });
  } catch (err) {
    throw new ActivityWatchError(
      `Could not reach ActivityWatch at ${getBaseUrl()}: ${(err as Error).message}`
    );
  }

  if (!res.ok) {
    throw new ActivityWatchError(
      `ActivityWatch events request failed (${res.status}) for ${bucketId}`,
      res.status
    );
  }

  return (await res.json()) as RawEvent[];
}

export function watcherFromBucketId(bucketId: string): WatcherKind {
  const id = bucketId.toLowerCase();
  if (id.includes("aw-watcher-window")) return "window";
  if (id.includes("aw-watcher-web")) return "web";
  if (id.includes("aw-watcher-vscode")) return "vscode";
  if (id.includes("aw-watcher-afk")) return "afk";
  return "other";
}
