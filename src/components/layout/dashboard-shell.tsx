import { useEffect, useRef, useState } from 'react';
import { Link, Navigate, Route, Routes, useLocation, useParams } from 'react-router-dom';
import { ArrowLeft, ArrowUpRight, Construction, FlaskConical, Heart, Orbit } from 'lucide-react';
import { courses, navigation } from '../../data/dashboard';
import { FeatureDialog, type FeatureNotice } from '../ui/primitives';
import { Sidebar } from './sidebar';
import { Header } from './header';
import { WelcomeSection } from '../dashboard/welcome-section';
import { OverviewStats } from '../dashboard/overview-stats';
import { CourseOverview } from '../dashboard/course-overview';
import { UpcomingActivities } from '../dashboard/upcoming-activities';
import { WeeklyStudyChart } from '../dashboard/weekly-study-chart';
import { RecentActivity } from '../dashboard/recent-activity';
import { AcademicProgress } from '../dashboard/academic-progress';

function readTheme(): 'light' | 'dark' {
  try {
    const stored = localStorage.getItem('orb-theme');
    if (stored === 'dark' || stored === 'light') return stored;
  } catch {
    /* Storage is optional for the preview. */
  }
  return window.matchMedia('(prefers-color-scheme: dark)').matches ? 'dark' : 'light';
}
export function DashboardShell() {
  const [collapsed, setCollapsed] = useState(false);
  const [mobileOpen, setMobileOpen] = useState(false);
  const [theme, setTheme] = useState(readTheme);
  const returnFocus = useRef<HTMLElement | null>(null);
  const openNotice = (next: FeatureNotice) => {
    returnFocus.current =
      document.activeElement instanceof HTMLElement ? document.activeElement : null;
    setNotice(next);
  };
  const [notice, setNotice] = useState<FeatureNotice | null>(null);
  const location = useLocation();
  const title =
    navigation.find((item) => item.path === location.pathname)?.label ??
    (location.pathname.startsWith('/courses/') ? 'My Courses' : 'Page not found');
  useEffect(() => {
    document.documentElement.dataset.theme = theme;
    try {
      localStorage.setItem('orb-theme', theme);
    } catch {
      /* Continue without persistence. */
    }
  }, [theme]);
  useEffect(() => {
    document.title = `${title} · Orb Education`;
  }, [title]);
  return (
    <div className={`app-shell ${collapsed ? 'is-collapsed' : ''}`}>
      <a className="skip-link" href="#main-content">
        Skip to main content
      </a>
      <Sidebar
        collapsed={collapsed}
        onCollapse={() => setCollapsed(!collapsed)}
        mobileOpen={mobileOpen}
        onMobileChange={setMobileOpen}
        onNotice={openNotice}
      />
      <div className="app-main">
        <Header
          title={title}
          onMenu={() => setMobileOpen(true)}
          theme={theme}
          onTheme={() => setTheme(theme === 'light' ? 'dark' : 'light')}
          onNotice={openNotice}
        />
        <main id="main-content" tabIndex={-1}>
          <div className="demo-banner">
            <span>
              <FlaskConical size={13} />
              <strong>A glimpse of what’s possible.</strong>
              <span> You’re exploring an illustrative student workspace.</span>
            </span>
            <span className="demo-tag">DEMO DATA</span>
          </div>
          <Routes>
            <Route path="/" element={<Navigate to="/dashboard" replace />} />
            <Route
              path="/dashboard"
              element={
                <>
                  <WelcomeSection onNotice={openNotice} />
                  <OverviewStats />
                  <CourseOverview onNotice={openNotice} />
                  <div className="dashboard-two-column">
                    <UpcomingActivities />
                    <WeeklyStudyChart onNotice={openNotice} />
                    <RecentActivity onNotice={openNotice} />
                    <AcademicProgress />
                  </div>
                </>
              }
            />
            {navigation
              .filter((item) => item.path !== '/dashboard')
              .map((item) => (
                <Route
                  key={item.path}
                  path={item.path}
                  element={<UpcomingModule title={item.label} />}
                />
              ))}
            <Route path="/courses/:courseId" element={<CoursePlaceholder />} />
            <Route path="*" element={<NotFound />} />
          </Routes>
          <footer className="footer">
            <span>
              <Orbit size={14} /> A little more clarity. A lot more possibility.
            </span>
            <span>
              Made for your next chapter <Heart size={12} />
            </span>
          </footer>
        </main>
      </div>
      <FeatureDialog
        notice={notice}
        onClose={() => setNotice(null)}
        onAfterClose={() => {
          if (returnFocus.current?.isConnected) returnFocus.current.focus();
          else document.getElementById('main-content')?.focus();
        }}
      />
    </div>
  );
}
function UpcomingModule({ title }: { title: string }) {
  return (
    <section className="module-page">
      <span className="eyebrow">YOUR WORKSPACE / {title.toUpperCase()}</span>
      <h1>{title}</h1>
      <div className="module-empty">
        <div className="empty-icon">
          <Construction size={28} />
        </div>
        <span className="badge green">COMING IN A FUTURE PHASE</span>
        <h2>A little more possibility, on the way.</h2>
        <p>
          {title === 'AI Study Assistant'
            ? 'This is a navigation preview only. No AI service is connected and no prompts or data are sent to an AI provider.'
            : `${title} has a home in your workspace. Its tools and workflows will be introduced in a future phase; no records can be created or changed here yet.`}
        </p>
        <Link className="button primary" to="/dashboard">
          <ArrowLeft size={16} />
          Back to overview
        </Link>
      </div>
    </section>
  );
}
function CoursePlaceholder() {
  const { courseId } = useParams();
  const course = courses.find((item) => item.id === courseId);
  if (!course) return <NotFound />;
  return (
    <section className="module-page">
      <Link className="text-action" to="/dashboard">
        <ArrowLeft size={14} />
        Back to overview
      </Link>
      <h1>{course.name}</h1>
      <div className="module-empty">
        <div className={`course-icon ${course.tone}`}>{course.initials}</div>
        <span className="badge neutral">ILLUSTRATIVE COURSE</span>
        <h2>Your next lesson belongs here.</h2>
        <p>
          Course content and topic tracking are planned for a future phase. The dashboard shows{' '}
          {course.completed} of {course.total} topics completed as sample data only. No learning
          progress is saved.
        </p>
        <Link className="button primary" to="/courses">
          Explore course workspace
          <ArrowUpRight size={16} />
        </Link>
      </div>
    </section>
  );
}
function NotFound() {
  return (
    <section className="module-page">
      <h1>Let’s get you back on track.</h1>
      <p>This page doesn’t exist in this preview.</p>
      <Link className="button primary" to="/dashboard">
        <ArrowLeft size={16} />
        Back to overview
      </Link>
    </section>
  );
}
