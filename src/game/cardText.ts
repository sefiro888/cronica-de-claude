/** La interfaz pone las comillas: unas 250 citas ya venían entrecomilladas y salían dobles. */
export const bareQuote = (text: string): string => /^«[^«»]*»\.?$/.test(text) ? text.replace(/^«|»\.?$/g, '') : text;
