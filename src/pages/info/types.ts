export interface License {
  readonly kind: 'code' | 'asset'
  readonly name: string
  readonly version: string
  readonly license: string
  readonly text?: string
}

export interface RoadmapItem {
  readonly id: string
  readonly state: 'done' | 'doing' | 'next'
  readonly text: string
}

export interface RoadmapPhase {
  readonly title: string
  readonly items: readonly RoadmapItem[]
}
