import { Component, type ReactNode } from 'react'
import { ErrorBox, Page } from '@/ui'
import { clearReloadFlag } from './reloadOnce'

type ScreenBoundaryProps = { children: ReactNode }
type ScreenBoundaryState = { failed: boolean }

/**
 * Catches a screen file that still fails to load after the one reload in main.tsx.
 * It shows an error box instead of a blank page. Give it a `key` per route, so it mounts once per screen.
 */
export class ScreenBoundary extends Component<ScreenBoundaryProps, ScreenBoundaryState> {
  state: ScreenBoundaryState = { failed: false }

  static getDerivedStateFromError(): ScreenBoundaryState {
    return { failed: true }
  }

  // It mounts only after the screen file loads, or fails. A load that works clears the reload flag.
  componentDidMount() {
    if (!this.state.failed) clearReloadFlag(sessionStorage)
  }

  render() {
    if (!this.state.failed) return this.props.children
    return (
      <Page>
        <ErrorBox
          title="This page did not load"
          text="Check your connection and try again."
          retryLabel="Try again"
          onRetry={() => location.reload()}
        />
      </Page>
    )
  }
}
