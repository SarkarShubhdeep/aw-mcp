import { z } from "zod";
import { fetchBuckets, watcherFromBucketId } from "../lib/activitywatch.js";

export const listBucketsSchema = z.object({});

export async function listBuckets() {
  const buckets = await fetchBuckets();

  const result = buckets.map((b) => ({
    id: b.id,
    type: b.type ?? "unknown",
    client: b.client ?? "unknown",
    hostname: b.hostname ?? "unknown",
    watcher: watcherFromBucketId(b.id),
  }));

  return {
    content: [
      {
        type: "text" as const,
        text: JSON.stringify(
          {
            bucketCount: result.length,
            buckets: result,
          },
          null,
          2
        ),
      },
    ],
  };
}
