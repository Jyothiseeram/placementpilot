import { useState } from "react";
import { useNavigate } from "react-router-dom";
import { LogOut } from "lucide-react";
import { ROUTES } from "../../app/routes.js";
import { useAuth } from "../../hooks/useAuth.js";
import { toAppError } from "../../shared/errors.js";
import { toast } from "../ui/toast.js";

/**
 * Reusable Sign Out button wired to AuthContext.signOut with error handling.
 */
function SignOutButton({
  redirectTo = ROUTES.LOGIN,
  className = "",
  showIcon = true,
  onAfterSignOut,
  children = "Sign Out",
  ...buttonProps
}) {
  const { signOut } = useAuth();
  const navigate = useNavigate();
  const [isSigningOut, setIsSigningOut] = useState(false);

  async function handleSignOut() {
    if (isSigningOut) return;
    setIsSigningOut(true);

    try {
      await signOut();
      onAfterSignOut?.();
      toast.success("Signed out successfully.");
      navigate(redirectTo, { replace: true });
    } catch (err) {
      const appError = toAppError(
        err,
        "Unable to sign out. Please try again."
      );
      toast.error(appError.message);
    } finally {
      setIsSigningOut(false);
    }
  }

  return (
    <button
      type="button"
      className={className}
      onClick={handleSignOut}
      disabled={isSigningOut}
      aria-busy={isSigningOut}
      {...buttonProps}
    >
      {showIcon ? <LogOut size={16} aria-hidden="true" /> : null}
      <span>{isSigningOut ? "Signing out..." : children}</span>
    </button>
  );
}

export default SignOutButton;
