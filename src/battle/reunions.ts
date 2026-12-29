import { BATTLE_CARD_BY_ID as CARD_BY_ID, type MatchState } from '../game'

/**
 * Cartas que se conocen (idea G32): si las dos están en la mesa en bandos
 * contrarios, se dicen algo solo suyo. Una vez por partida cada pareja.
 */
export interface Reunion { readonly cards: readonly [string, string]; readonly lines: readonly [string, string] }

export const REUNIONS: readonly Reunion[] = [
  { cards: ['ser-aldric-escudo-de-la-puerta', 'sir-edmar-el-perjuro'], lines: ['Guardábamos la misma puerta, Edmar.', 'Y yo tenía la llave. Eso nunca lo pusiste en la canción.'] },
  { cards: ['kyros-el-que-salio-del-laberinto', 'el-sin-cuernos'], lines: ['Volví a buscarte. No estabas.', 'Estaba. Me escondí al oír que venía alguien bueno.'] },
  { cards: ['bran-pastor-de-robles', 'espino-el-que-envenena-raices'], lines: ['Planté un roble donde te echaron.', 'Lo vi. No he pisado cerca.'] },
  { cards: ['ilyan-el-que-cierra-portales', 'oszar-el-que-abrio-sin-permiso'], lines: ['Sigo cerrando la tuya, Oszar.', 'Cierra despacio. Aún me falta alguien dentro.'] },
  { cards: ['nefru-la-escriba-justa', 'hetep-el-juez-comprado'], lines: ['Conservo todas vuestras sentencias, señoría.', '¿También la primera? Aquella era buena.'] },
  { cards: ['pip-la-que-desactiva', 'ferro-el-de-las-llaves-falsas'], lines: ['Tu cerradura tenía un fallo.', 'No era un fallo. Era mi entrada.'] },
  { cards: ['don-rodrigo-alferez-sin-bandera', 'el-sargento-que-huyo'], lines: ['Pregunté por ti en cada río, sargento.', 'Yo crucé el primero, mi alférez. Sin mirar atrás.'] },
  { cards: ['hjordis-portadora-del-fuego-de-invierno', 'brasen-el-que-prendio-su-aldea'], lines: ['Yo cargo con una brasa para que nadie pase frío.', 'Yo también cargaba con una. Se me cayó.'] },
  { cards: ['torvi-la-que-abrio-la-montana', 'enanos-maestro-de-llaves'], lines: ['Tenías la llave de la mina. La tenías en la mano.', 'Y todavía me pesa, Torvi.'] },
  { cards: ['lysandre-la-del-ultimo-indice', 'archivo-viviente'], lines: ['Estante nueve, balda tres. ¿Qué había?', 'Un hueco. Te lo llevaste tú, de memoria.'] },
  { cards: ['garran-domador-sin-latigo', 'cancerbero'], lines: ['Hola, muchachos. Los tres estáis más grandes.', '…(las tres colas se mueven a la vez, muy poco).'] },
  { cards: ['el-desterrado-del-monte', 'heroe-de-los-doce-trabajos'], lines: ['Borraron mi nombre de la columna. ¿Quién puso el suyo?', 'Yo solo vi un sitio libre. Lo siento.'] },
  { cards: ['ghul-mak-el-desertor-de-la-horda', 'el-que-vuelve-de-la-pila'], lines: ['Tú estabas muerto. Yo te dejé.', 'Me dejaste solo. Muerto me puse después.'] },
  { cards: ['vesna-la-que-apaga-velas', 'senor-osario'], lines: ['Aprendí en tu casa a andar sin hacer ruido.', 'Y a marcharte sin despedirte, por lo que veo.'] },
  { cards: ['el-boticario-de-la-fosa', 'titan-de-la-plaga'], lines: ['Vaya. Tú eras el paciente del martes.', 'Me… dolía… un pie.'] },
  { cards: ['el-ultimo-cuadro', 'el-sargento-que-huyo'], lines: ['El hueco del centro sigue siendo tuyo.', 'No me lo guardéis. Por favor.'] },
  { cards: ['cancerbero', 'heroe-de-los-doce-trabajos'], lines: ['…(tres gruñidos, uno por cada cabeza).', 'Otra vez no. Me costó un trabajo entero.'] },
  { cards: ['serpiente-del-mundo', 'leviatan-de-las-simas'], lines: ['Este mar lo rodeo yo.', 'Rodéalo. Lo de abajo es mío.'] },
  { cards: ['pegaso-celestial', 'pegaso-de-corinto'], lines: ['Primo, vas a contraluz. Se te ve venir.', 'De eso se trata, primo.'] },
  { cards: ['fenix-pavesa', 'gigante-de-la-escarcha'], lines: ['Ya me apagaste una vez.', 'Y aquí estás. Qué trabajo tan ingrato.'] },
  { cards: ['garuda-de-alas-de-sol', 'serpiente-emplumada'], lines: ['Tienes escamas. Y tienes plumas. Decídete.', 'Dime cuál de las dos te vas a comer.'] },
  { cards: ['kraken-del-abismo', 'corsarios-navio-de-la-quilla-negra'], lines: ['…(un tentáculo saluda a la quilla, que reconoce).', '¡Todo a babor! ¡Es el de la otra vez!'] },
  { cards: ['enanos-coloso-de-las-puertas', 'minotauros-titan-de-los-pasajes'], lines: ['Por aquí no se pasa.', 'Llevo toda la vida oyendo eso. En mi propia casa.'] },
  { cards: ['zorra-de-nueve-colas', 'mono-saltarin'], lines: ['Conozco ese truco. Es mío.', '¡Era! ¡Te lo robé hace dos vidas!'] },
]

const nameOf = (id: string) => CARD_BY_ID[id]?.name.split(/ · |, /)[0] ?? id

export interface Encounter { readonly id: string; readonly speakers: readonly { readonly name: string; readonly line: string; readonly cardId: string }[] }

/** La primera pareja que acaba de encontrarse y aún no se ha hablado. */
export const reunionOn = (state: MatchState, told: ReadonlySet<string>): Encounter | undefined => {
  const side = (id: string) => state.board.find((piece) => piece.cardId === id)?.owner
  for (const { cards: [a, b], lines } of REUNIONS) {
    const id = `${a}+${b}`
    const owner = told.has(id) ? undefined : side(a)
    if (!owner || !state.board.some((piece) => piece.cardId === b && piece.owner !== owner)) continue
    return { id, speakers: [{ name: nameOf(a), line: lines[0], cardId: a }, { name: nameOf(b), line: lines[1], cardId: b }] }
  }
  return undefined
}
