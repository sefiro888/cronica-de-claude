import type { FactionId } from '../game'

interface Signature {
  readonly name: string
  readonly ink: string
  readonly light: string
  readonly motif: string
  readonly trail: string
  readonly rhythm: 'surge' | 'strike' | 'assemble' | 'spiral'
}

// Trazos originales en una cuadrícula común. Cada mundo tiene su propio
// relieve, recorrido y cadencia, además de los colores del marco.
const SIGNATURES = {
  centauros: { name: 'Arco del horizonte', ink: '#bb8f57', light: '#fff0bf', rhythm: 'surge', motif: 'M24 8Q60 35 24 62 M24 8 12 35 24 62 M5 35H64 M55 27 64 35 55 43', trail: 'M4 40Q31 51 57 31T109 39T162 29L196 35 M35 47 54 51 M109 44 126 49' },
  minotauros: { name: 'Asta del laberinto', ink: '#a75235', light: '#ffe3a9', rhythm: 'strike', motif: 'M9 13Q14 34 29 29L35 56 41 29Q56 34 61 13 M20 40H50', trail: 'M4 36H54L68 20 84 36H126L142 20 158 36H196 M76 45H120' },
  enanos: { name: 'Yunque de la puerta', ink: '#a8744b', light: '#ffe1a9', rhythm: 'assemble', motif: 'M8 34H48Q58 34 63 27H8Z M15 34Q25 40 25 47L17 59H53L45 47Q45 40 50 34 M23 6H45V16H23Z M34 16V27', trail: 'M4 34H56L69 22 82 34H128L141 46 154 34H196 M28 24V44 M168 24V44' },
  hongos: { name: 'Seta luminosa', ink: '#8564ba', light: '#b9f2e5', rhythm: 'spiral', motif: 'M8 37Q10 11 35 11Q60 11 62 37Q49 43 35 43Q21 43 8 37Z M28 43Q30 53 25 61H45Q40 53 42 43 M23 23a3 3 0 1 0 .1 0 M38 17a4 4 0 1 0 .1 0 M49 27a3 3 0 1 0 .1 0', trail: 'M4 34Q32 6 58 34T112 34T166 34Q183 18 196 34 M42 34V54 M112 34V56 M166 34V52' },
  corsarios: { name: 'Ancla y bruma', ink: '#49b8a4', light: '#d0fff0', rhythm: 'surge', motif: 'M35 8a6 6 0 1 0 .1 0 M35 20V60 M22 28H48 M10 40Q13 60 35 60Q57 60 60 40 M10 40 4 48 M10 40 18 46 M60 40 66 48 M60 40 52 46', trail: 'M4 38Q33 20 62 38T119 38T176 38L196 29 M45 46Q72 58 96 44T153 46' },
  orcos: { name: 'Hachas de ceniza', ink: '#c34a32', light: '#ffcf8c', rhythm: 'strike', motif: 'M14 62 47 18 M56 62 23 18 M42 24 36 11Q54 3 64 23L55 30Q50 23 42 24Z M28 24 34 11Q16 3 6 23L15 30Q20 23 28 24Z', trail: 'M4 45 35 36 60 42 90 24 120 34 150 19 196 26' },
  fury: {
    name: 'Escoria ardiente', ink: '#fa6129', light: '#ffe299', rhythm: 'surge',
    motif: 'M24 53 13 36 24 40 30 17 40 32 47 12 55 44 47 54Z M30 50 37 39 44 49',
    trail: 'M4 35 28 40 35 30 67 43 90 27 120 38 146 20 174 35 196 34',
  },
  arcane: {
    name: 'Cristal arcano', ink: '#67b9ff', light: '#dbfaff', rhythm: 'assemble',
    motif: 'M35 6 60 35 35 62 10 35Z M35 6V62 M10 35H60 M23 35 35 20 47 35 35 50Z',
    trail: 'M4 34 38 34 56 18 83 18 102 34 121 50 148 50 166 34 196 34',
  },
  nature: {
    name: 'Savia y raíces', ink: '#88cc54', light: '#e8ffa7', rhythm: 'surge',
    motif: 'M16 54Q40 47 53 13Q30 12 20 31Q15 43 26 46 M27 43 44 25 M31 38 30 26 M36 34 46 35',
    trail: 'M4 37Q22 62 46 34T92 34T140 33T196 34 M73 44Q88 50 96 60 M126 42Q141 53 152 54',
  },
  order: {
    name: 'Vitral solar', ink: '#d7b460', light: '#fff1bc', rhythm: 'assemble',
    motif: 'M35 9 54 18V37Q51 49 35 60Q19 49 16 37V18Z M35 14V54 M20 29H50 M22 45 48 21 M22 21 48 45',
    trail: 'M4 34H196 M27 34 42 23 57 34 42 45Z M92 34 107 23 122 34 107 45Z M153 34 168 23 183 34 168 45Z',
  },
  shadow: {
    name: 'Velo de tinta', ink: '#a67adb', light: '#f2d7ff', rhythm: 'spiral',
    motif: 'M46 12Q19 16 22 37Q25 57 53 49Q43 62 28 57Q10 52 12 34Q13 15 34 10Z M36 31Q44 25 56 33Q44 40 36 31Z',
    trail: 'M4 36Q34 14 57 42T113 38T165 27Q183 26 196 34 M14 46Q36 33 51 49T87 49',
  },
  void: {
    name: 'Fractura del espacio', ink: '#ac72fb', light: '#efddff', rhythm: 'strike',
    motif: 'M24 14Q9 35 24 56 M31 9Q17 35 31 61 M46 9Q60 35 46 61 M53 14Q68 35 53 56 M31 40 44 28',
    trail: 'M4 34H57 M58 51Q41 34 58 17 M63 54Q45 34 63 14 M139 51Q156 34 139 17 M134 54Q152 34 134 14 M141 34H196',
  },
  duna: {
    name: 'Tribunal de arena', ink: '#d59a4a', light: '#ffe8a6', rhythm: 'surge',
    motif: 'M35 11V53 M17 57H53 M13 23H57 M20 23 11 43H29Z M50 23 41 43H59Z',
    trail: 'M4 41Q44 24 80 36T149 35T196 34 M33 42Q68 32 108 44T172 43 M82 51H141',
  },
  fimbul: {
    name: 'Viento de runas', ink: '#66c9ef', light: '#effbff', rhythm: 'strike',
    motif: 'M35 8V61 M12 22 58 48 M12 48 58 22 M28 14 35 21 42 14 M28 55 35 48 42 55 M15 30 24 29 22 20 M48 50 46 41 55 40',
    trail: 'M4 43 37 42 58 24 85 36 109 19 134 41 164 24 196 34 M58 24 53 12 M134 41 132 56 M164 24 174 14',
  },
  samsara: {
    name: 'Rueda de brasas', ink: '#ee9a48', light: '#ffdf9e', rhythm: 'spiral',
    motif: 'M35 8a27 27 0 1 0 .1 0 M35 15a20 20 0 1 0 .1 0 M35 29a6 6 0 1 0 .1 0 M35 15V29 M35 41V55 M15 35H29 M41 35H55 M21 21 31 31 M39 39 49 49 M49 21 39 31 M31 39 21 49',
    trail: 'M4 34Q34 3 64 34T124 34T184 34L196 34 M54 34a10 10 0 1 0 20 0a10 10 0 1 0 -20 0 M114 34a10 10 0 1 0 20 0a10 10 0 1 0 -20 0',
  },
  jade: {
    name: 'Caligrafía imperial', ink: '#58cba2', light: '#f5efab', rhythm: 'assemble',
    motif: 'M12 12H58V58H12Z M19 19H51V51H19Z M26 26H44V35H33V44H26Z M38 44H45',
    trail: 'M4 40Q40 14 75 31T134 32Q155 25 167 34H196 M153 14H183V53H153Z M161 23H175V44H161Z',
  },
  olimpo: {
    name: 'Rayo y laurel', ink: '#e6bc59', light: '#fffae0', rhythm: 'strike',
    motif: 'M39 8 22 35H34L29 59 50 30H38Z M19 48Q10 38 13 25 M50 51Q61 42 58 25 M18 41 10 39 M53 43 62 38',
    trail: 'M4 34 39 31 52 10 69 47 90 23 114 40 137 14 152 38 171 26 196 34',
  },
  sol: {
    name: 'Obsidiana solar', ink: '#f4ae35', light: '#fff0ab', rhythm: 'assemble',
    motif: 'M35 7 40 18 50 12 51 24 63 24 56 35 63 46 51 46 50 58 40 52 35 63 30 52 20 58 19 46 7 46 14 35 7 24 19 24 20 12 30 18Z M35 24 46 35 35 46 24 35Z',
    trail: 'M4 34 52 18 74 34 52 50Z M74 34 124 19 146 34 124 49Z M146 34 179 24 196 34 179 44Z',
  },
  bestiario: {
    name: 'Huella primigenia', ink: '#a6bc66', light: '#ffe4a4', rhythm: 'surge',
    motif: 'M16 49Q18 35 35 29Q52 35 54 49Q50 56 35 49Q20 56 16 49Z M16 32 12 24 17 20 23 28Z M26 22 25 13 31 11 35 19Z M38 19 42 11 48 14 46 23Z M49 28 55 20 60 25 55 33Z',
    trail: 'M4 46Q41 17 81 25T148 26L196 34 M24 56Q65 27 105 35T185 40 M46 61Q84 42 115 48T174 49',
  },
  plaga: {
    name: 'Calavera del contagio', ink: '#9db848', light: '#e4efa1', rhythm: 'spiral',
    motif: 'M35 8Q13 8 13 31Q13 42 22 46V58H48V46Q57 42 57 31Q57 8 35 8Z M25 25a6 6 0 1 0 .1 0 M45 25a6 6 0 1 0 .1 0 M35 39 31 46H39Z M30 58V52 M40 58V52',
    trail: 'M4 41Q30 24 62 42T125 41T196 34 M39 32l9-15 11 8 M83 44l12 14 13-8 M141 32l9-15 14 7',
  },
  marea: {
    name: 'Ciclo de las aguas', ink: '#54cfc6', light: '#c4fff1', rhythm: 'surge',
    motif: 'M9 44Q24 46 30 26Q42 7 58 26Q42 24 44 35Q46 43 62 42 M9 51Q21 59 35 51T63 51',
    trail: 'M4 44Q26 46 44 27T83 23Q74 31 95 37T145 35Q166 22 196 34 M9 51Q41 52 72 47T131 48T186 45',
  },
  forja: {
    name: 'Presión de caldera', ink: '#e58943', light: '#ffdfab', rhythm: 'assemble',
    motif: 'M28 10H42L44 19 51 17 60 27 55 35 60 43 51 53 44 51 42 60H28L26 51 19 53 10 43 15 35 10 27 19 17 26 19Z M35 25a10 10 0 1 0 .1 0',
    trail: 'M4 34H196 M22 20H50V48H22Z M71 20H99V48H71Z M120 20H148V48H120Z M160 28H183V40H160Z',
  },
  goblins: {
    name: 'Bomba con mecha', ink: '#f6bc42', light: '#fff7c7', rhythm: 'strike',
    motif: 'M31 25a18 18 0 1 0 .1 0 M41 27 46 18Q51 9 58 15 M58 15 65 9 M58 15 67 18 M58 15 57 5 M21 41Q22 34 29 32',
    trail: 'M4 34Q24 12 46 37T88 38Q101 16 117 32T151 33L163 20 166 34 182 26 176 37 196 34',
  },
  tercios: {
    name: 'Aspa de Borgoña', ink: '#caa47b', light: '#ffedcb', rhythm: 'strike',
    motif: 'M13 13 57 57 M57 13 13 57 M21 21 28 16 M28 28 22 33 M42 42 48 37 M49 49 42 54 M49 21 42 16 M42 28 48 33 M28 42 22 37 M21 49 28 54',
    trail: 'M4 35H196 M24 28H115 M36 43H148 M163 24 196 35 163 46 M40 21Q53 15 64 21',
  },
  kalevala: {
    name: 'Kantele de la aurora', ink: '#d8ad63', light: '#ffedbd', rhythm: 'spiral',
    motif: 'M9 52 19 12Q22 7 27 11L63 42Q64 50 56 54L15 58Q9 58 9 52Z M20 51 25 20 M29 51 33 26 M38 50 41 33 M47 49 49 40',
    trail: 'M4 34Q30 7 56 34T108 34T160 34Q178 22 196 34 M43 18V47L55 40 M94 20V48L106 42 M147 18V46L159 39',
  },
  colosos: {
    name: 'Huella del tiempo', ink: '#3f5a2e', light: '#ffd98a', rhythm: 'surge',
    motif: 'M35 63Q24 60 27 46L13 31Q9 22 15 20Q22 20 26 31L30 35 28 14Q29 5 35 5Q41 5 42 14L40 35 44 31Q48 20 55 20Q61 22 57 31L43 46Q46 60 35 63Z',
    trail: 'M4 40Q35 12 64 34T124 34T196 23 M29 49L36 37 M91 44L99 32 M159 41L166 29',
  },
  alba: {
    name: 'Sol que asoma', ink: '#7c2638', light: '#f4c96b', rhythm: 'surge',
    motif: 'M6 47H64 M17 47A18 18 0 0 1 53 47 M35 8V21 M13 20 21 29 M57 20 49 29 M4 35 13 39 M66 35 57 39 M15 54H55 M25 61H45',
    trail: 'M4 35 H196 M20 26 Q80 12 140 26 M20 44 Q80 56 140 44',
  },
  grillete: {
    name: 'Cadena rota', ink: '#56616d', light: '#c9414a', rhythm: 'strike',
    motif: 'M29 41 21 49Q13 56 7 48Q1 40 9 32L19 23Q26 17 32 24 M41 29 49 21Q57 14 63 22Q69 30 61 38L51 47Q44 53 38 46 M28 9 31 18 M42 6 40 16 M28 62 31 53 M43 63 40 54',
    trail: 'M6 40 L48 24 L92 42 L140 22 L194 38',
  },
  genios: {
    name: 'Humo de la lámpara', ink: '#55d5d0', light: '#ffe2a6', rhythm: 'spiral',
    motif: 'M11 45Q14 57 30 57H42Q55 55 63 39Q54 43 47 41Q41 35 29 35Q16 35 11 45Z M13 43Q3 39 5 48Q7 54 16 53 M23 35Q29 27 36 35 M29 28V24 M22 62H50 M63 37Q69 26 58 21Q48 16 56 7',
    trail: 'M4 36Q30 10 52 32Q66 48 78 34Q88 20 98 34Q110 52 132 32Q156 10 196 34 M52 32a8 8 0 1 0 14 6 M98 34a7 7 0 1 1 -12 6',
  },
  licantropos: {
    name: 'Garra de la luna', ink: '#8fa6d8', light: '#eef3ff', rhythm: 'strike',
    motif: 'M31 7A28 28 0 1 0 60 48A23 23 0 0 1 31 7Z M43 11Q52 19 54 33 M52 8Q61 17 62 31 M36 17Q44 25 46 38',
    trail: 'M4 40Q60 16 196 26 M12 47Q70 24 190 34 M26 53Q84 32 180 42',
  },
} as const satisfies Record<FactionId, Signature>

export const factionBattleSignature = (faction: FactionId) => SIGNATURES[faction]
