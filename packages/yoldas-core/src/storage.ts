/**
 * Yoldas v3 — Single-File Atomic State Storage (Zero-Dependency)
 *
 * Avoids 300-file clutter by persisting all bot relationships & metadata in a
 * single JSON snapshot using atomic temp-file + rename writes, driven by
 * MemoryStream.flushDirtyRelationships() so disk I/O only fires when state changes.
 */

import { existsSync, mkdirSync, readFileSync, renameSync, writeFileSync } from "node:fs";
import { dirname } from "node:path";
import type { MemoryStream } from "./ecology.ts";

export interface YoldasSnapshot {
  schemaVersion: 1;
  savedAtMs: number;
  relationships: Record<string, number>;
}

export class SingleFileStorage {
  private readonly filePath: string;
  private cache: YoldasSnapshot;

  constructor(filePath: string) {
    this.filePath = filePath;
    this.cache = this.load();
  }

  load(): YoldasSnapshot {
    if (!existsSync(this.filePath)) {
      return { schemaVersion: 1, savedAtMs: 0, relationships: {} };
    }
    const raw = readFileSync(this.filePath, "utf8");
    const parsed = JSON.parse(raw) as YoldasSnapshot;
    return {
      schemaVersion: 1,
      savedAtMs: parsed.savedAtMs ?? 0,
      relationships: parsed.relationships ?? {},
    };
  }

  /** Flushes only dirty relationships into the single snapshot file atomically. */
  flushDirty(memory: MemoryStream, nowMs: number): { wrote: boolean; updatedCount: number } {
    const dirty = memory.flushDirtyRelationships();
    if (dirty.length === 0) {
      return { wrote: false, updatedCount: 0 };
    }
    for (const entry of dirty) {
      this.cache.relationships[entry.key] = entry.value;
    }
    this.cache.savedAtMs = nowMs;

    mkdirSync(dirname(this.filePath), { recursive: true });
    const tmpPath = `${this.filePath}.tmp`;
    writeFileSync(tmpPath, JSON.stringify(this.cache, null, 2) + "\n", "utf8");
    renameSync(tmpPath, this.filePath);
    return { wrote: true, updatedCount: dirty.length };
  }

  getSnapshot(): YoldasSnapshot {
    return {
      schemaVersion: this.cache.schemaVersion,
      savedAtMs: this.cache.savedAtMs,
      relationships: { ...this.cache.relationships },
    };
  }
}
