/**
 * Hay alguien escribiendo en un campo. Los atajos de una tecla tienen que
 * mirarlo antes de actuar: buscar «escudo» en mitad de una partida acababa el
 * turno al llegar a la letra de «Finalizar turno».
 */
export const isTyping = (target: EventTarget | null): boolean =>
  target instanceof HTMLElement && (target.isContentEditable || ['INPUT', 'TEXTAREA', 'SELECT'].includes(target.tagName))
