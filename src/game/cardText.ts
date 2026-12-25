/** La interfaz pone las comillas: unas 250 citas ya venían entrecomilladas y salían dobles. Con ellas se iba también el punto («…».), que va dentro. */
export const bareQuote = (text: string): string => /^«[^«»]*»\.?$/.test(text)
  ? text.replace(/^«|»\.?$/g, '').replace(/([^.!?…])$/, '$1.') : text;
