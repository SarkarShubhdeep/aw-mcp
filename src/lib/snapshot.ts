import { fetchBuckets, fetchEvents, watcherFromBucketId } from "./activitywatch.js";
import type {
  Bucket,
  NormalizedEvent,
  RawEvent,
  SnapshotRange,
  SnapshotResult,
  WatcherKind,
} from "./types.js";

const RANGE_MS: Record<SnapshotRange, number> = {
  "5m": 5 * 60 * 1_000,
  "15m": 15 * 60 * 1_000,
  "30m": 30 * 60 * 1_000,
  "1h": 60 * 60 * 1_000,
  "3h": 3 * 60 * 60 * 1_000,
  "1d": 24 * 60 * 60 * 1_000,
  "3d": 3 * 24 * 60 * 60 * 1_000,
  "7d": 7 * 24 * 60 * 60 * 1_000,
};

const PER_BUCKET_EVENT_LIMIT = 2_000;
const COMBINED_EVENT_CAP = 5_000;

function normalizeEvent(e: RawEvent, bucketId: string): NormalizedEvent {
  const data = e.data ?? {};
  const app = pickStringField(data, ["app", "title"]) || "Unknown";
  const title = pickStringField(data, ["title", "app", "url"]) || "";
  const url = pickStringField(data, ["url"]) || undefined;

  return {
    app,
    title,
    ...(url ? { url } : {}),
    timestamp: e.timestamp,
    durationSeconds: Math.max(0, Math.round((e.duration ?? 0) * 1000) / 1000),
    watcher: watcherFromBucketId(bucketId),
    bucketId,
  };
}

function pickStringField(
  data: Record<string, unknown>,
  keys: readonly string[]
): string {
  for (const k of keys) {
    const v = data[k];
    if (typeof v === "string" && v.trim()) return v;
  }
  return "";
}

function buildSummary(events: readonly NormalizedEvent[]) {
  const totals = new Map<string, number>();
  for (const e of events) {
    totals.set(e.app, (totals.get(e.app) ?? 0) + e.durationSeconds);
  }
  return Array.from(totals, ([app, totalDurationSeconds]) => ({
    app,
    totalDurationSeconds,
  })).sort((a, b) => b.totalDurationSeconds - a.totalDurationSeconds);
}

function selectEnabledBuckets(
  buckets: readonly Bucket[],
  enabledWatchers: readonly WatcherKind[]
): Bucket[] {
  const enabled = new Set(enabledWatchers);
  return buckets.filter((b) => enabled.has(watcherFromBucketId(b.id)));
}

export async function buildSnapshot(
  range: SnapshotRange,
  watchers: WatcherKind[] = ["window", "web", "vscode", "afk"]
): Promise<SnapshotResult> {
  const buckets = await fetchBuckets();
  if (buckets.length === 0) {
    throw new Error("No ActivityWatch buckets found.");
  }

  const enabledBuckets = selectEnabledBuckets(buckets, watchers);
  if (enabledBuckets.length === 0) {
    throw new Error("No buckets match the enabled watchers.");
  }

  const end = new Date();
  const start = new Date(end.getTime() - RANGE_MS[range]);
  const startIso = start.toISOString();
  const endIso = end.toISOString();

  const perBucket = await Promise.all(
    enabledBuckets.map(async (b) => {
      const raw = await fetchEvents(b.id, {
        start: startIso,
        end: endIso,
        limit: PER_BUCKET_EVENT_LIMIT,
      });
      return raw.map((e) => normalizeEvent(e, b.id));
    })
  );

  const combined = perBucket.flat();

  combined.sort(
    (a, b) => new Date(b.timestamp).getTime() - new Date(a.timestamp).getTime()
  );

  const truncated = combined.length > COMBINED_EVENT_CAP;
  const events = truncated ? combined.slice(0, COMBINED_EVENT_CAP) : combined;

  return {
    range: {
      preset: range,
      start: startIso,
      end: endIso,
    },
    bucketIds: enabledBuckets.map((b) => b.id),
    eventCount: events.length,
    events,
    summary: buildSummary(events),
    truncated,
  };
}
