import test from "node:test";
import assert from "node:assert/strict";
import { createItemService } from "../src/domain/items.js";
import { createLinkService } from "../src/domain/links.js";

function memoryStorage() {
  const itemMap = new Map();
  const linkMap = new Map();
  return {
    items: {
      async get(id) { return itemMap.get(id) ?? null; },
      async list({ kind, status, includeArchived = false } = {}) {
        return [...itemMap.values()].filter((item) =>
          (kind === undefined || item.kind === kind) &&
          (status === undefined || item.status === status) &&
          (includeArchived || item.archivedAt === null)
        );
      },
      async put(item) { itemMap.set(item.id, structuredClone(item)); return item; },
      async delete(id) {
        itemMap.delete(id);
        for (const [linkId, link] of linkMap) {
          if (link.fromId === id || link.toId === id) linkMap.delete(linkId);
        }
      }
    },
    links: {
      async list({ itemId, direction = "both", type } = {}) {
        return [...linkMap.values()].filter((link) =>
          (itemId === undefined ||
            (direction === "outgoing" && link.fromId === itemId) ||
            (direction === "incoming" && link.toId === itemId) ||
            (direction === "both" && (link.fromId === itemId || link.toId === itemId))) &&
          (type === undefined || link.type === type)
        );
      },
      async put(link) { linkMap.set(link.id, structuredClone(link)); return link; },
      async delete(id) { linkMap.delete(id); }
    }
  };
}

test("creates, updates, archives, and restores an item", async () => {
  const storage = memoryStorage();
  const service = createItemService(storage);
  const item = await service.create({ kind: "idea", title: "  LUMEN  ", tags: ["Local", "local"] });
  assert.equal(item.title, "LUMEN");
  assert.deepEqual(item.tags, ["local"]);

  const updated = await service.update(item.id, { body: "Details" });
  assert.equal(updated.body, "Details");

  await service.archive(item.id);
  assert.equal((await service.list()).length, 0);
  assert.equal((await service.list({ includeArchived: true })).length, 1);

  await service.restore(item.id);
  assert.equal((await service.list()).length, 1);
});

test("creates links only between existing items and deletes links with an item", async () => {
  const storage = memoryStorage();
  const items = createItemService(storage);
  const links = createLinkService(storage);
  const first = await items.create({ kind: "idea", title: "First" });
  const second = await items.create({ kind: "note", title: "Second" });

  const link = await links.create({ fromId: first.id, toId: second.id });
  assert.equal((await links.list({ itemId: first.id })).length, 1);

  await items.delete(first.id);
  assert.equal(await items.get(first.id), null);
  assert.equal((await links.list()).length, 0);
  await assert.rejects(() => links.create({ fromId: first.id, toId: second.id }), /must exist/);
});
