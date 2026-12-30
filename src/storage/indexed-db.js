import {
  EXPORT_FORMAT, SCHEMA_VERSION, assertValidItem, assertValidLink
} from "../core/schema.js";

const DEFAULT_DB_NAME = "lumen";
const STORE_ITEMS = "items";
const STORE_LINKS = "links";

export function createIndexedDbStorage({
  indexedDB = globalThis.indexedDB,
  dbName = DEFAULT_DB_NAME
} = {}) {
  if (!indexedDB) throw new Error("IndexedDB is not available in this environment.");

  let databasePromise;

  function open() {
    if (databasePromise) return databasePromise;
    databasePromise = new Promise((resolve, reject) => {
      const request = indexedDB.open(dbName, SCHEMA_VERSION);
      request.onupgradeneeded = () => {
        const db = request.result;
        if (!db.objectStoreNames.contains(STORE_ITEMS)) {
          const items = db.createObjectStore(STORE_ITEMS, { keyPath: "id" });
          items.createIndex("kind", "kind", { unique: false });
          items.createIndex("status", "status", { unique: false });
          items.createIndex("updatedAt", "updatedAt", { unique: false });
          items.createIndex("archivedAt", "archivedAt", { unique: false });
        }
        if (!db.objectStoreNames.contains(STORE_LINKS)) {
          const links = db.createObjectStore(STORE_LINKS, { keyPath: "id" });
          links.createIndex("fromId", "fromId", { unique: false });
          links.createIndex("toId", "toId", { unique: false });
          links.createIndex("type", "type", { unique: false });
        }
      };
      request.onsuccess = () => {
        const db = request.result;
        db.onversionchange = () => db.close();
        resolve(db);
      };
      request.onerror = () => {
        databasePromise = null;
        reject(request.error ?? new Error("Unable to open the LUMEN database."));
      };
      request.onblocked = () => reject(new Error("Database upgrade blocked by another open LUMEN tab."));
    });
    return databasePromise;
  }

  async function runTransaction(storeNames, mode, work) {
    const db = await open();
    return new Promise((resolve, reject) => {
      const transaction = db.transaction(storeNames, mode);
      let result;
      let workError;
      transaction.oncomplete = () => resolve(result);
      transaction.onerror = () => reject(transaction.error ?? workError ?? new Error("Database transaction failed."));
      transaction.onabort = () => reject(workError ?? transaction.error ?? new Error("Database transaction aborted."));
      try {
        result = work(transaction);
      } catch (error) {
        workError = error;
        transaction.abort();
      }
    });
  }

  const items = {
    async get(id) {
      return runTransaction([STORE_ITEMS], "readonly", (tx) => requestResult(tx.objectStore(STORE_ITEMS).get(id)));
    },

    async list({ kind, status, includeArchived = false } = {}) {
      return runTransaction([STORE_ITEMS], "readonly", (tx) =>
        requestResult(tx.objectStore(STORE_ITEMS).getAll())
      ).then((records) => records.filter((item) =>
        (kind === undefined || item.kind === kind) &&
        (status === undefined || item.status === status) &&
        (includeArchived || item.archivedAt === null)
      ).sort((a, b) => b.updatedAt.localeCompare(a.updatedAt)));
    },

    async put(item) {
      assertValidItem(item);
      return runTransaction([STORE_ITEMS], "readwrite", (tx) => {
        tx.objectStore(STORE_ITEMS).put(structuredCloneSafe(item));
        return item;
      });
    },

    async delete(id) {
      return runTransaction([STORE_ITEMS, STORE_LINKS], "readwrite", (tx) => {
        tx.objectStore(STORE_ITEMS).delete(id);
        const links = tx.objectStore(STORE_LINKS);
        const cursorRequest = links.openCursor();
        cursorRequest.onsuccess = () => {
          const cursor = cursorRequest.result;
          if (!cursor) return;
          if (cursor.value.fromId === id || cursor.value.toId === id) cursor.delete();
          cursor.continue();
        };
      });
    }
  };

  const links = {
    async list({ itemId, direction = "both", type } = {}) {
      return runTransaction([STORE_LINKS], "readonly", (tx) =>
        requestResult(tx.objectStore(STORE_LINKS).getAll())
      ).then((records) => records.filter((link) =>
        (itemId === undefined ||
          (direction === "outgoing" && link.fromId === itemId) ||
          (direction === "incoming" && link.toId === itemId) ||
          (direction === "both" && (link.fromId === itemId || link.toId === itemId))) &&
        (type === undefined || link.type === type)
      ).sort((a, b) => a.createdAt.localeCompare(b.createdAt)));
    },

    async put(link) {
      assertValidLink(link);
      const [from, to] = await Promise.all([items.get(link.fromId), items.get(link.toId)]);
      if (!from || !to) throw new Error("Both linked items must exist.");
      return runTransaction([STORE_LINKS], "readwrite", (tx) => {
        tx.objectStore(STORE_LINKS).put(structuredCloneSafe(link));
        return link;
      });
    },

    async delete(id) {
      return runTransaction([STORE_LINKS], "readwrite", (tx) => {
        tx.objectStore(STORE_LINKS).delete(id);
      });
    }
  };

  return {
    items,
    links,

    async export() {
      const [allItems, allLinks] = await Promise.all([
        items.list({ includeArchived: true }),
        links.list()
      ]);
      return {
        format: EXPORT_FORMAT,
        schemaVersion: SCHEMA_VERSION,
        exportedAt: new Date().toISOString(),
        items: allItems,
        links: allLinks
      };
    },

    async import(bundle, { strategy = "error" } = {}) {
      if (strategy !== "error" && strategy !== "skip" && strategy !== "replace") {
        throw new TypeError('strategy must be "error", "skip", or "replace".');
      }
      validateBundle(bundle);

      // Preflight before opening the write transaction so validation/conflict errors
      // cannot leave an asynchronous request handler throwing outside our promise.
      const [currentItems, currentLinks] = await Promise.all([
        items.list({ includeArchived: true }),
        links.list()
      ]);
      const existingItemIds = new Set(currentItems.map((item) => item.id));
      const existingLinkIds = new Set(currentLinks.map((link) => link.id));

      if (strategy === "error") {
        const itemConflict = bundle.items.find((item) => existingItemIds.has(item.id));
        if (itemConflict) throw new Error(`Import conflict: item ${itemConflict.id} already exists.`);
        const linkConflict = bundle.links.find((link) => existingLinkIds.has(link.id));
        if (linkConflict) throw new Error(`Import conflict: link ${linkConflict.id} already exists.`);
      }

      const acceptedItemIds = new Set(bundle.items
        .filter((item) => strategy !== "skip" || !existingItemIds.has(item.id))
        .map((item) => item.id));
      const outcome = { itemsAdded: 0, itemsSkipped: 0, linksAdded: 0, linksSkipped: 0 };

      for (const item of bundle.items) {
        if (existingItemIds.has(item.id) && strategy === "skip") {
          outcome.itemsSkipped++;
        } else {
          outcome.itemsAdded++;
        }
      }
      const acceptedLinks = [];
      for (const link of bundle.links) {
        const endpointsExist =
          (acceptedItemIds.has(link.fromId) || existingItemIds.has(link.fromId)) &&
          (acceptedItemIds.has(link.toId) || existingItemIds.has(link.toId));
        if (!endpointsExist || (existingLinkIds.has(link.id) && strategy === "skip")) {
          outcome.linksSkipped++;
          continue;
        }
        acceptedLinks.push(link);
        outcome.linksAdded++;
      }

      await runTransaction([STORE_ITEMS, STORE_LINKS], "readwrite", (tx) => {
        const itemStore = tx.objectStore(STORE_ITEMS);
        const linkStore = tx.objectStore(STORE_LINKS);
        for (const item of bundle.items) {
          if (strategy !== "skip" || !existingItemIds.has(item.id)) {
            itemStore.put(structuredCloneSafe(item));
          }
        }
        for (const link of acceptedLinks) {
          linkStore.put(structuredCloneSafe(link));
        }
      });
      return outcome;
    },

    async close() {
      const db = await open();
      db.close();
      databasePromise = null;
    }
  };
}

function requestResult(request) {
  return new Promise((resolve, reject) => {
    request.onsuccess = () => resolve(request.result ?? null);
    request.onerror = () => reject(request.error ?? new Error("IndexedDB request failed."));
  });
}

function structuredCloneSafe(value) {
  if (globalThis.structuredClone) return globalThis.structuredClone(value);
  return JSON.parse(JSON.stringify(value));
}

function validateBundle(bundle) {
  if (!bundle || bundle.format !== EXPORT_FORMAT || bundle.schemaVersion !== SCHEMA_VERSION) {
    throw new TypeError("Unsupported LUMEN import format or schema version.");
  }
  if (!Array.isArray(bundle.items) || !Array.isArray(bundle.links)) {
    throw new TypeError("Import bundle must contain items and links arrays.");
  }
  const itemIds = new Set();
  for (const item of bundle.items) {
    assertValidItem(item);
    if (itemIds.has(item.id)) throw new TypeError(`Duplicate item id in import: ${item.id}`);
    itemIds.add(item.id);
  }
  const linkIds = new Set();
  for (const link of bundle.links) {
    assertValidLink(link);
    if (linkIds.has(link.id)) throw new TypeError(`Duplicate link id in import: ${link.id}`);
    if (!itemIds.has(link.fromId) || !itemIds.has(link.toId)) {
      throw new TypeError(`Import link ${link.id} references an item outside the bundle.`);
    }
    linkIds.add(link.id);
  }
}
