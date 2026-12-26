import { useEffect, useRef, useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { ChevronDown, LogOut, Settings, User } from "lucide-react";
import { ROUTES } from "../../app/routes.js";
import { useAuth } from "../../hooks/useAuth.js";
import { toAppError } from "../../shared/errors.js";
import { isValidHttpUrl } from "../../shared/utils/validators.js";
import { toast } from "../ui/toast.js";
import { getProfileInitials } from "./dashboardHelpers.js";

/**
 * Accessible topbar profile avatar and dropdown menu (My Profile, Account Settings, Logout).
 */
function ProfileMenu() {
  const { user, profile, signOut } = useAuth();
  const navigate = useNavigate();
  const [open, setOpen] = useState(false);
  const [isSigningOut, setIsSigningOut] = useState(false);
  const [failedAvatarUrl, setFailedAvatarUrl] = useState(null);
  const containerRef = useRef(null);

  const displayName =
    profile?.full_name ||
    user?.user_metadata?.full_name ||
    user?.email ||
    "Student";
  const email = user?.email || "";
  const safeAvatarUrl = isValidHttpUrl(profile?.avatar_url)
    ? profile.avatar_url.trim()
    : null;
  const showAvatarImage = Boolean(
    safeAvatarUrl && failedAvatarUrl !== safeAvatarUrl
  );
  const initials = getProfileInitials(displayName);

  useEffect(() => {
    if (!open) return undefined;

    function handleClickOutside(event) {
      if (containerRef.current && !containerRef.current.contains(event.target)) {
        setOpen(false);
      }
    }

    function handleKeyDown(event) {
      if (event.key === "Escape") {
        setOpen(false);
      }
    }

    document.addEventListener("mousedown", handleClickOutside);
    document.addEventListener("keydown", handleKeyDown);
    return () => {
      document.removeEventListener("mousedown", handleClickOutside);
      document.removeEventListener("keydown", handleKeyDown);
    };
  }, [open]);

  async function handleLogout() {
    if (isSigningOut) return;
    setIsSigningOut(true);

    try {
      await signOut();
      setOpen(false);
      toast.success("Signed out successfully.");
      navigate(ROUTES.LOGIN, { replace: true });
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
    <div className="pp-profile-menu" ref={containerRef}>
      <button
        type="button"
        className="pp-profile-menu__trigger"
        aria-haspopup="menu"
        aria-expanded={open}
        aria-label="Open profile menu"
        onClick={() => setOpen((prev) => !prev)}
      >
        {showAvatarImage ? (
          <img
            src={safeAvatarUrl}
            alt={displayName}
            className="pp-profile-menu__avatar-img"
            onError={() => setFailedAvatarUrl(safeAvatarUrl)}
          />
        ) : (
          <span className="pp-profile-menu__avatar" aria-hidden="true">
            {initials}
          </span>
        )}
        <span className="pp-profile-menu__name">{displayName}</span>
        <ChevronDown
          size={15}
          aria-hidden="true"
          className={`pp-profile-menu__chevron ${
            open ? "pp-profile-menu__chevron--open" : ""
          }`.trim()}
        />
      </button>

      {open ? (
        <div
          className="pp-profile-menu__dropdown"
          role="menu"
          aria-label="Account actions"
        >
          <div className="pp-profile-menu__header">
            <div className="pp-profile-menu__header-name">{displayName}</div>
            {email ? (
              <div className="pp-profile-menu__header-email">{email}</div>
            ) : null}
          </div>

          <Link
            to={ROUTES.PROFILE}
            role="menuitem"
            className="pp-profile-menu__item"
            onClick={() => setOpen(false)}
          >
            <User size={16} aria-hidden="true" />
            <span>My Profile</span>
          </Link>

          <Link
            to={ROUTES.ACCOUNT_SETTINGS}
            role="menuitem"
            className="pp-profile-menu__item"
            onClick={() => setOpen(false)}
          >
            <Settings size={16} aria-hidden="true" />
            <span>Account Settings</span>
          </Link>

          <div className="pp-profile-menu__divider" role="separator" />

          <button
            type="button"
            role="menuitem"
            className="pp-profile-menu__item pp-profile-menu__item--danger"
            onClick={handleLogout}
            disabled={isSigningOut}
          >
            <LogOut size={16} aria-hidden="true" />
            <span>{isSigningOut ? "Signing out..." : "Logout"}</span>
          </button>
        </div>
      ) : null}
    </div>
  );
}

export default ProfileMenu;
