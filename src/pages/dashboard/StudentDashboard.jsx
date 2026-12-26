import ActivityOverview from "../../components/dashboard/ActivityOverview.jsx";
import AptitudeStatistics from "../../components/dashboard/AptitudeStatistics.jsx";
import CodingStatistics from "../../components/dashboard/CodingStatistics.jsx";
import CompanyReadinessOverview from "../../components/dashboard/CompanyReadinessOverview.jsx";
import DashboardEmptyState from "../../components/dashboard/DashboardEmptyState.jsx";
import DashboardError from "../../components/dashboard/DashboardError.jsx";
import DashboardLoader from "../../components/dashboard/DashboardLoader.jsx";
import InterviewProgress from "../../components/dashboard/InterviewProgress.jsx";
import ProgressOverview from "../../components/dashboard/ProgressOverview.jsx";
import RecentActivity from "../../components/dashboard/RecentActivity.jsx";
import RecentPreparationTopics from "../../components/dashboard/RecentPreparationTopics.jsx";
import RecommendedActivities from "../../components/dashboard/RecommendedActivities.jsx";
import WelcomeSection from "../../components/dashboard/WelcomeSection.jsx";
import { useDashboard } from "../../hooks/useDashboard.js";
import { usePageTitle } from "../../hooks/usePageTitle.js";
import "./StudentDashboard.css";

/**
 * Personalized Student Dashboard integrated with Company Applications,
 * Aptitude Practice, Technical Preparation, and Coding Practice.
 */
function StudentDashboard() {
  usePageTitle(
    "Student Dashboard",
    "Track your company applications, aptitude and technical roadmaps, and coding practice readiness."
  );

  const { data, isLoading, error, refetch } = useDashboard();

  if (isLoading) {
    return <DashboardLoader />;
  }

  if (error) {
    return (
      <div className="pp-dash-page">
        <DashboardError message={error.message} onRetry={() => refetch()} />
      </div>
    );
  }

  if (!data) {
    return (
      <div className="pp-dash-page">
        <DashboardError
          message="Your dashboard session is unavailable. Please try again."
          onRetry={() => refetch()}
        />
      </div>
    );
  }

  return (
    <div className="pp-dash-page">
      <WelcomeSection
        student={data.student}
        learningProgress={data.learningProgress}
        companyOverview={data.companyOverview}
        hasAnyLearningActivity={data.hasAnyLearningActivity}
      />

      {!data.hasAnyLearningActivity &&
      (data.companyOverview?.totalApplications ?? 0) === 0 ? (
        <DashboardEmptyState studentName={data.student.fullName} />
      ) : null}

      <CompanyReadinessOverview
        companyOverview={data.companyOverview}
        learningProgress={data.learningProgress}
        codingStats={data.codingStats}
        aptitudeStats={data.aptitudeStats}
        technicalRoadmapProgress={data.technicalRoadmapProgress}
      />

      <div className="pp-dash-grid">
        <AptitudeStatistics
          aptitudeStats={data.aptitudeStats}
          aptitudeRoadmapProgress={data.aptitudeRoadmapProgress}
        />
        <InterviewProgress
          interviewProgress={data.interviewProgress}
          technicalRoadmapProgress={data.technicalRoadmapProgress}
        />
        <CodingStatistics codingStats={data.codingStats} />
        <ProgressOverview learningProgress={data.learningProgress} />
      </div>

      <RecentPreparationTopics
        recentTopics={data.recentTopics}
        aptitudeRoadmapProgress={data.aptitudeRoadmapProgress}
        technicalRoadmapProgress={data.technicalRoadmapProgress}
      />

      <ActivityOverview activities={data.activities} />

      <div className="pp-dash-grid">
        <RecommendedActivities recommendations={data.recommendations} />
        <RecentActivity recentActivity={data.recentActivity} />
      </div>
    </div>
  );
}

export default StudentDashboard;
