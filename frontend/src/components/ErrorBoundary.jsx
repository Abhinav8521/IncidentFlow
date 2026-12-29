import React from 'react';

export default class ErrorBoundary extends React.Component {
  constructor(props) {
    super(props);
    this.state = { hasError: false };
  }

  static getDerivedStateFromError() {
    return { hasError: true };
  }

  componentDidCatch(error) {
    console.error('Unhandled UI error:', error);
  }

  render() {
    if (this.state.hasError) {
      return (
        <div className="login">
          <div className="panel auth">
            <h1>Something went wrong</h1>
            <p className="muted">
              An unexpected display error occurred. Reload the page to continue.
            </p>
            <button type="button" onClick={() => window.location.reload()}>
              Reload IncidentFlow
            </button>
          </div>
        </div>
      );
    }

    return this.props.children;
  }
}
