import { Link } from "react-router-dom";
import "./PageHeader.css";

/**
 * Shared SaaS page header with optional eyebrow, breadcrumbs, title, description, and right-aligned actions.
 */
function PageHeader({
  eyebrow,
  title,
  description,
  breadcrumbs = [],
  actions = null,
  className = "",
}) {
  return (
    <header className={`pp-page-header ${className}`.trim()}>
      <div className="pp-page-header__copy">
        {breadcrumbs.length > 0 ? (
          <nav className="pp-page-header__breadcrumbs" aria-label="Page breadcrumbs">
            {breadcrumbs.map((crumb, index) => (
              <span key={`${crumb.label}-${index}`} className="pp-page-header__crumb-wrap">
                {index > 0 ? (
                  <span className="pp-page-header__sep" aria-hidden="true">
                    /
                  </span>
                ) : null}
                {crumb.to ? (
                  <Link to={crumb.to} className="pp-page-header__crumb-link">
                    {crumb.label}
                  </Link>
                ) : (
                  <span className="pp-page-header__crumb-current" aria-current="page">
                    {crumb.label}
                  </span>
                )}
              </span>
            ))}
          </nav>
        ) : null}

        {eyebrow ? (
          <div className="pp-page-header__eyebrow">{eyebrow}</div>
        ) : null}

        <h1 className="pp-page-header__title">{title}</h1>

        {description ? (
          <p className="pp-page-header__description">{description}</p>
        ) : null}
      </div>

      {actions ? (
        <div className="pp-page-header__actions">{actions}</div>
      ) : null}
    </header>
  );
}

export default PageHeader;
