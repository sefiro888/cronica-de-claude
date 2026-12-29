import { useMemo, useRef, useState, type ComponentProps, type PointerEvent, type WheelEvent } from 'react'
import { BATTLE_CARD_BY_ID as CARD_BY_ID, COMMANDER_BY_ID, type Position } from '../game'
import { isGoblinVoid } from '../game/terrain'
import { withBase } from '../utils/assets'
import type { Board3D } from './Board3D'
import { goblinCellCenter, goblinCellPolygon, goblinStairPolygons } from './illustratedGoblinGeometry'
import styles from './IllustratedGoblinBoard.module.css'

type Props = ComponentProps<typeof Board3D>

const CELLS: readonly Position[] = Array.from({ length: 64 }, (_, index) => ({ x: index % 8, y: Math.floor(index / 8) }))
const keyOf = ({ x, y }: Position) => `${x},${y}`

/** Tablero ilustrado: la propia imagen es el escenario. Las zonas SVG tienen
 * la misma coordenada de juego que el motor, aunque cada casilla sea un
 * cuadrilátero distinto en la perspectiva de la ilustración. */
export function IllustratedGoblinBoard(props: Props) {
  const [zoom, setZoom] = useState(1)
  const [center, setCenter] = useState({ x: 688, y: 384 })
  const pan = useRef<{ x: number; y: number; centerX: number; centerY: number } | null>(null)
  const valid = useMemo(() => new Set(props.validCells.map(keyOf)), [props.validCells])
  const targets = useMemo(() => new Set(props.validTargets), [props.validTargets])
  const occupied = useMemo(() => new Set(props.state.board.map((piece) => keyOf(piece.position))), [props.state.board])
  const activeTarget = props.activeEvent?.targetId
  const eventPosition = props.activeEvent?.to ?? props.state.board.find((piece) => piece.instanceId === activeTarget)?.position
  const eventFrom = props.activeEvent?.from && goblinCellCenter(props.activeEvent.from)
  const eventTo = eventPosition && goblinCellCenter(eventPosition)
  const viewWidth = 1376 / zoom
  const viewHeight = 768 / zoom
  const viewBox = `${center.x - viewWidth / 2} ${center.y - viewHeight / 2} ${viewWidth} ${viewHeight}`

  const zoomTo = (next: number) => {
    const value = Math.max(1, Math.min(2.8, next))
    setZoom(value)
    setCenter((current) => ({
      x: Math.max(1376 / value / 2, Math.min(1376 - 1376 / value / 2, current.x)),
      y: Math.max(768 / value / 2, Math.min(768 - 768 / value / 2, current.y)),
    }))
  }

  const onWheel = (event: WheelEvent<SVGSVGElement>) => {
    event.preventDefault()
    zoomTo(zoom * (event.deltaY < 0 ? 1.15 : 1 / 1.15))
  }

  const onPointerDown = (event: PointerEvent<SVGSVGElement>) => {
    // Botón principal sobre el fondo, o botón central en cualquier punto.
    if (event.button !== 1 && (event.button !== 0 || event.target !== event.currentTarget && (event.target as Element).getAttribute('data-backdrop') !== 'true')) return
    pan.current = { x: event.clientX, y: event.clientY, centerX: center.x, centerY: center.y }
    event.currentTarget.setPointerCapture(event.pointerId)
  }

  const onPointerMove = (event: PointerEvent<SVGSVGElement>) => {
    if (!pan.current || zoom === 1) return
    const bounds = event.currentTarget.getBoundingClientRect()
    const x = pan.current.centerX - (event.clientX - pan.current.x) * viewWidth / bounds.width
    const y = pan.current.centerY - (event.clientY - pan.current.y) * viewHeight / bounds.height
    setCenter({ x: Math.max(viewWidth / 2, Math.min(1376 - viewWidth / 2, x)),
      y: Math.max(viewHeight / 2, Math.min(768 - viewHeight / 2, y)) })
  }

  const hoverAt = (event: PointerEvent<SVGElement>, position: Position) => {
    event.stopPropagation()
    props.onCellHover?.(position)
  }

  return <div className={styles.viewport} data-testid="battle-board" data-layout="goblin-illustrated">
    <svg className={styles.map} viewBox={viewBox} data-zoom={zoom.toFixed(2)} preserveAspectRatio="xMidYMid meet"
      role="img" aria-label="Desguace goblin: plataforma principal, escaleras, puente minero y plataforma del engranaje"
      onWheel={onWheel} onPointerDown={onPointerDown} onPointerMove={onPointerMove}
      onPointerUp={() => { pan.current = null }}
      onPointerCancel={() => { pan.current = null }}
      onPointerLeave={() => { pan.current = null; props.onCellHover?.(undefined) }}>
      <image data-backdrop="true" href={withBase('/assets/scenarios/desguace-goblin-ilustrado-v1.png')} x="0" y="0" width="1376" height="768" />
      <defs>
        <linearGradient id="goblinCellValid" x1="0" y1="0" x2="0" y2="1">
          <stop stopColor={props.cellIntent === 'deploy' ? '#f9da68' : '#56efcc'} stopOpacity=".36" />
          <stop offset="1" stopColor={props.cellIntent === 'deploy' ? '#d98f26' : '#33a99e'} stopOpacity=".2" />
        </linearGradient>
        <filter id="goblinCardShadow" x="-80%" y="-80%" width="260%" height="260%">
          <feGaussianBlur stdDeviation="5" />
        </filter>
      </defs>
      {CELLS.filter((position) => !isGoblinVoid(position)).map((position) => {
        const key = keyOf(position)
        const polygon = goblinCellPolygon(position)
        const selected = valid.has(key)
        const blocked = props.state.terrain.some((tile) => tile.kind === 'rubble' && keyOf(tile.position) === key)
        return <polygon key={key} data-cell={key} points={polygon}
          className={styles.cell} data-valid={selected || undefined} data-occupied={occupied.has(key) || undefined}
          fill={selected ? 'url(#goblinCellValid)' : 'transparent'}
          stroke={selected ? '#f4d477' : '#b9ece0'} strokeWidth={selected ? 2.6 : 1.1}
          strokeOpacity={selected ? .92 : .17}
          onPointerMove={(event) => hoverAt(event, position)}
          onPointerEnter={(event) => hoverAt(event, position)}
          onClick={() => { if (!props.photoMode && !blocked) props.onCell(position) }} />
      })}
      {goblinStairPolygons.map(({ position, points }) => <polygon key={`escalera-${position.y}`}
        data-transition={position.y} points={points.map(([x, y]) => `${x},${y}`).join(' ')}
        className={styles.stair} fill="transparent" stroke="#b9ece0" strokeWidth="1.1" strokeOpacity=".17"
        onPointerMove={(event) => hoverAt(event, position)}
        onPointerEnter={(event) => hoverAt(event, position)}
        onClick={() => { if (!props.photoMode) props.onCell(position) }} />)}
      {props.state.terrain.filter((tile) => tile.kind === 'rubble').map((tile) => {
        const point = goblinCellCenter(tile.position)
        return point && <g key={`ruina-${keyOf(tile.position)}`} pointerEvents="none">
          <circle cx={point[0]} cy={point[1]} r="14" fill="#2b1c16b8" stroke="#d8a66c" strokeWidth="2" />
          <text x={point[0]} y={point[1] + 5} textAnchor="middle" className={styles.rubble}>✥</text>
        </g>
      })}
      {[...props.state.board].sort((a, b) => a.position.y - b.position.y).map((piece) => {
        const point = goblinCellCenter(piece.position)
        const card = CARD_BY_ID[piece.cardId]
        if (!point || !card) return null
        const scale = .88 + piece.position.y * .025
        const width = 67 * scale
        const height = 96 * scale
        const x = point[0] - width / 2
        const y = point[1] - height + 12
        const mine = piece.owner === props.localPlayerId
        return <g key={piece.instanceId} className={styles.piece} data-piece={piece.instanceId}
          onClick={() => { if (!props.photoMode) props.onPiece(piece.instanceId) }}
          onDoubleClick={() => props.onInspectPiece?.(piece.cardId, piece.instanceId)}
          onPointerMove={(event) => { hoverAt(event, piece.position); props.onHoverPiece?.(piece.instanceId) }}
          onPointerLeave={() => props.onHoverPiece?.(undefined)}>
          <rect x={x - 4} y={y - 5} width={width + 8} height={height + 13} rx="5" fill="#000" opacity=".75" filter="url(#goblinCardShadow)" />
          <rect x={x - 3} y={y - 3} width={width + 6} height={height + 6} rx="4"
            fill="#161d1b" stroke={props.selectedPieceId === piece.instanceId ? '#fff0a0' : targets.has(piece.instanceId) ? '#ff8b6e' : mine ? '#e6c17a' : '#a6bdc0'}
            strokeWidth={props.selectedPieceId === piece.instanceId ? 3.5 : 2.5} />
          <image href={withBase(card.art.webp)} x={x} y={y} width={width} height={height - 30} preserveAspectRatio="xMidYMid slice" />
          <rect x={x} y={y + height - 31} width={width} height="17" fill="#191610" />
          <text x={point[0]} y={y + height - 19} textAnchor="middle" className={styles.cardName}>{card.name}</text>
          <rect x={x} y={y + height - 14} width={width} height="14" fill="#10181c" />
          <text x={point[0]} y={y + height - 3} textAnchor="middle" className={styles.stats}>
            {card.attack ?? 0} ⚔   {piece.currentHealth} ♥
          </text>
          {(props.readyPieceIds.has(piece.instanceId) || props.selectedPieceId === piece.instanceId) &&
            <circle cx={point[0]} cy={y - 8} r="4" fill="#ffe18e" className={styles.ready} />}
          <title>{card.name} · Ataque {card.attack ?? 0} · Vida {piece.currentHealth}</title>
        </g>
      })}
      {(['ai', 'player'] as const).map((playerId) => {
        const own = props.localPlayerId === playerId
        const position = playerId === 'ai' ? [1030, 155] as const : [268, 449] as const
        const commander = COMMANDER_BY_ID[props.state.players[playerId].commanderId]
        return <g key={playerId} className={styles.nexus} onClick={() => { if (!props.photoMode) props.onNexus(playerId) }}
          onPointerEnter={() => props.onHoverNexus?.(playerId)} onPointerLeave={() => props.onHoverNexus?.(undefined)}>
          <circle cx={position[0]} cy={position[1]} r="17" fill="#071713" stroke={targets.has(`${playerId}-nexus`) ? '#ff846a' : own ? '#edcf80' : '#9dedcf'} strokeWidth="3" />
          <text x={position[0]} y={position[1] + 5} textAnchor="middle" className={styles.nexusLife}>{props.displayedNexusHealth?.[playerId] ?? props.state.players[playerId].nexusHealth}</text>
          <title>{own ? 'Tu Nexo' : 'Nexo rival'} · {commander?.name}</title>
        </g>
      })}
      {eventFrom && eventTo && <line key={props.activeEvent?.id} className={styles.eventTrail}
        x1={eventFrom[0]} y1={eventFrom[1]} x2={eventTo[0]} y2={eventTo[1]}
        stroke="#ffc679" strokeWidth="5" strokeLinecap="round" pointerEvents="none" />}
      {eventTo && <g key={`impacto-${props.activeEvent?.id}`} pointerEvents="none">
        <circle className={styles.eventPulse} cx={eventTo[0]} cy={eventTo[1]}
          r="29" fill="none" stroke="#ffbd63" strokeWidth="4" />
        {props.activeEvent?.amount && <text x={eventTo[0]} y={eventTo[1] - 30} textAnchor="middle" className={styles.damage}>−{props.activeEvent.amount}</text>}
      </g>}
    </svg>
    <div className={styles.cameraControls} aria-label="Controles del escenario ilustrado">
      <button type="button" onClick={() => zoomTo(zoom * 1.3)} aria-label="Acercar escenario" title="Acercar">+</button>
      <button type="button" onClick={() => zoomTo(zoom / 1.3)} aria-label="Alejar escenario" title="Alejar">−</button>
      <button type="button" onClick={() => { setZoom(1); setCenter({ x: 688, y: 384 }) }} aria-label="Centrar escenario" title="Centrar">⌖</button>
    </div>
  </div>
}
