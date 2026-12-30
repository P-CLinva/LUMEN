import { assertValidItem, createId, nowIso } from "../core/schema.js";

export function createItemService(storage) {
  if (!storage?.items) throw new TypeError("An item storage adapter is required.");

  return {
    async create(input) {
      const timestamp = nowIso();
      const item = {
        id: input.id ?? createId(),
        kind: input.kind,
        title: input.title?.trim() ?? "",
        body: input.body ?? "",
        status: input.status ?? "active",
        tags: normalizeTags(input.tags ?? []),
        createdAt: timestamp,
        updatedAt: timestamp,
        archivedAt: null,
        data: input.data ?? {}
      };
      assertValidItem(item);
      return storage.items.put(item);
    },

    async update(id, changes) {
      const current = await storage.items.get(id);
      if (!current) throw new Error(`Item not found: ${id}`);
      const next = {
        ...current,
        ...changes,
        id: current.id,
        createdAt: current.createdAt,
        updatedAt: nowIso(),
        tags: changes.tags === undefined ? current.tags : normalizeTags(changes.tags)
      };
      assertValidItem(next);
      return storage.items.put(next);
    },

    async get(id) {
      return storage.items.get(id);
    },

    async list(filters = {}) {
      return storage.items.list(filters);
    },

    async archive(id) {
      return this.update(id, { archivedAt: nowIso() });
    },

    async restore(id) {
      return this.update(id, { archivedAt: null });
    },

    async delete(id) {
      return storage.items.delete(id);
    }
  };
}

function normalizeTags(tags) {
  if (!Array.isArray(tags)) throw new TypeError("tags must be an array.");
  return [...new Set(tags.map((tag) => String(tag).trim().toLowerCase()).filter(Boolean))];
}
