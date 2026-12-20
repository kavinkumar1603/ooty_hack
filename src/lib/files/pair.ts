import type { MediaKind } from "@/config";

export interface PairableItem {
  id: string;
  name: string;
  kind: MediaKind;
  timestamp?: number;
}

export interface ProposedGroup {
  itemIds: string[];
  reason?: string;
}

const FIVE_MINUTES_MS = 5 * 60 * 1000;

export function filenameStem(name: string): string {
  const base = name.replace(/\.[^/.]+$/, "");
  // Strip trailing modality or index tokens like _audio, _img, _01
  return base.replace(/[_-](audio|img|image|vid|video|\d{1,3})$/i, "").toLowerCase();
}

export function proposeObservationGroups(
  items: PairableItem[]
): ProposedGroup[] {
  const groups: {
    items: PairableItem[];
    kinds: Set<MediaKind>;
    reason?: string;
  }[] = [];

  for (const item of items) {
    let matched = false;
    for (const g of groups) {
      if (g.kinds.has(item.kind)) continue;

      const anchor = g.items[0];
      if (!anchor) continue;

      const stemMatch =
        filenameStem(anchor.name) === filenameStem(item.name) &&
        filenameStem(anchor.name).length >= 3;

      const timeMatch =
        anchor.timestamp !== undefined &&
        item.timestamp !== undefined &&
        Math.abs(anchor.timestamp - item.timestamp) <= FIVE_MINUTES_MS;

      if (stemMatch || timeMatch) {
        g.items.push(item);
        g.kinds.add(item.kind);
        g.reason = stemMatch
          ? `Matched filename stem "${filenameStem(item.name)}"`
          : "Recorded within 5 min of each other";
        matched = true;
        break;
      }
    }

    if (!matched) {
      groups.push({
        items: [item],
        kinds: new Set([item.kind]),
      });
    }
  }

  return groups.map((g) => ({
    itemIds: g.items.map((i) => i.id),
    reason: g.items.length > 1 ? g.reason : undefined,
  }));
}
