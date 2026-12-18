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
function textScore(value: string, search: string, keywords: string[]): number {
  const score = defaultFilter(value, search, keywords);
  if (!score) return 0;
  const query = plain(search);
  return [value, ...keywords].some((text) => lettersFit(query, plain(text))) ? score : 0;
}

/** Marks a keyword as a category name: it is matched as a word, never fuzzily. */
const CATEGORY_MARK = "\u0000category:";
/** The keywords that tag an item with its category names (e.g. "project" and "projeto"). */
export const categoryKeywords = (...names: string[]) => names.map((n) => CATEGORY_MARK + plain(n));

/** Shortest start of a category name that selects it, so "pr" does not already hide the menu. */
const MIN_CATEGORY_PREFIX = 3;

/** The category's own plural endings (s, es, and ão → ões): "links", "idiomas", "acoes". */
const pluralForms = (category: string) => [`${category}s`, `${category}es`, ...(category.endsWith("ao") ? [`${category.slice(0, -2)}oes`] : [])];

/**
 * True when word names the category: the start of it as typed ("lin", "proj") or one of its plurals
 * ("projetos", "acoes"). A word that only starts with the category ("linkedin", "projetor") does not.
 */
function namesCategory(word: string, category: string): boolean {
  if (word.length < MIN_CATEGORY_PREFIX) return false;
  return category.startsWith(word) || pluralForms(category).includes(word);
}

/**
 * Score for one item. The search may start with a category name ("projeto", "ação", "navegar",
 * or the English one): then every item of that category matches, and the rest of the search
 * ("projeto lucy") narrows them by label. An item still matches by its label alone, so "link"
 * keeps "Copiar link do site" next to the links.
 */
export function searchScore(value: string, search: string, keywords: string[] = []): number {
  const categories = keywords.filter((k) => k.startsWith(CATEGORY_MARK)).map((k) => k.slice(CATEGORY_MARK.length));
  const words = keywords.filter((k) => !k.startsWith(CATEGORY_MARK));
  const byText = textScore(value, search, words);
  const [first = "", ...rest] = plain(search).trim().split(/\s+/);
  if (!categories.some((c) => namesCategory(first, c))) return byText;
  const narrow = rest.join(" ");
  const byCategory = narrow ? textScore(value, narrow, words) : 1;
  return Math.max(byText, byCategory);
}
