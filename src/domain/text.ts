export function normalize(text: string): string {
  return text.normalize('NFD').replace(/\p{Diacritic}/gu, '').toLowerCase()
}

/** true si el texto contiene todas las palabras buscadas, en cualquier orden. */
export function matches(text: string, query: string): boolean {
  const haystack = normalize(text)
  return normalize(query).split(/\s+/).every((word) => haystack.includes(word))
}
