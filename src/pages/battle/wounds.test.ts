import { describe, expect, it } from 'vitest'
import { woundStage } from './wounds'

describe('heridas del comandante', () => {
  it('avanza por cuartos de la Vida inicial, sea cual sea', () => {
    expect([35, 27, 26, 18, 17, 9, 8, 0].map((life) => woundStage(life, 35))).toEqual([0, 0, 1, 1, 2, 2, 3, 3])
    expect([60, 45, 30, 15].map((life) => woundStage(life, 60))).toEqual([0, 1, 2, 3])
  })
  it('una Vida por encima de la inicial no hiere', () => { expect(woundStage(50, 35)).toBe(0) })
})
