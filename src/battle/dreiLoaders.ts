/**
 * Lo único de drei que necesita la precarga del escenario.
 *
 * `import('@react-three/drei')` a secas importaba el espacio de nombres
 * entero: el empaquetador no puede descartar lo que no se usa y metía toda
 * la librería (1,5 MB) más hls.js (0,5 MB, de `useVideoTexture`) en la
 * descarga de la batalla. Importar este módulo deja solo lo necesario.
 */
export { useGLTF, useTexture } from '@react-three/drei'
