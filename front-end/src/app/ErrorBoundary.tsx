import { Component } from 'react'
import type { ReactNode } from 'react'

type BoundaryProps = {
  children: ReactNode
  fallback: ReactNode
  resetKey?: string
}

type BoundaryState = { failed: boolean }

export class ErrorBoundary extends Component<BoundaryProps, BoundaryState> {
  state = { failed: false }

  static getDerivedStateFromError(): BoundaryState {
    return { failed: true }
  }

  componentDidUpdate(previous: BoundaryProps, previousState: BoundaryState) {
    if (previousState.failed && previous.resetKey !== this.props.resetKey) {
      this.setState({ failed: false })
    }
  }

  render() {
    return this.state.failed ? this.props.fallback : this.props.children
  }
}
