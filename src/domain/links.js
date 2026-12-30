import { assertValidLink, createId, nowIso } from "../core/schema.js";

export function createLinkService(storage) {
  if (!storage?.links || !storage?.items) throw new TypeError("Item and link storage adapters are required.");

  return {
    async create({ fromId, toId, type = "related" }) {
      if (fromId === toId) throw new TypeError("An item cannot link to itself.");
      const [from, to] = await Promise.all([
        storage.items.get(fromId),
        storage.items.get(toId)
      ]);
      if (!from || !to) throw new Error("Both linked items must exist.");

      const link = { id: createId(), fromId, toId, type, createdAt: nowIso() };
      assertValidLink(link);
      return storage.links.put(link);
    },

    async list(filters = {}) {
      return storage.links.list(filters);
    },

    async delete(id) {
      return storage.links.delete(id);
    }
  };
}
