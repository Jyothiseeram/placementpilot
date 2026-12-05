import { Component } from "react";
import ErrorState from "../ui/ErrorState.jsx";

/**
 * Top-level React error boundary preventing unrecovered white screens.
 */
class ErrorBoundary extends Component {
  constructor(props) {
    super(props);
    this.state = { hasError: false, error: null };
  }

  static getDerivedStateFromError(error) {
    return { hasError: true, error };
  }

  handleReset = () => {
    this.setState({ hasError: false, error: null });
    this.props.onReset?.();
  };

  render() {
    if (this.state.hasError) {
      if (this.props.fallback) {
        return this.props.fallback;
      }

      return (
        <div style={{ padding: "2rem", maxWidth: "560px", margin: "2rem auto" }}>
          <ErrorState
            title="Something went wrong"
            message={
              this.state.error?.message ||
              "An unexpected error occurred while rendering this page."
            }
            onRetry={this.handleReset}
            retryLabel="Reload view"
          />
        </div>
      );
    }

    return this.props.children;
  }
}

export default ErrorBoundary;
