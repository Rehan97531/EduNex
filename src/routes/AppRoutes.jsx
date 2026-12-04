import { lazy, Suspense, useEffect } from 'react';
import { Link, Navigate, Outlet, Route, Routes, useLocation } from 'react-router-dom';
import { Empty, ErrorLine, Loading, PageTitle } from '../common';
import { useApp } from '../context/AppContext';
import { PublicLayout } from '../layouts/PublicLayout';
import { SaasMarketingLayout } from '../layouts/SaasMarketingLayout';
import { Account } from '../pages/auth/Account';
import { dashboardFor, demoPasswordResetPath, inDemoWorkspace } from '../utils/routes';

const lazyPage = (load, name) => lazy(async () => ({ default: (await load())[name] }));
const WorkspaceLayout = lazyPage(() => import('../layouts/WorkspaceLayout'), 'WorkspaceLayout');
const DemoAccount = lazyPage(() => import('../pages/demo/Demo'), 'DemoAccount');
const DemoPasswordReset = lazyPage(() => import('../pages/demo/Demo'), 'DemoPasswordReset');
const DemoWorkspace = lazyPage(() => import('../pages/demo/Demo'), 'DemoWorkspace');
const DemoCheckout = lazyPage(() => import('../pages/demo/Demo'), 'DemoCheckout');
const Landing = lazyPage(() => import('../pages/public/Landing'), 'Landing');
const InstructorMarketplace = lazyPage(() => import('../pages/public/InstructorProfile'), 'InstructorMarketplace');

const TeachingProfilePage = lazyPage(() => import('../pages/instructor/TeachingProfileEditor'), 'TeachingProfilePage');
const InstructorProfile = lazyPage(() => import('../pages/public/InstructorProfile'), 'InstructorProfile');
const Explore = lazyPage(() => import('../pages/public/Explore'), 'Explore');
const CourseDetails = lazyPage(() => import('../pages/public/CourseDetails'), 'CourseDetails');
const Certificate = lazyPage(() => import('../pages/public/VerifyCertificate'), 'Certificate');
const SaasLanding = lazyPage(() => import('../pages/public/saas/SaasLanding'), 'SaasLanding');
const Features = lazyPage(() => import('../pages/public/saas/Features'), 'Features');
const Solutions = lazyPage(() => import('../pages/public/saas/Solutions'), 'Solutions');
const Pricing = lazyPage(() => import('../pages/public/saas/Pricing'), 'Pricing');
const About = lazyPage(() => import('../pages/public/saas/About'), 'About');
const Contact = lazyPage(() => import('../pages/public/saas/Contact'), 'Contact');
const AICourseCreator = lazyPage(() => import('../pages/instructor/AICourseCreator'), 'AICourseCreator');
const Teach = lazyPage(() => import('../pages/public/Teach'), 'Teach');
const StudentOverview = lazyPage(() => import('../pages/student/Overview'), 'StudentOverview');
const Roadmap = lazyPage(() => import('../pages/student/Roadmap'), 'Roadmap');
const PracticeCenter = lazyPage(() => import('../pages/student/Practice'), 'PracticeCenter');
const SkillUniverse = lazyPage(() => import('../pages/student/SkillUniverse'), 'SkillUniverse');
const AICommandCenter = lazyPage(() => import('../pages/student/AICommandCenter'), 'AICommandCenter');
const StudentInsights = lazyPage(() => import('../pages/student/Insights'), 'StudentInsights');
const VideoWatchPage=lazyPage(()=>import('../pages/student/VideoLearning'),'VideoWatchPage');
const SavedVideos=lazyPage(()=>import('../pages/student/VideoLearning'),'SavedVideos');
const OfflineLearning=lazyPage(()=>import('../pages/student/OfflineLearning'),'OfflineLearning');
const YouTubeSettings=lazyPage(()=>import('../pages/admin/YouTubeSettings'),'YouTubeSettings');
const AdditionalLearning=lazyPage(()=>import('../pages/student/AdditionalLearning'),'AdditionalLearning');
const StudentVideos = lazyPage(() => import('../pages/student/Videos'), 'StudentVideos');
const MyLearning = lazyPage(() => import('../pages/student/Overview'), 'MyLearning');
const LearningPlayer = lazyPage(() => import('../pages/student/Player'), 'LearningPlayer');
const PublicPreview = lazyPage(() => import('../pages/student/Player'), 'PublicPreview');
const Tutor = lazyPage(() => import('../pages/student/Tutor'), 'Tutor');
const Assessments = lazyPage(() => import('../pages/student/Assessments'), 'Assessments');
const Certificates = lazyPage(() => import('../pages/student/Certificates'), 'Certificates');
const LiveClasses = lazyPage(() => import('../pages/classroom/LiveClasses'), 'LiveClasses');
const LiveClassroom = lazyPage(() => import('../pages/classroom/LiveClassroom'), 'LiveClassroom');
const Schedule = lazyPage(() => import('../pages/student/Schedule'), 'Schedule');
const Messages = lazyPage(() => import('../pages/student/CourseMessages'), 'CourseMessages');
const Notifications = lazyPage(() => import('../pages/student/Profile'), 'Notifications');
const Profile = lazyPage(() => import('../pages/student/Profile'), 'Profile');
const Orders = lazyPage(() => import('../pages/student/Orders'), 'Orders');
const CourseCheckout = lazyPage(() => import('../pages/payments/CourseCheckout'), 'CourseCheckout');
const DemoPayments = lazyPage(() => import('../pages/payments/DemoPayments'), 'DemoPayments');
const InstructorOverview = lazyPage(() => import('../pages/instructor/InstructorOverview'), 'InstructorOverview');
const InstructorStudents = lazyPage(() => import('../pages/instructor/InstructorOverview'), 'InstructorStudents');
const InstructorAssignments = lazyPage(() => import('../pages/instructor/Assignments'), 'InstructorAssignments');
const InstructorSubscription = lazyPage(() => import('../pages/instructor/Subscription'), 'InstructorSubscription');
const DemoCourse = lazyPage(() => import('../pages/instructor/DemoCourse'), 'DemoCourse');
const Editor = lazyPage(() => import('../pages/instructor/Studio'), 'Editor');
const CurriculumDirectory = lazyPage(() => import('../pages/admin/Admin'), 'CurriculumDirectory');
const YouTubeDiscovery = lazyPage(() => import('../pages/admin/CourseVideos'), 'YouTubeDiscovery');
const AdminCourseVideos = lazyPage(() => import('../pages/admin/CourseVideos'), 'AdminCourseVideos');
const AdminOverview = lazyPage(() => import('../pages/admin/Reports'), 'AdminOverview');
const AdminLearningProgress = lazyPage(() => import('../pages/admin/LearningProgress'), 'AdminLearningProgress');
const AdminReports = lazyPage(() => import('../pages/admin/Reports'), 'AdminReports');
const Moderation = lazyPage(() => import('../pages/admin/Admin'), 'Moderation');
const Audit = lazyPage(() => import('../pages/admin/Admin'), 'Audit');
const UsersAdmin = lazyPage(() => import('../pages/admin/UsersAdmin'), 'UsersAdmin');
const DemoSubscriptions = lazyPage(() => import('../pages/admin/DemoSubscriptions'), 'DemoSubscriptions');
const Payments = lazyPage(() => import('../pages/admin/Payments'), 'Payments');
const CertificatesAdmin = lazyPage(() => import('../pages/admin/CertificatesAdmin'), 'CertificatesAdmin');
const PlatformSettings = lazyPage(() => import('../pages/admin/PlatformSettings'), 'PlatformSettings');

function StudentDemoPayments() {
  const { demo } = useApp();
  return demo ? <DemoPayments/> : <DemoWorkspace payments/>;
}

function DemoSignInRedirect() {
  const { pathname, search } = useLocation();
  const requested = new URLSearchParams(search).get('next') || pathname;
  const course = /^\/checkout\/([A-Za-z0-9_-]{1,60})$/.exec(requested)?.[1];
  const destination = '/demo/login' + (course ? '/' + course : requested === '/demo-payments' ? '?next=payments' : '');
  useEffect(() => { window.location.replace(destination); }, [destination]);
  return <Loading/>;
}

function Require({ roles }) {
  const { user, loaded, error } = useApp();
  const location = useLocation();
  if (!loaded) return <div className="shell main"><Loading/></div>;
  if (error && !user) return <div className="shell main"><ErrorLine>{error}</ErrorLine><Link to="/" className="text-link">Back to EduNex</Link></div>;
  if (!user && inDemoWorkspace()) return <DemoSignInRedirect/>;
  if (!user) return <Navigate to={'/login?next=' + encodeURIComponent(location.pathname + location.search)} replace/>;
  if (roles && !roles.includes(user.role)) return <Empty>This page is available to another role. <Link className="text-link" to={dashboardFor(user.role)}>Go to your workspace</Link></Empty>;
  return <Outlet/>;
}
function DemoResetRedirect({ role }) {
  const destination = demoPasswordResetPath + (role ? '?workspace=' + role : '');
  useEffect(() => { window.location.replace(destination); }, [destination]);
  return <Loading/>;
}

function AuthRoute({ mode }) {
  const { user, setUser, demo, loaded } = useApp();
  const location = useLocation();
  if (inDemoWorkspace() && mode === 'reset') return loaded ? <DemoResetRedirect role={user?.role}/> : <Loading/>;
  if (inDemoWorkspace()) return user ? <Navigate to={dashboardFor(user.role)} replace/> : <DemoSignInRedirect/>;
  if (user && ['login', 'register'].includes(mode)) {
    const next = new URLSearchParams(location.search).get('next');
    const safe = next && /^\/(?![\/\\\s])[^\\\r\n]*$/.test(next) && !/^\/(login|register)\/?([?#]|$)/i.test(next);
    return <Navigate to={safe ? next : dashboardFor(user.role)} replace/>;
  }
  return <Account key={mode + (['login','verify','reset'].includes(mode) ? location.search : '')} mode={mode} onUser={setUser} demo={demo}/>;
}
function LegacyWorkspaceRedirect(){const {user}=useApp();return <Navigate to={dashboardFor(user.role)} replace/>;}
function AdminIndex() {
  const location = useLocation();
  const legacy = new URLSearchParams(location.search).get('tab');
  return ['users', 'audit', 'settings'].includes(legacy) ? <Navigate to={'/admin/' + legacy} replace/> : <AdminOverview/>;
}
export function AppRoutes() {
  const location = useLocation();
  const { storageError } = useApp();
  useEffect(() => { window.scrollTo(0, 0); }, [location.pathname]);
  return <>
    <a href="#main-content" className="skip-link">Skip to content</a>
    {storageError && <div className="global-alert"><ErrorLine>{storageError}</ErrorLine></div>}
    <Suspense fallback={<div className="shell main"><Loading/></div>}><Routes>
      <Route element={<SaasMarketingLayout/>}>
        <Route index element={inDemoWorkspace() ? <AuthRoute mode="login"/> : <SaasLanding/>}/>
        <Route path="features" element={<Features/>}/>
        <Route path="solutions" element={<Solutions/>}/>
        <Route path="pricing" element={<Pricing/>}/>
        <Route path="about" element={<About/>}/>
        <Route path="contact" element={<Contact/>}/>
        <Route path="login" element={<AuthRoute mode="login"/>}/>
        <Route path="demo/register/:courseId?" element={<DemoAccount key="register"/>}/>
        <Route path="demo/login/:courseId?" element={<DemoAccount key="login" login/>}/>
        <Route path="demo/reset/:courseId?" element={<DemoPasswordReset key="demo-reset"/>}/>
        <Route path="demo/activate/:courseId?" element={<DemoPasswordReset key="demo-activate" activate/>}/>
        <Route path="register" element={<AuthRoute mode="register"/>}/>
        <Route path="account/verify" element={<AuthRoute mode="verify"/>}/>
        <Route path="account/reset" element={<AuthRoute mode="reset"/>}/>
      </Route>
      <Route element={<PublicLayout/>}>
        <Route path="learning-hub" element={<Landing/>}/>
        <Route path="demo" element={<DemoWorkspace/>}/>
        <Route path="demo/checkout/:courseId" element={<DemoCheckout/>}/>
        <Route path="instructors" element={<InstructorMarketplace/>}/>
        <Route path="instructors/:instructorId/courses/:courseId" element={<CourseDetails/>}/>
        <Route path="courses" element={<Explore/>}/>
        <Route path="instructors/:instructorId" element={<InstructorProfile/>}/>
        <Route path="explore" element={<Explore/>}/>
        <Route path="courses/:courseId" element={<CourseDetails/>}/>
        <Route path="preview/:courseId/:lessonId" element={<PublicPreview/>}/>
        <Route path="instructor-plans" element={<Navigate to="/teach" replace/>}/>
        <Route path="teach" element={<Teach/>}/>
        <Route path="certificates/:code?" element={<Certificate/>}/>
        <Route path="*" element={<Empty>This page could not be found. <Link className="text-link" to="/explore">Explore courses</Link></Empty>}/>
      </Route>
      <Route element={<Require/>}>
        <Route element={<WorkspaceLayout/>}>
          <Route path="saas-admin" element={<LegacyWorkspaceRedirect/>}/>
          <Route path="academies/*" element={<LegacyWorkspaceRedirect/>}/>
          <Route path="playlists/:playlistId" element={<Navigate to="/videos/saved" replace/>}/>
          <Route path="profile" element={<Profile/>}/><Route path="notifications" element={<Notifications/>}/>
          <Route element={<Require roles={['student', 'instructor']}/>}>
            <Route path="schedule" element={<Schedule/>}/><Route path="live-classes" element={<LiveClasses/>}/><Route path="live-classes/:id" element={<LiveClassroom/>}/><Route path="messages" element={<Messages/>}/>
          </Route>
          <Route element={<Require roles={['student']}/>}>
            <Route path="dashboard" element={<StudentOverview/>}/>
            <Route path="student/dashboard" element={<Navigate to="/dashboard" replace/>}/>
            <Route path="student/my-courses" element={<Navigate to="/learning" replace/>}/>
            <Route path="student/progress" element={<Navigate to="/insights" replace/>}/>
            <Route path="learning" element={<MyLearning/>}/>
            <Route path="videos" element={<StudentVideos/>}/>
            <Route path="playlists" element={<Navigate to="/videos/saved" replace/>}/>
            <Route path="additional-learning" element={<AdditionalLearning/>}/>
            <Route path="videos/watch/:videoId" element={<VideoWatchPage/>}/>
            <Route path="videos/saved" element={<SavedVideos key="saved"/>}/>
            <Route path="videos/recent" element={<SavedVideos key="recent" recent/>}/>
            <Route path="offline-learning" element={<OfflineLearning/>}/>
            <Route path="insights" element={<StudentInsights/>}/>
            <Route path="skills" element={<SkillUniverse/>}/>
            <Route path="ai-center" element={<AICommandCenter/>}/>
            <Route path="practice" element={<PracticeCenter/>}/>
            <Route path="roadmap" element={<Roadmap/>}/>
            <Route path="learn/:courseId/:lessonId?" element={<LearningPlayer/>}/>
            <Route path="assessments" element={<Assessments/>}/>
            <Route path="student/certificates" element={<Certificates/>}/>
            <Route path="tutor/:courseId?" element={<Tutor/>}/>
            <Route path="orders" element={<Orders/>}/>
            <Route path="checkout/:courseId" element={<CourseCheckout/>}/>
            <Route path="demo-payments" element={<StudentDemoPayments/>}/>
            {!inDemoWorkspace() && <Route path="demo-payments/history" element={<DemoPayments previous/>}/>}
          </Route>
          <Route element={<Require roles={['instructor']}/>}>
            <Route path="studio" element={<InstructorOverview/>}/>
            <Route path="studio/courses" element={<AdminPage title="Course management" text="Build and manage your courses."><Moderation/></AdminPage>}/>
            <Route path="studio/new" element={<Editor/>}/>
            <Route path="studio/curriculum" element={<CurriculumDirectory/>}/>
            <Route path="studio/course-videos" element={<AdminCourseVideos/>}/>
            <Route path="studio/orders" element={<Payments/>}/>
            <Route path="studio/demo-payments" element={<DemoPayments instructor/>}/>
            <Route path="studio/certificates" element={<CertificatesAdmin/>}/>
            <Route path="studio/reports" element={<AdminReports/>}/>
            <Route path="studio/learning-progress" element={<AdminLearningProgress/>}/>
            <Route path="studio/demo-course/new" element={<DemoCourse/>}/>
            <Route path="studio/public-profile" element={<TeachingProfilePage/>}/>
            <Route path="instructor/services" element={<Navigate to="/studio/public-profile#teaching-services" replace/>}/>
            <Route path="instructor/settings" element={<Navigate to="/profile" replace/>}/>
            <Route path="instructor/dashboard" element={<Navigate to="/studio" replace/>}/>
            <Route path="instructor/courses" element={<Navigate to="/studio/courses" replace/>}/>
            <Route path="instructor/students" element={<Navigate to="/studio/students" replace/>}/>
            <Route path="instructor/earnings" element={<Navigate to="/studio/orders" replace/>}/>
            <Route path="studio/subscription" element={<InstructorSubscription/>}/>
            <Route path="studio/students" element={<InstructorStudents/>}/>
            <Route path="studio/assignments" element={<InstructorAssignments/>}/>
            <Route path="studio/ai-course" element={<AICourseCreator/>}/>
            <Route path="studio/ai-course/:courseId" element={<AICourseCreator/>}/>
          </Route>
          <Route element={<Require roles={['instructor', 'admin']}/>}>

            <Route path="studio/:courseId" element={<Editor/>}/>
          </Route>
          <Route element={<Require roles={['admin']}/>}>
            <Route path="admin" element={<AdminIndex/>}/>
            <Route path="admin/dashboard" element={<Navigate to="/admin" replace/>}/>
            <Route path="admin/subscriptions" element={<Navigate to="/admin/demo-subscriptions" replace/>}/>
            <Route path="admin/payments" element={<Navigate to="/admin/demo-subscriptions" replace/>}/>
            <Route path="admin/instructor-profiles" element={<Navigate to="/admin" replace/>}/>
            <Route path="admin/users" element={<UsersAdmin/>}/>
            <Route path="admin/students" element={<Navigate to="/admin" replace/>}/>
            <Route path="admin/instructors" element={<UsersAdmin key="instructors" initialRole="instructor"/>}/>
            <Route path="admin/youtube" element={<YouTubeDiscovery/>}/>
            <Route path="admin/youtube-api" element={<YouTubeSettings/>}/>
            <Route path="admin/ai" element={<PlatformSettings aiOnly/>}/>
            <Route path="admin/demo-subscriptions" element={<DemoSubscriptions/>}/>
            <Route path="admin/audit" element={<AdminPage title="Audit log" text="Inspect recent actions taken by privileged accounts."><Audit/></AdminPage>}/>
            <Route path="admin/settings" element={<PlatformSettings/>}/>
            <Route path="admin/courses" element={<Navigate to="/admin" replace/>}/>
            <Route path="admin/courses/new" element={<Navigate to="/admin" replace/>}/>
            <Route path="admin/courses/:courseId" element={<Navigate to="/admin" replace/>}/>
            <Route path="admin/curriculum" element={<Navigate to="/admin" replace/>}/>
            <Route path="admin/course-videos" element={<Navigate to="/admin" replace/>}/>
            <Route path="admin/orders" element={<Navigate to="/admin" replace/>}/>
            <Route path="admin/demo-payments" element={<Navigate to="/admin" replace/>}/>
            <Route path="admin/certificates" element={<Navigate to="/admin" replace/>}/>
            <Route path="admin/reports" element={<Navigate to="/admin" replace/>}/>
            <Route path="admin/learning-progress" element={<Navigate to="/admin" replace/>}/>
          </Route>
        </Route>
      </Route>
    </Routes></Suspense>
  </>;
}
function AdminPage({ title, text, children }) {
  return <><PageTitle title={title} text={text}/>{children}</>;
}
