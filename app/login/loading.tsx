export default function LoginLoading() {
  return (
    <div className="login-shell">
      <div className="login-visual login-visual-skeleton" aria-hidden />
      <div className="login-panel">
        <div className="login-panel-bg" aria-hidden />
        <div className="login-panel-inner">
          <div className="login-form-card">
            <div className="login-form-card-accent" aria-hidden />
            <div className="login-form-card-body login-form-skeleton">
              <div className="login-skeleton-line login-skeleton-line-sm" />
              <div className="login-skeleton-line login-skeleton-line-lg" />
              <div className="login-skeleton-line login-skeleton-line-md" />
              <div className="login-skeleton-field" />
              <div className="login-skeleton-field" />
              <div className="login-skeleton-button" />
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
