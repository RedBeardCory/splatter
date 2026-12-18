/*
 * Ids come from other people (imported files, live-session guests), so they are never trusted
 * as object keys: "__proto__", "constructor" and the like would reach the object's prototype.
 */

/** Ids that would read or change an object's prototype instead of one of its own entries. */
const RESERVED_KEYS = new Set(['__proto__', 'constructor', 'prototype'])

export function isReservedKey(key: string): boolean {
  return RESERVED_KEYS.has(key)
}

/** The record's own value for the key, ignoring anything inherited from its prototype. */
export function getOwn<T>(record: Record<string, T>, key: string): T | undefined {
  return Object.hasOwn(record, key) ? record[key] : undefined
}
