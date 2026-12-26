import { Link } from "react-router-dom";
import { ROUTES } from "../../app/routes.js";
import { usePageTitle } from "../../hooks/usePageTitle.js";
import "../../components/landing/LandingSections.css";
import "../../styles/publicPages.css";

/**
 * Public Terms of Service page for the PlacementPilot public beta.
 */
function TermsOfService() {
  usePageTitle(
    "Terms of Service",
    "Read the Terms of Service governing access to PlacementPilot's public beta placement preparation platform."
  );

  return (
    <div>
      <section className="public-page-hero">
        <div className="public-page-hero-inner">
          <span className="landing-eyebrow">Legal · Public Beta</span>
          <h1>Terms of Service</h1>
          <p className="public-page-lead">
            Please read these Terms of Service carefully before creating an
            account or using PlacementPilot.
          </p>
        </div>
      </section>

      <div className="public-page-body">
        <article className="public-legal-doc" aria-label="Terms of Service">
          <p className="public-legal-meta">
            Effective Date: [effective date to be confirmed] · Operated by an
            individual project owner / developer (Public Beta)
          </p>

          <section
            className="public-legal-section"
            aria-labelledby="tos-acceptance"
          >
            <h2 id="tos-acceptance">1. Operator &amp; Acceptance of Terms</h2>
            <p>
              PlacementPilot is operated by an individual project owner /
              developer for student placement preparation. By creating an
              account or accessing PlacementPilot, you agree to these Terms of
              Service and our{" "}
              <Link to={ROUTES.PRIVACY} className="public-legal-link">
                Privacy Policy
              </Link>
              . If you do not agree, please do not register for or use the
              platform.
            </p>
          </section>

          <section className="public-legal-section" aria-labelledby="tos-beta">
            <h2 id="tos-beta">2. Public Beta Scope &amp; Feature Availability</h2>
            <p>
              PlacementPilot is provided as a <strong>public beta</strong> for
              student campus placement preparation. Core modules—including
              Company Applications, Skill Gap Analysis, Personalized Roadmaps,
              Aptitude Practice, Technical Preparation, and the 100 DSA Tracker
              with code drafts—are active for use.
            </p>
            <p>
              Modules marked <strong>Coming Soon</strong> (including automated
              live code execution, HR &amp; Behavioural question banks, Mock
              Interviews, Study Planner, Resume Builder, Progress Analytics, and
              Admin workflows) are not yet enabled. Features may change, be
              updated, or experience downtime during the public beta without an
              uptime commitment.
            </p>
          </section>

          <section
            className="public-legal-section"
            aria-labelledby="tos-accounts"
          >
            <h2 id="tos-accounts">3. Student Accounts &amp; Security</h2>
            <ul>
              <li>
                You must provide accurate registration information, verify your
                email address, and choose a strong password.
              </li>
              <li>
                You are responsible for safeguarding your login credentials and
                for activity performed through your account.
              </li>
              <li>
                Accounts may be suspended or deactivated if used in violation of
                these terms or in ways that threaten platform security or
                availability.
              </li>
            </ul>
          </section>

          <section
            className="public-legal-section"
            aria-labelledby="tos-acceptable-use"
          >
            <h2 id="tos-acceptable-use">4. Acceptable Use</h2>
            <p>
              PlacementPilot is intended for personal educational and interview
              preparation use. You agree not to:
            </p>
            <ul>
              <li>
                Attempt to bypass authentication, Row-Level Security boundaries,
                server-side grading checks, or API rate limits.
              </li>
              <li>
                Send automated, abusive, or excessive requests to AI job
                description analysis or roadmap enrichment endpoints.
              </li>
              <li>
                Submit unlawful, infringing, or malicious content in job
                descriptions, notes, or code drafts.
              </li>
              <li>
                Scrape, reverse-engineer, or redistribute platform question
                banks, reference answers, or curriculum materials without
                permission.
              </li>
            </ul>
          </section>

          <section className="public-legal-section" aria-labelledby="tos-ai">
            <h2 id="tos-ai">
              5. User Content &amp; Educational Guidance Disclaimer
            </h2>
            <p>
              You retain ownership of the company application entries, job
              descriptions, personal notes, and draft responses you submit. When
              you trigger job-description analysis or roadmap enrichment, your
              submitted inputs may be processed by configured server-side AI
              providers or by PlacementPilot&apos;s deterministic local analysis.
            </p>
            <p>
              All readiness metrics, skill-gap evaluations, practice scores, and
              study roadmaps are educational planning aids only. They do not
              constitute professional career guarantees and do not guarantee
              interview shortlists or job offers.
            </p>
          </section>

          <section
            className="public-legal-section"
            aria-labelledby="tos-external"
          >
            <h2 id="tos-external">6. Third-Party Links &amp; Resources</h2>
            <p>
              PlacementPilot links to external learning resources and coding
              platforms (such as GeeksforGeeks, LeetCode, MDN Web Docs, and
              YouTube). Those third-party services are operated independently and
              are governed by their own terms and privacy practices.
            </p>
          </section>

          <section
            className="public-legal-section"
            aria-labelledby="tos-liability"
          >
            <h2 id="tos-liability">7. Beta Service &amp; Liability Scope</h2>
            <p>
              PlacementPilot is provided during the public beta on an
              &ldquo;as is&rdquo; and &ldquo;as available&rdquo; basis. Nothing
              in these Terms excludes or limits any rights, warranties, or
              remedies that cannot be excluded or limited under applicable
              mandatory law.
            </p>
            <p>
              Subject to applicable mandatory laws, the individual project owner
              / developer is not responsible for temporary service
              interruptions, third-party provider outages, or decisions made
              based on educational roadmaps or AI-assisted analysis.
            </p>
          </section>

          <section
            className="public-legal-section"
            aria-labelledby="tos-governing-law"
          >
            <h2 id="tos-governing-law">8. Governing Law</h2>
            <p>
              These Terms of Service are governed by the laws of India, subject
              to any applicable mandatory consumer protection or local laws that
              apply to you.
            </p>
          </section>

          <section
            className="public-legal-section"
            aria-labelledby="tos-changes"
          >
            <h2 id="tos-changes">9. Updates to These Terms</h2>
            <p>
              These Terms may be updated as PlacementPilot evolves during or
              after the public beta. Continued use of the platform after updated
              Terms are posted indicates acceptance of the revised Terms.
            </p>
          </section>

          <section
            className="public-legal-section"
            aria-labelledby="tos-contact"
          >
            <h2 id="tos-contact">10. Contact</h2>
            <p>
              If you have questions about these Terms of Service or need to
              report an issue during the public beta, contact the project
              owner / developer at <strong>[support email]</strong>.
            </p>
          </section>

          <div className="public-legal-footer-nav">
            <Link to={ROUTES.PRIVACY} className="landing-link-btn">
              Read Privacy Policy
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

export default TermsOfService;
