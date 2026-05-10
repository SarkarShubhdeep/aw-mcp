export type Bucket = {
  id: string;
  type?: string;
  client?: string;
  hostname?: string;
};

export type RawEvent = {
  id?: number;
  timestamp: string;
  duration: number;
  data: Record<string, unknown>;
};

export type WatcherKind = "window" | "web" | "vscode" | "afk" | "other";

export type NormalizedEvent = {
  app: string;
  title: string;
  url?: string;
  timestamp: string;
  durationSeconds: number;
  watcher: WatcherKind;
  bucketId: string;
};

export type SnapshotRange = "5m" | "15m" | "30m" | "1h" | "3h" | "1d" | "3d" | "7d";

export type SnapshotResult = {
  range: {
    preset: SnapshotRange;
    start: string;
    end: string;
  };
  bucketIds: string[];
  eventCount: number;
  events: NormalizedEvent[];
  summary: Array<{ app: string; totalDurationSeconds: number }>;
  truncated: boolean;
};
