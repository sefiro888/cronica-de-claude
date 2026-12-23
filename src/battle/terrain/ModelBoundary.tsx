import { Component, type ReactNode } from 'react'

/** Si un modelo no se puede descargar, se queda la silueta y la partida sigue. */
export class ModelBoundary extends Component<{ fallback: ReactNode; children: ReactNode }, { failed: boolean }> {
  override state = { failed: false }
  static getDerivedStateFromError() { return { failed: true } }
  override render() { return this.state.failed ? this.props.fallback : this.props.children }
}
