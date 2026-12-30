export const ITEM_KINDS = Object.freeze([
  "idea", "project", "note", "resource", "task", "journal"
]);

export const LINK_TYPES = Object.freeze([
  "related", "contains", "derived-from", "references"
]);

export const EXPORT_FORMAT = "lumen";
export const SCHEMA_VERSION = 1;

export function createId() {
  if (globalThis.crypto?.randomUUID) return globalThis.crypto.randomUUID();
  // RFC 4122-style fallback for browsers without randomUUID.
  return "xxxxxxxx-xxxx-4xxx-yxxx-xxxxxxxxxxxx".replace(/[xy]/g, (char) => {
    const random = Math.random() * 16 | 0;
    return (char === "x" ? random : (random & 0x3 | 0x8)).toString(16);
  });
}

export function nowIso() {
  return new Date().toISOString();
}

export function validateItem(item) {
  const errors = [];
  if (!item || typeof item !== "object" || Array.isArray(item)) {
    return ["Item must be an object."];
  }
  if (typeof item.id !== "string" || !item.id.trim()) errors.push("id must be a non-empty string.");
  if (!ITEM_KINDS.includes(item.kind)) errors.push(`kind must be one of: ${ITEM_KINDS.join(", ")}.`);
  if (typeof item.title !== "string" || !item.title.trim()) errors.push("title must be a non-empty string.");
  if (typeof item.body !== "string") errors.push("body must be a string.");
  if (item.status !== null && typeof item.status !== "string") errors.push("status must be a string or null.");
  if (!Array.isArray(item.tags) || item.tags.some((tag) => typeof tag !== "string")) {
    errors.push("tags must be an array of strings.");
  }
  if (!isIsoDate(item.createdAt)) errors.push("createdAt must be a valid ISO date string.");
  if (!isIsoDate(item.updatedAt)) errors.push("updatedAt must be a valid ISO date string.");
  if (item.archivedAt !== null && !isIsoDate(item.archivedAt)) errors.push("archivedAt must be an ISO date string or null.");
  if (!isPlainObject(item.data)) errors.push("data must be a plain object.");
  return errors;
}

export function validateLink(link) {
  const errors = [];
  if (!link || typeof link !== "object" || Array.isArray(link)) return ["Link must be an object."];
  if (typeof link.id !== "string" || !link.id.trim()) errors.push("id must be a non-empty string.");
  if (typeof link.fromId !== "string" || !link.fromId.trim()) errors.push("fromId must be a non-empty string.");
  if (typeof link.toId !== "string" || !link.toId.trim()) errors.push("toId must be a non-empty string.");
  if (link.fromId === link.toId) errors.push("An item cannot link to itself.");
  if (!LINK_TYPES.includes(link.type)) errors.push(`type must be one of: ${LINK_TYPES.join(", ")}.`);
  if (!isIsoDate(link.createdAt)) errors.push("createdAt must be a valid ISO date string.");
  return errors;
}

export function assertValidItem(item) {
  const errors = validateItem(item);
  if (errors.length) throw new TypeError(`Invalid item: ${errors.join(" ")}`);
  return item;
}

export function assertValidLink(link) {
  const errors = validateLink(link);
  if (errors.length) throw new TypeError(`Invalid link: ${errors.join(" ")}`);
  return link;
}

export function isPlainObject(value) {
  if (!value || typeof value !== "object" || Array.isArray(value)) return false;
  const prototype = Object.getPrototypeOf(value);
  return prototype === Object.prototype || prototype === null;
}

function isIsoDate(value) {
  return typeof value === "string" && !Number.isNaN(Date.parse(value)) &&
    /^\\d{4}-\\d{2}-\\d{2}T/.test(value);
}
