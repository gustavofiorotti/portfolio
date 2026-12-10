import { defaultFilter } from "cmdk";

/** Lowercase text without accents, for search. */
export const plain = (text: string) => text.normalize("NFD").replace(/\p{M}/gu, "").toLowerCase();

/** How many times each character (spaces left out) appears in text. */
function letterCounts(text: string): Map<string, number> {
  const counts = new Map<string, number>();
  for (const ch of text.replace(/\s/g, "")) counts.set(ch, (counts.get(ch) ?? 0) + 1);
  return counts;
}

/** True when text has every character of query at least as many times as query does. */
function lettersFit(query: string, text: string): boolean {
  const have = letterCounts(text);
  for (const [ch, n] of letterCounts(query)) if ((have.get(ch) ?? 0) < n) return false;
  return true;
}

/**
 * cmdk's fuzzy score, minus one of its typo allowances: it lets a doubled letter in the search
 * match a single one in the item, again and again, so "zzzz" still matched the one "z" in
 * "luz" and the theme item showed up instead of "Nada encontrado". A match now needs every
 * letter of the search, as many times as typed, in the item's label or in one of its keywords.
 */
export function searchScore(value: string, search: string, keywords?: string[]): number {
  const score = defaultFilter(value, search, keywords);
  if (!score) return 0;
  const query = plain(search);
  return [value, ...(keywords ?? [])].some((text) => lettersFit(query, plain(text))) ? score : 0;
}
