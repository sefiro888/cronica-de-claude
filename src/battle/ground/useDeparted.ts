import { useEffect, useRef } from 'react'
import { useTransientEntries } from '../useTransientEntries'

/**
 * Lo que acaba de desaparecer del estado, durante `lifetimeMs`: el motor quita
 * una marca de golpe, y la escena necesita verla irse.
 */
export function useDeparted<T>(items: readonly T[] | undefined, keyOf: (item: T) => string, lifetimeMs: number) {
  const known = useRef(new Map<string, T>())
  const count = useRef(0)
  const { entries, append } = useTransientEntries<{ readonly id: string; readonly item: T }>(lifetimeMs)
  useEffect(() => {
    const now = new Map((items ?? []).map((item) => [keyOf(item), item]))
    for (const [key, item] of known.current) {
      if (!now.has(key)) append({ id: `${key}-${count.current += 1}`, item })
    }
    known.current = now
  }, [items, keyOf, append])
  return entries
}
