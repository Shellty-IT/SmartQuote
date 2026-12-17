/** Keep the saved order and duplicates, falling back only for non-array values. */
export function filterValidKeys<Key extends string>(
    saved: unknown,
    defaults: Key[],
    validKeys: ReadonlySet<string>,
): Key[] {
    return Array.isArray(saved) ? saved.filter(key => validKeys.has(key)) : defaults
}

/** Shallow merge, with nullish fallback only for the explicitly listed fields. */
export function mergeBlock<T extends object>(
    defaults: T,
    saved: Partial<T> | null | undefined,
    fallbackKeys: readonly (keyof T)[],
): T {
    const merged = { ...defaults, ...saved }
    for (const key of fallbackKeys) merged[key] = saved?.[key] ?? defaults[key]
    return merged
}
