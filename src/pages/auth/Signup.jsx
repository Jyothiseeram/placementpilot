
import { useState } from "react";
import { Link } from "react-router-dom";
import { Eye, EyeOff } from "lucide-react";
import "./Signup.css";

function Signup() {
  const [showPassword, setShowPassword] = useState(false);
  const [showConfirmPassword, setShowConfirmPassword] = useState(false);

  return (
    <div className="signup-page">

      {/* LEFT BRANDING SECTION */}
      <section className="signup-left">
        <div className="signup-brand">PlacementPilot</div>

        <h1>Your Placement Journey Starts Here.</h1>

        <p className="signup-description">
          Build your skills, prepare for interviews, and move
          confidently towards your dream career.
        </p>

        <div className="signup-benefits">
          <div className="signup-benefit">
            <span className="benefit-icon">✓</span>
            Structured learning roadmaps
          </div>

          <div className="signup-benefit">
            <span className="benefit-icon">✓</span>
            Interview preparation and practice
          </div>

          <div className="signup-benefit">
            <span className="benefit-icon">✓</span>
            Track your placement preparation
          </div>
        </div>
      </section>

      {/* RIGHT SIGNUP SECTION */}
      <section className="signup-right">
        <div className="signup-card">

          <h2>Create Account</h2>

          <p className="signup-subtitle">
            Join PlacementPilot and start preparing today.
          </p>

          <form className="signup-form">

            {/* FULL NAME */}
            <div className="signup-field">
              <label htmlFor="fullName">Full Name</label>
              <input
                id="fullName"
                type="text"
                placeholder="Enter your full name"
              />
            </div>

            {/* EMAIL */}
            <div className="signup-field">
              <label htmlFor="email">Email Address</label>
              <input
                id="email"
                type="email"
                placeholder="Enter your email"
              />
            </div>

            {/* PASSWORD */}
            <div className="signup-field">
              <label htmlFor="password">Password</label>

              <div className="password-input-wrapper">
                <input
                  id="password"
                  type={showPassword ? "text" : "password"}
                  placeholder="Create a password"
                />

                <button
                  type="button"
                  className="password-toggle"
                  onClick={() => setShowPassword(!showPassword)}
                  aria-label={showPassword ? "Hide password" : "Show password"}
                >
                  {showPassword ? (
                    <EyeOff size={19} />
                  ) : (
                    <Eye size={19} />
                  )}
                </button>
              </div>
            </div>

            {/* CONFIRM PASSWORD */}
            <div className="signup-field">
              <label htmlFor="confirmPassword">Confirm Password</label>

              <div className="password-input-wrapper">
                <input
                  id="confirmPassword"
                  type={showConfirmPassword ? "text" : "password"}
                  placeholder="Confirm your password"
                />

                <button
                  type="button"
                  className="password-toggle"
                  onClick={() =>
                    setShowConfirmPassword(!showConfirmPassword)
                  }
                  aria-label={
                    showConfirmPassword ? "Hide password" : "Show password"
                  }
                >
                  {showConfirmPassword ? (
                    <EyeOff size={19} />
                  ) : (
                    <Eye size={19} />
                  )}
                </button>
              </div>
            </div>

            {/* COLLEGE */}
            <div className="signup-field">
              <label htmlFor="college">College Name</label>
              <input
                id="college"
                type="text"
                placeholder="Enter your college name"
              />
            </div>

            {/* GRADUATION YEAR */}
            <div className="signup-field">
              <label htmlFor="graduationYear">Graduation Year</label>
              <input
                id="graduationYear"
                type="number"
                placeholder="e.g. 2027"
              />
            </div>

            <button type="submit" className="signup-button">
              Create Account
            </button>

          </form>

          <p className="signup-login">
            Already have an account? <Link to="/login">Login</Link>
          </p>

        </div>
      </section>

    </div>
  );
}

export default Signup;
