import { Settings } from "lucide-react";
import { Link } from "react-router-dom";
import { ROUTES } from "../../app/routes.js";
import AcademicProfileForm from "../../components/profile/AcademicProfileForm.jsx";
import ProfileSummaryCard from "../../components/profile/ProfileSummaryCard.jsx";
import StudentSkillsCard from "../../components/profile/StudentSkillsCard.jsx";
import StudyPreferencesForm from "../../components/profile/StudyPreferencesForm.jsx";
import Card from "../../components/ui/Card.jsx";
import ErrorState from "../../components/ui/ErrorState.jsx";
import PageHeader from "../../components/ui/PageHeader.jsx";
import Skeleton from "../../components/ui/Skeleton.jsx";
import { useAuth } from "../../hooks/useAuth.js";
import { usePageTitle } from "../../hooks/usePageTitle.js";
import {
  useStudentProfile,
  useStudentTechnicalSkills,
} from "../../hooks/useStudentProfile.js";
import "./StudentProfile.css";

function ProfileLoader() {
  return (
    <div
      className="pp-profile-page"
      role="status"
      aria-live="polite"
      aria-label="Loading student profile"
    >
      <Card>
        <div style={{ display: "flex", gap: "16px", alignItems: "center", flexWrap: "wrap" }}>
          <Skeleton width="64px" height="64px" circle />
          <div style={{ display: "grid", gap: "8px", flex: 1, minWidth: 0 }}>
            <Skeleton width="min(220px, 85%)" height="1.5rem" />
            <Skeleton width="min(180px, 75%)" height="0.95rem" />
          </div>
        </div>
      </Card>
      <div className="pp-profile-grid">
        {[1, 2].map((slot) => (
          <Card key={slot}>
            <div style={{ display: "grid", gap: "12px" }}>
              <Skeleton width="55%" height="1.2rem" />
              <Skeleton width="100%" height="2.4rem" />
              <Skeleton width="100%" height="2.4rem" />
              <Skeleton width="45%" height="2.4rem" />
            </div>
          </Card>
        ))}
      </div>
    </div>
  );
}

/**
 * Student Profile page managing personal/academic details, technical skills, and study preferences.
 */
function StudentProfile() {
  usePageTitle(
    "My Profile",
    "Manage your PlacementPilot student profile, technical skills, academic information, and study preferences."
  );

  const { isEmailVerified } = useAuth();
  const {
    user,
    profile,
    preferences,
    isLoading,
    error,
    refetch,
    saveProfile,
    isSavingProfile,
    savePreferences,
    isSavingPreferences,
  } = useStudentProfile();

  const {
    catalog: skillCatalog,
    skills: studentSkills,
    isLoading: skillsLoading,
    error: skillsError,
    saveSkill,
    isSavingSkill,
    removeSkill,
    isRemovingSkill,
  } = useStudentTechnicalSkills();

  if (isLoading) {
    return <ProfileLoader />;
  }

  if (error) {
    return (
      <div className="pp-profile-page">
        <Card>
          <ErrorState
            title="Unable to load your profile"
            message={error.message || "We could not fetch your profile records."}
            onRetry={() => refetch()}
            retryLabel="Retry Loading Profile"
          />
        </Card>
      </div>
    );
  }

  return (
    <div className="pp-profile-page">
      <PageHeader
        breadcrumbs={[
          { label: "Workspace", to: ROUTES.DASHBOARD },
          { label: "My Profile" },
        ]}
        title="My Profile"
        description="Manage your personal identity, academic background, technical skills, and placement study preferences."
        actions={
          <Link to={ROUTES.ACCOUNT_SETTINGS} className="pp-profile-header-action">
            <Settings size={15} aria-hidden="true" />
            <span>Account Settings</span>
          </Link>
        }
      />

      <ProfileSummaryCard
        user={user}
        profile={profile}
        preferences={preferences}
        studentSkills={studentSkills}
        isEmailVerified={isEmailVerified}
      />

      <StudentSkillsCard
        catalog={skillCatalog}
        skills={studentSkills}
        isLoading={skillsLoading}
        error={skillsError}
        onSaveSkill={saveSkill}
        onRemoveSkill={removeSkill}
        isSaving={isSavingSkill}
        isRemoving={isRemovingSkill}
      />

      <div className="pp-profile-grid">
        <AcademicProfileForm
          profile={profile}
          user={user}
          onSave={saveProfile}
          isSaving={isSavingProfile}
        />
        <StudyPreferencesForm
          preferences={preferences}
          onSave={savePreferences}
          isSaving={isSavingPreferences}
        />
      </div>
    </div>
  );
}

export default StudentProfile;
