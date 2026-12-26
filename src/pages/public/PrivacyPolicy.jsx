import { Link } from "react-router-dom";
import { ROUTES } from "../../app/routes.js";
import { usePageTitle } from "../../hooks/usePageTitle.js";
import "../../components/landing/LandingSections.css";
import "../../styles/publicPages.css";

/**
 * Public Privacy Policy page describing data collection, AI processing,
 * retention placeholders, and security for PlacementPilot's public beta.
 */
function PrivacyPolicy() {
  usePageTitle(
    "Privacy Policy",
    "Learn what data PlacementPilot collects during the public beta, how AI processing and Supabase RLS work, and how to contact us."
  );

  return (
    <div>
      <section className="public-page-hero">
        <div className="public-page-hero-inner">
          <span className="landing-eyebrow">Legal · Data Protection</span>
          <h1>Privacy Policy</h1>
          <p className="public-page-lead">
            Learn how PlacementPilot collects, processes, and isolates your
            placement preparation data during the public beta.
          </p>
        </div>
      </section>

      <div className="public-page-body">
        <article className="public-legal-doc" aria-label="Privacy Policy">
          <p className="public-legal-meta">
            Effective Date: [effective date to be confirmed] · Operated by an
            individual project owner / developer (Public Beta)
          </p>

          <section
            className="public-legal-section"
            aria-labelledby="pp-operator"
          >
            <h2 id="pp-operator">1. Who Operates PlacementPilot</h2>
            <p>
              PlacementPilot is operated by an individual project owner /
              developer as a public beta placement preparation platform. For
              privacy questions or data requests, contact{" "}
              <strong>[support email]</strong>.
            </p>
          </section>

          <section
            className="public-legal-section"
            aria-labelledby="pp-collect"
          >
            <h2 id="pp-collect">2. Information We Collect</h2>
            <p>
              We collect only the information you provide or generate while
              using the workspace:
            </p>
            <ul>
              <li>
                <strong>Account &amp; Authentication Data:</strong> Your email
                address, verification status, and authentication session data
                managed by Supabase Auth. Plaintext passwords are never stored in
                browser storage.
              </li>
              <li>
                <strong>Academic Profile &amp; Preferences:</strong> Full name,
                optional college name, branch, graduation year, avatar URL,
                target role, preferred domains, and daily study goal.
              </li>
              <li>
                <strong>Preparation Workspace Records:</strong> Company
                applications, job descriptions, selection rounds, skill-gap
                assessments, personalized roadmaps, aptitude MCQ attempts,
                technical interview response drafts, 100 DSA tracker statuses
                and notes, code drafts, and bookmarks.
              </li>
            </ul>
          </section>

          <section className="public-legal-section" aria-labelledby="pp-use">
            <h2 id="pp-use">3. How We Use Your Information</h2>
            <ul>
              <li>
                To authenticate your account, verify your email address, and
                support password recovery.
              </li>
              <li>
                To compute topic mastery, readiness indicators, and synchronized
                progress across your company preparation roadmaps.
              </li>
              <li>
                To run job-description skill extraction and roadmap enrichment
                when you explicitly request analysis.
              </li>
              <li>
                To maintain platform security and prevent abuse or unauthorized
                access.
              </li>
            </ul>
          </section>

          <section className="public-legal-section" aria-labelledby="pp-ai">
            <h2 id="pp-ai">4. AI Processing &amp; Infrastructure Providers</h2>
            <p>
              PlacementPilot uses third-party infrastructure and optional
              external AI services to deliver the public beta:
            </p>
            <ul>
              <li>
                <strong>Supabase:</strong> Provides PostgreSQL database hosting,
                user authentication, and server-side Edge Functions.
              </li>
              <li>
                <strong>External AI Providers (Google Gemini &amp; Optional OpenAI Fallback):</strong>{" "}
                When you initiate job-description analysis or roadmap
                enrichment, our server-side Edge Function sends the company name,
                job role, job description, submitted skills, selection rounds, and
                relevant topic context to <strong>Google Gemini</strong> when
                configured. When roadmap enrichment is triggered, those inputs
                also include your evaluated skill <strong>learning status</strong>{" "}
                and <strong>evidence summaries</strong> for that application.{" "}
                <strong>OpenAI</strong> may be used as a fallback provider only
                if configured on the server. When external AI providers are
                unavailable or unconfigured, PlacementPilot uses deterministic
                local analysis instead.
              </li>
              <li>
                <strong>Provider Terms &amp; Sensitive Input Notice:</strong>{" "}
                Data sent to external AI providers is subject to the applicable
                provider&apos;s terms, privacy policies, and server
                configuration. Do not paste confidential, proprietary, or
                sensitive personal information into job descriptions or free-text
                fields.
              </li>
              <li>
                <strong>Hosting &amp; Typography:</strong> The web application
                is hosted on Vercel and loads web font assets from Google Fonts.
              </li>
            </ul>
          </section>

          <section
            className="public-legal-section"
            aria-labelledby="pp-security"
          >
            <h2 id="pp-security">5. Data Isolation &amp; Security</h2>
            <p>
              Student-owned database tables enforce PostgreSQL{" "}
              <strong>Row-Level Security (RLS)</strong> so authenticated
              students can access and modify only their own workspace records.
              Privileged account fields, aptitude answer keys, and technical
              reference answers are enforced server-side, and authentication flows
              use PKCE verification.
            </p>
          </section>

          <section
            className="public-legal-section"
            aria-labelledby="pp-retention"
          >
            <h2 id="pp-retention">
              6. Data Retention, Controls &amp; Deletion Requests
            </h2>
            <p>
              You can review and update your profile, study preferences, and
              password in{" "}
              <Link to={ROUTES.PROFILE} className="public-legal-link">
                My Profile
              </Link>{" "}
              and{" "}
              <Link to={ROUTES.ACCOUNT_SETTINGS} className="public-legal-link">
                Account Settings
              </Link>
              , and you can edit or delete individual company applications,
              notes, and bookmarks within your workspace.{" "}
              <strong>
                Self-service full account deletion is not currently available in
                the application UI.
              </strong>
            </p>
            <ul>
              <li>
                <strong>Retention Period:</strong>{" "}
                <em>[retention period and inactivity/account lifecycle rules to be confirmed before general launch]</em>
              </li>
              <li>
                <strong>Deletion Requests &amp; Timeline:</strong> To request
                account or personal data deletion during the public beta, email{" "}
                <strong>[support email]</strong> from your registered email
                address. Processing timeline:{" "}
                <em>[deletion request turnaround timeline to be confirmed]</em>.
              </li>
              <li>
                <strong>Backups &amp; Logs:</strong>{" "}
                <em>[database backup retention and purge behavior to be confirmed]</em>
              </li>
            </ul>
          </section>

          <section
            className="public-legal-section"
            aria-labelledby="pp-changes"
          >
            <h2 id="pp-changes">7. Updates to This Policy</h2>
            <p>
              This Privacy Policy may be updated as retention rules, support
              channels, or platform features are finalized during the public
              beta. Updated versions will be posted on this page.
            </p>
          </section>

          <div className="public-legal-footer-nav">
            <Link to={ROUTES.TERMS} className="landing-link-btn">
              Read Terms of Service
            </Link>
            <Link
              to={ROUTES.REGISTER}
              className="landing-link-btn landing-link-btn--primary"
            >
              Create Free Account
            </Link>
          </div>
        </article>
      </div>
    </div>
  );
}

export default PrivacyPolicy;
