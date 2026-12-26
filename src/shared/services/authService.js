import { AppError, toAppError } from "../errors.js";
import { getSupabase } from "../supabaseRegistry.js";

const PROFILE_COLUMNS =
  "id, full_name, college_name, graduation_year, role, branch, avatar_url, is_active, created_at, updated_at";

const codeExchangePromises = new Map();
const otpVerifyPromises = new Map();

/**
 * Clears in-memory deduplication maps (intended for isolated unit tests).
 */
export function clearPendingAuthExchanges() {
  codeExchangePromises.clear();
  otpVerifyPromises.clear();
}

/**
 * Normalizes Supabase Auth errors into user-friendly AppError instances
 * without exposing raw secrets or backend internals.
 * @param {unknown} error
 * @param {string} [fallbackMessage]
 * @returns {AppError}
 */
export function mapAuthError(
  error,
  fallbackMessage = "Authentication failed. Please try again."
) {
  const appError = toAppError(error, fallbackMessage);
  const rawMessage = String(appError.message || "").toLowerCase();
  const rawCode = String(appError.code || "").toLowerCase();

  if (
    rawCode === "invalid_credentials" ||
    rawMessage.includes("invalid login credentials")
  ) {
    return new AppError("Invalid email or password. Please check your credentials and try again.", {
      code: "INVALID_CREDENTIALS",
      status: appError.status ?? 400,
      cause: error,
    });
  }

  if (
    rawCode === "email_not_confirmed" ||
    rawMessage.includes("email not confirmed")
  ) {
    return new AppError(
      "Your email address is not verified yet. Please check your inbox or request a new verification link.",
      {
        code: "EMAIL_NOT_CONFIRMED",
        status: appError.status ?? 400,
        cause: error,
      }
    );
  }

  if (
    rawCode === "user_already_exists" ||
    rawMessage.includes("already registered") ||
    rawMessage.includes("already exists")
  ) {
    return new AppError(
      "An account with this email already exists. Try signing in or resetting your password.",
      {
        code: "USER_ALREADY_EXISTS",
        status: appError.status ?? 422,
        cause: error,
      }
    );
  }

  if (
    rawCode === "over_email_send_rate_limit" ||
    rawCode === "over_request_rate_limit" ||
    appError.status === 429 ||
    rawMessage.includes("rate limit") ||
    rawMessage.includes("security purposes")
  ) {
    return new AppError(
      "Too many requests in a short time. Please wait a moment before trying again.",
      {
        code: "RATE_LIMITED",
        status: 429,
        cause: error,
      }
    );
  }

  if (
    rawCode === "same_password" ||
    rawMessage.includes("new password should be different")
  ) {
    return new AppError(
      "Please choose a new password that is different from your current password.",
      {
        code: "SAME_PASSWORD",
        status: appError.status ?? 422,
        cause: error,
      }
    );
  }

  if (
    rawCode === "weak_password" ||
    rawMessage.includes("password should be at least")
  ) {
    return new AppError(
      "Password does not meet security requirements. Please choose a stronger password.",
      {
        code: "WEAK_PASSWORD",
        status: appError.status ?? 422,
        cause: error,
      }
    );
  }

  if (
    rawCode === "refresh_token_not_found" ||
    rawCode === "session_expired" ||
    rawCode === "session_not_found" ||
    rawMessage.includes("refresh token") ||
    rawMessage.includes("session expired")
  ) {
    return new AppError("Your session has expired. Please log in again.", {
      code: "SESSION_EXPIRED",
      status: appError.status ?? 401,
      cause: error,
    });
  }

  if (
    rawCode === "otp_expired" ||
    rawMessage.includes("expired") ||
    rawMessage.includes("invalid") && rawMessage.includes("token")
  ) {
    return new AppError(
      "This verification or recovery link is invalid or has expired. Please request a new one.",
      {
        code: "TOKEN_EXPIRED_OR_INVALID",
        status: appError.status ?? 400,
        cause: error,
      }
    );
  }

  return appError;
}

/**
 * Signs in an existing user with email and password.
 * @param {{ email: string, password: string }} params
 * @returns {Promise<{ user: object | null, session: object | null }>}
 */
export async function signInWithPassword({ email, password }) {
  const supabase = getSupabase();
  const { data, error } = await supabase.auth.signInWithPassword({
    email: email.trim(),
    password,
  });

  if (error) {
    throw mapAuthError(error, "Unable to sign in. Please try again.");
  }

  return {
    user: data?.user ?? null,
    session: data?.session ?? null,
  };
}

/**
 * Registers a new student account via Supabase Auth.
 * Server-side triggers assign the default student role and ignore client role fields.
 * @param {{
 *   fullName: string,
 *   email: string,
 *   password: string,
 *   collegeName?: string,
 *   graduationYear?: string | number,
 *   emailRedirectTo?: string
 * }} params
 * @returns {Promise<{
 *   user: object | null,
 *   session: object | null,
 *   requiresEmailConfirmation: boolean,
 *   isExistingUnconfirmedOrObfuscated: boolean
 * }>}
 */
export async function signUpWithPassword({
  fullName,
  email,
  password,
  collegeName,
  graduationYear,
  emailRedirectTo,
}) {
  const supabase = getSupabase();

  const metadata = {
    full_name: fullName.trim(),
  };

  if (typeof collegeName === "string" && collegeName.trim()) {
    metadata.college_name = collegeName.trim();
  }

  if (
    graduationYear !== undefined &&
    graduationYear !== null &&
    String(graduationYear).trim() !== ""
  ) {
    metadata.graduation_year = String(graduationYear).trim();
  }

  const options = { data: metadata };
  if (emailRedirectTo) {
    options.emailRedirectTo = emailRedirectTo;
  }

  const { data, error } = await supabase.auth.signUp({
    email: email.trim(),
    password,
    options,
  });

  if (error) {
    throw mapAuthError(error, "Unable to create your account. Please try again.");
  }

  const user = data?.user ?? null;
  const session = data?.session ?? null;
  const isExistingUnconfirmedOrObfuscated = Boolean(
    user && Array.isArray(user.identities) && user.identities.length === 0
  );

  return {
    user,
    session,
    requiresEmailConfirmation: Boolean(user && !session),
    isExistingUnconfirmedOrObfuscated,
  };
}

/**
 * Requests a password reset email from Supabase Auth.
 * @param {{ email: string, redirectTo?: string }} params
 * @returns {Promise<void>}
 */
export async function requestPasswordReset({ email, redirectTo }) {
  const supabase = getSupabase();
  const options = redirectTo ? { redirectTo } : undefined;
  const { error } = await supabase.auth.resetPasswordForEmail(
    email.trim(),
    options
  );

  if (error) {
    throw mapAuthError(error, "Unable to send password reset email.");
  }
}

/**
 * Updates the currently authenticated (or recovery) user's password.
 * @param {{ password: string }} params
 * @returns {Promise<{ user: object | null }>}
 */
export async function updatePassword({ password }) {
  const supabase = getSupabase();
  const { data, error } = await supabase.auth.updateUser({ password });

  if (error) {
    throw mapAuthError(error, "Unable to update your password.");
  }

  return { user: data?.user ?? null };
}

/**
 * Resends the signup verification email.
 * @param {{ email: string, emailRedirectTo?: string }} params
 * @returns {Promise<void>}
 */
export async function resendVerificationEmail({ email, emailRedirectTo }) {
  const supabase = getSupabase();
  const payload = {
    type: "signup",
    email: email.trim(),
  };

  if (emailRedirectTo) {
    payload.options = { emailRedirectTo };
  }

  const { error } = await supabase.auth.resend(payload);

  if (error) {
    throw mapAuthError(error, "Unable to resend verification email.");
  }
}

/**
 * Exchanges a PKCE auth code for a session (deduplicated per code for React StrictMode safety).
 * @param {string} code
 * @returns {Promise<{ user: object | null, session: object | null }>}
 */
export function exchangeAuthCode(code) {
  if (!code) {
    return Promise.reject(
      new AppError("Verification link is invalid or missing a confirmation code.", {
        code: "TOKEN_EXPIRED_OR_INVALID",
      })
    );
  }

  const existingPromise = codeExchangePromises.get(code);
  if (existingPromise) {
    return existingPromise;
  }

  const supabase = getSupabase();
  const promise = supabase.auth
    .exchangeCodeForSession(code)
    .then(({ data, error }) => {
      if (error) {
        throw mapAuthError(error, "Verification link is invalid or has expired.");
      }

      return {
        user: data?.user ?? null,
        session: data?.session ?? null,
      };
    });

  codeExchangePromises.set(code, promise);
  return promise;
}

/**
 * Verifies an email OTP token hash from a confirmation or recovery link
 * (deduplicated per token/type for React StrictMode safety).
 * @param {{ tokenHash: string, type: string }} params
 * @returns {Promise<{ user: object | null, session: object | null }>}
 */
export function verifyAuthOtp({ tokenHash, type }) {
  if (!tokenHash || !type) {
    return Promise.reject(
      new AppError("Verification link is invalid or incomplete.", {
        code: "TOKEN_EXPIRED_OR_INVALID",
      })
    );
  }

  const cacheKey = `${type}:${tokenHash}`;
  const existingPromise = otpVerifyPromises.get(cacheKey);
  if (existingPromise) {
    return existingPromise;
  }

  const supabase = getSupabase();
  const promise = supabase.auth
    .verifyOtp({
      token_hash: tokenHash,
      type,
    })
    .then(({ data, error }) => {
      if (error) {
        throw mapAuthError(error, "Verification link is invalid or has expired.");
      }

      return {
        user: data?.user ?? null,
        session: data?.session ?? null,
      };
    });

  otpVerifyPromises.set(cacheKey, promise);
  return promise;
}

/**
 * Establishes a session from hash-fragment access/refresh tokens when present.
 * @param {{ accessToken: string, refreshToken: string }} params
 * @returns {Promise<{ user: object | null, session: object | null }>}
 */
export async function establishSessionFromTokens({ accessToken, refreshToken }) {
  const supabase = getSupabase();
  const { data, error } = await supabase.auth.setSession({
    access_token: accessToken,
    refresh_token: refreshToken,
  });

  if (error) {
    throw mapAuthError(error, "Verification link is invalid or has expired.");
  }

  return {
    user: data?.user ?? null,
    session: data?.session ?? null,
  };
}

/**
 * Signs out the current user session.
 * @returns {Promise<void>}
 */
export async function signOut() {
  const supabase = getSupabase();
  const { error } = await supabase.auth.signOut();

  if (error) {
    throw mapAuthError(error, "Unable to sign out.");
  }
}

/**
 * Checks whether a Supabase session is expired (or within a short skew window).
 * @param {object | null} session
 * @param {number} [skewSeconds=10]
 * @returns {boolean}
 */
export function isSessionExpired(session, skewSeconds = 10) {
  if (!session || typeof session.expires_at !== "number") {
    return false;
  }
  const nowSeconds = Math.floor(Date.now() / 1000);
  return session.expires_at <= nowSeconds + skewSeconds;
}

/**
 * Refreshes the active session using the refresh token.
 * @returns {Promise<object | null>}
 */
export async function refreshSession() {
  const supabase = getSupabase();
  const { data, error } = await supabase.auth.refreshSession();

  if (error) {
    throw mapAuthError(error, "Your session has expired. Please log in again.");
  }

  return data?.session ?? null;
}

/**
 * Reads the current session from Supabase Auth.
 * @returns {Promise<object | null>}
 */
export async function getSession() {
  const supabase = getSupabase();
  const { data, error } = await supabase.auth.getSession();

  if (error) {
    throw mapAuthError(error, "Unable to verify current session.");
  }

  return data?.session ?? null;
}

/**
 * Fetches the signed-in user's profile row when the profiles table is available.
 * Returns null gracefully if the profile or schema is not yet initialized.
 * @param {string} userId
 * @returns {Promise<object | null>}
 */
export async function fetchProfile(userId) {
  if (!userId) return null;

  const supabase = getSupabase();
  const { data, error } = await supabase
    .from("profiles")
    .select(PROFILE_COLUMNS)
    .eq("id", userId)
    .maybeSingle();

  if (error) {
    return null;
  }

  return data ?? null;
}

/**
 * Updates allowed mutable columns on the signed-in user's own profile.
 * Privileged columns (id, role, is_active) are never included and are enforced by SQL RLS/grants.
 * @param {string} userId
 * @param {{
 *   full_name?: string,
 *   college_name?: string | null,
 *   graduation_year?: number | string | null,
 *   branch?: string | null,
 *   avatar_url?: string | null
 * }} updates
 * @returns {Promise<object>}
 */
export async function updateProfile(userId, updates = {}) {
  if (!userId) {
    throw new AppError("Authentication required to update profile.", {
      code: "UNAUTHENTICATED",
      status: 401,
    });
  }

  const payload = {};

  if (Object.prototype.hasOwnProperty.call(updates, "full_name")) {
    payload.full_name =
      typeof updates.full_name === "string" ? updates.full_name.trim() : "";
  }

  if (Object.prototype.hasOwnProperty.call(updates, "college_name")) {
    payload.college_name =
      typeof updates.college_name === "string" && updates.college_name.trim()
        ? updates.college_name.trim()
        : null;
  }

  if (Object.prototype.hasOwnProperty.call(updates, "graduation_year")) {
    const rawYear = updates.graduation_year;
    payload.graduation_year =
      rawYear === null || rawYear === undefined || String(rawYear).trim() === ""
        ? null
        : Number(rawYear);
  }

  if (Object.prototype.hasOwnProperty.call(updates, "branch")) {
    payload.branch =
      typeof updates.branch === "string" && updates.branch.trim()
        ? updates.branch.trim()
        : null;
  }

  if (Object.prototype.hasOwnProperty.call(updates, "avatar_url")) {
    payload.avatar_url =
      typeof updates.avatar_url === "string" && updates.avatar_url.trim()
        ? updates.avatar_url.trim()
        : null;
  }

  const supabase = getSupabase();
  const { data, error } = await supabase
    .from("profiles")
    .update(payload)
    .eq("id", userId)
    .select(PROFILE_COLUMNS)
    .single();

  if (error) {
    throw mapAuthError(error, "Unable to update your profile.");
  }

  return data;
}

/**
 * Subscribes to Supabase Auth state changes.
 * @param {(event: string, session: object | null) => void} callback
 * @returns {() => void}
 */
export function subscribeToAuthState(callback) {
  const supabase = getSupabase();
  const { data } = supabase.auth.onAuthStateChange(callback);
  return () => {
    data?.subscription?.unsubscribe?.();
  };
}
