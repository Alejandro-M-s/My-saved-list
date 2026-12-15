import type { Item } from "../data/types";
import { updateItem } from "./store";

/**
 * Trip groups in Travel: user-created only. Items without a group stay in "Ungrouped".
 * Persisted in details.grupo.
 */
export const NO_GROUP = "Ungrouped";

export const groupOf = (it: Item) => it.details.grupo?.trim() || NO_GROUP;

/** Groups ordered by their first item; "Ungrouped" always last. */
export function groupItems(items: Item[]): [string, Item[]][] {
  const groups = new Map<string, Item[]>();
  for (const it of items) {
    const g = groupOf(it);
    groups.set(g, [...(groups.get(g) ?? []), it]);
  }
  const loose = groups.get(NO_GROUP);
  groups.delete(NO_GROUP);
  return [...groups.entries(), ...(loose ? [[NO_GROUP, loose] as [string, Item[]]] : [])];
}

/** Created group names (excluding "Ungrouped"), sorted alphabetically. */
export function groupNames(items: Item[]): string[] {
  return groupItems(items)
    .map(([n]) => n)
    .filter((n) => n !== NO_GROUP)
    .sort((a, b) => a.localeCompare(b, "en"));
}

export function moveToGroup(it: Item, name: string) {
  const grupo = name.trim();
  if (grupo === NO_GROUP || !grupo) return ungroup(it);
  if (grupo === groupOf(it)) return;
  updateItem(it.id, { details: { ...it.details, grupo } });
}

export function ungroup(it: Item) {
  if (!it.details.grupo) return;
  const details = { ...it.details };
  delete details.grupo;
  updateItem(it.id, { details });
}

export function renameGroup(items: Item[], from: string, to: string) {
  for (const it of items) if (groupOf(it) === from) moveToGroup(it, to);
}

export function deleteGroup(items: Item[], name: string) {
  for (const it of items) if (groupOf(it) === name) ungroup(it);
}
