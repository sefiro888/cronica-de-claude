import { useEffect, useState } from 'react'

/** Devuelve el valor cuando lleva `ms` sin cambiar, y nada mientras cambia. */
export const useSettled = <T,>(value: T | undefined, ms: number): T | undefined => {
  const [settled, setSettled] = useState<T>()
  useEffect(() => {
    if (value === undefined) return
    const timer = window.setTimeout(() => setSettled(value), ms)
    return () => window.clearTimeout(timer)
  }, [value, ms])
  return value !== undefined && settled === value ? settled : undefined
}
