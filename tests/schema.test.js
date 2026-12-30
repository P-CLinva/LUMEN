import test from "node:test";
import assert from "node:assert/strict";
import {
  assertValidItem, assertValidLink, createId, nowIso
} from "../src/core/schema.js";

function validItem(overrides = {}) {
  const timestamp = nowIso();
  return {
    id: createId(),
    kind: "idea",
    title: "A first idea",
    body: "",
    status: "active",
    tags: ["prototype"],
    createdAt: timestamp,
    updatedAt: timestamp,
    archivedAt: null,
    data: {},
    ...overrides
  };
}

test("accepts a valid item and link", () => {
  const first = validItem();
  const second = validItem({ kind: "project", title: "A project" });
  assert.equal(assertValidItem(first), first);
  const link = {
    id: createId(),
    fromId: first.id,
    toId: second.id,
    type: "related",
    createdAt: nowIso()
  };
  assert.equal(assertValidLink(link), link);
});

test("rejects invalid item kinds and blank titles", () => {
  assert.throws(() => assertValidItem(validItem({ kind: "unknown" })), /kind must be one of/);
  assert.throws(() => assertValidItem(validItem({ title: "  " })), /title must be a non-empty string/);
});

test("rejects self-links", () => {
  const id = createId();
  assert.throws(() => assertValidLink({
    id, fromId: id, toId: id, type: "related", createdAt: nowIso()
  }), /cannot link to itself/);
});
