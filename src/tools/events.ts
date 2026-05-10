import { z } from "zod";
import { fetchEvents, watcherFromBucketId } from "../lib/activitywatch.js";
import type { NormalizedEvent, RawEvent } from "../lib/types.js";

export const getEventsSchema = z.object({
  bucket_id: z.string().describe("The bucket ID to fetch events from"),
  start: z
    .string()
    .optional()
    .describe("Start time as ISO timestamp (default: 1 hour ago)"),
  end: z
    .string()
    .optional()
    .describe("End time as ISO timestamp (default: now)"),
  limit: z
    .number()
    .int()
    .min(1)
    .max(1000)
    .optional()
    .describe("Maximum number of events to return (default: 100, max: 1000)"),
});

export type GetEventsInput = z.infer<typeof getEventsSchema>;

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

export async function getEvents(input: GetEventsInput) {
  const now = new Date();
  const oneHourAgo = new Date(now.getTime() - 60 * 60 * 1000);

  const start = input.start ?? oneHourAgo.toISOString();
  const end = input.end ?? now.toISOString();
  const limit = input.limit ?? 100;

  const rawEvents = await fetchEvents(input.bucket_id, { start, end, limit });
  const events = rawEvents.map((e) => normalizeEvent(e, input.bucket_id));

  return {
    content: [
      {
        type: "text" as const,
        text: JSON.stringify(
          {
            bucketId: input.bucket_id,
            range: { start, end },
            eventCount: events.length,
            events,
          },
          null,
          2
        ),
      },
    ],
  };
}
