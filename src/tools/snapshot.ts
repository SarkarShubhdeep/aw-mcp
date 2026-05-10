import { z } from "zod";
import { buildSnapshot } from "../lib/snapshot.js";
import type { SnapshotRange, WatcherKind } from "../lib/types.js";

const VALID_RANGES: SnapshotRange[] = ["5m", "15m", "30m", "1h", "3h", "1d", "3d", "7d"];
const VALID_WATCHERS: WatcherKind[] = ["window", "web", "vscode", "afk"];

export const getSnapshotSchema = z.object({
  range: z
    .enum(["5m", "15m", "30m", "1h", "3h", "1d", "3d", "7d"])
    .optional()
    .describe("Time range preset (default: 1h)"),
  watchers: z
    .array(z.enum(["window", "web", "vscode", "afk"]))
    .optional()
    .describe(
      "Watcher types to include (default: all). Options: window, web, vscode, afk"
    ),
  summary_only: z
    .boolean()
    .optional()
    .describe("If true, only return the summary without individual events"),
});

export type GetSnapshotInput = z.infer<typeof getSnapshotSchema>;

export async function getSnapshot(input: GetSnapshotInput) {
  const range: SnapshotRange = input.range ?? "1h";
  const watchers: WatcherKind[] = input.watchers ?? ["window", "web", "vscode", "afk"];

  const snapshot = await buildSnapshot(range, watchers);

  const result = input.summary_only
    ? {
        range: snapshot.range,
        bucketIds: snapshot.bucketIds,
        eventCount: snapshot.eventCount,
        summary: snapshot.summary,
        truncated: snapshot.truncated,
      }
    : snapshot;

  return {
    content: [
      {
        type: "text" as const,
        text: JSON.stringify(result, null, 2),
      },
    ],
  };
}
