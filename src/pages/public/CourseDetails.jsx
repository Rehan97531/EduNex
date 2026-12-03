import { useEffect, useState } from 'react';
import { Link, useLocation, useNavigate, useParams } from 'react-router-dom';
import { BadgeCheck, BookOpen, ChevronDown, ClipboardCheck, Clock3, CreditCard, Layers3, LockKeyhole, PlayCircle, Star, UsersRound } from 'lucide-react';
import { date, Empty, ErrorLine, Loading, money } from '../../common';
import { useApp } from '../../context/AppContext';
import { api } from '../../services/api';
import { demoCheckoutPath } from '../../utils/routes';
import { useLoad, useAction } from '../../hooks/useRequest';
import { CourseArt, CourseCard } from '../../components/courses/CourseCard';
import { Avatar } from '../../components/common/Avatar';
import {CourseDownloads} from '../../components/courses/CourseDownloads';
import {CourseReviewForm} from '../../components/courses/CourseReviewForm';

export function CourseDetails() {
  const { courseId, instructorId } = useParams();
  const instructorPath = instructorId ? '/instructors/' + encodeURIComponent(instructorId) : '';
  const detailPath = instructorPath + '/courses/' + encodeURIComponent(courseId);
  const { user, signOut } = useApp();
  const { data: course, error, reload } = useLoad(instructorPath ? detailPath : '/catalog/' + encodeURIComponent(courseId));
  const navigate = useNavigate();
  const { hash } = useLocation();
  const action = useAction();
  const all = useLoad('/catalog');
  useEffect(() => {
    if (!course || hash !== '#enrollment') return;
    const frame = requestAnimationFrame(() => document.getElementById('enrollment')?.scrollIntoView({ block: 'start' }));
    return () => cancelAnimationFrame(frame);
  }, [course, hash]);
  if (!course) return <Loading error={error}/>;
  const levels = course.levels?.length ? course.levels.join(' · ') : course.level;
  const enrolled = user?.role === 'student' && course.enrolled;
  const related = (all.data?.items || []).filter(c => c._id !== courseId).sort((a, b) => Number(b.category === course.category) - Number(a.category === course.category)).slice(0, 3);
  const paid = course.price > 0;
  const checkoutPath = '/checkout/' + encodeURIComponent(courseId);
  const signInPath = '/login?next=' + encodeURIComponent(paid ? checkoutPath : detailPath);
  const start = () => action.run(async () => {
    await api('/courses/' + courseId + '/enroll', 'POST');
    navigate('/learn/' + courseId);
  });
  return <>
    <Link className="text-link breadcrumb" to={instructorPath || "/explore"}>{instructorPath ? "Back to instructor profile" : "All courses"}</Link>
    <header className="course-intro"><div className="eyebrow">{course.category} · {levels}</div><h1>{course.title}</h1><p>{course.subtitle}</p><div className="intro-meta"><span><Avatar name={course.instructor}/>{course.instructor}</span><span><UsersRound size={17}/>{course.enrolledCount} enrolled</span><span><Star size={17}/>{course.reviewCount ? course.rating.toFixed(1) + ' (' + course.reviewCount + ' reviews)' : 'No ratings yet'}</span></div></header>
    <div className="detail-layout">
      <div className="stack">
        <section className="surface panel"><h2>About this course</h2><p>{course.description}</p><h3>What you’ll learn</h3><ul className="checked-list">{course.outcomes.map(outcome => <li key={outcome}><BadgeCheck size={18}/>{outcome}</li>)}</ul>{course.prerequisites && <><h3>Requirements</h3><p>{course.prerequisites}</p></>}</section>
        <section className="surface panel"><h2>Course curriculum</h2><p>{course.sections.length} sections · {course.lessons} lessons · {course.minutes} minutes</p>{course.sections.map((section, index) => <details key={section._id} open={index === 0 ? true : undefined}><summary><span>{section.title}{section.level && <small className="curriculum-level">{section.level}</small>}</span><ChevronDown size={17}/></summary>{section.lessons.map(lesson => <div className="lesson-preview" key={lesson._id}><span>{enrolled || lesson.preview ? <PlayCircle size={17}/> : <LockKeyhole size={15}/>} {lesson.title}</span><span>{lesson.minutes} min {lesson.hasVideo && <span className="muted">· Video</span>} {enrolled ? <Link className="text-link" to={'/learn/' + courseId + '/' + lesson._id} aria-label={'Open lesson: ' + lesson.title}>Open lesson</Link> : lesson.preview && <Link className="text-link" to={'/preview/' + courseId + '/' + lesson._id}>Preview</Link>}</span></div>)}</details>)}</section>
        <section className="surface panel"><h2>Instructor</h2><div className="instructor-card"><Avatar name={course.instructor} size="large"/><div><strong>{course.instructor}</strong><p>{course.category} · {course.language}</p></div></div></section>
        <section className="surface panel"><h2>Student reviews</h2>{course.reviews?.length ? course.reviews.map(review => <article key={review._id} className="review"><div className="section-heading"><strong>{review.name}</strong><span className="rating-inline"><Star size={15}/> {review.rating}/5</span></div><p className="preserve">{review.comment}</p><small>{date(review.createdAt)}</small></article>) : <p>No reviews yet.</p>}
          {course.enrolled && user?.role === 'student' && <><h3>{course.ownReview?'Edit your rating':'Rate this course'}</h3><CourseReviewForm key={courseId} course={course} onSaved={reload}/></>}
        </section>
      </div>
      <aside className="surface purchase" id="enrollment"><CourseArt course={course}/><div className="panel">
        <span className="price">{money(course.price, course.currency)}</span>
        {paid && !enrolled && <ul className="facts" aria-label="Payment methods">
          {course.checkout?.demoAvailable && <li><ClipboardCheck size={18}/> Demo Payment · No charge</li>}
          {course.checkout?.available && <li><CreditCard size={18}/> Live card payment</li>}
          {!course.checkout?.demoAvailable && !course.checkout?.available && <li>Live checkout is currently unavailable.</li>}
        </ul>}
        {enrolled ? <Link className="button primary full" to={'/learn/' + courseId}>Continue learning</Link>
          : !user ? <Link className="button primary full" to={signInPath}>Sign in to {paid ? 'buy' : 'enroll'}</Link>
          : user.role !== 'student' ? <button className="button subtle full" disabled={action.pending} onClick={() => action.run(async () => {
            await signOut(signInPath);
          })}>Switch to a student account</button>
          : paid ? (course.checkout?.available || course.checkout?.demoAvailable) && <Link className="button primary full" to={checkoutPath}>Go to checkout</Link>
          : <button disabled={action.pending} className="button primary full" onClick={start}>Enroll for free</button>}
        {paid && !enrolled && !course.checkout?.demoAvailable && <Link className="button subtle full" to={demoCheckoutPath(courseId)}>Try demo payment</Link>}
        {enrolled&&<CourseDownloads courseId={courseId}/>}
        <ErrorLine>{action.error}</ErrorLine><ul className="facts"><li><Layers3 size={18}/>{levels} · {course.language}</li><li><BookOpen size={18}/>{course.lessons} lessons</li><li><Clock3 size={18}/>{course.minutes} minutes</li></ul>
      </div></aside>
    </div>
    {related.length > 0 && <section className="landing-section"><h2>Related courses</h2><div className="course-grid related-grid">{related.map(c => <CourseCard key={c._id} course={c}/>)}</div></section>}
  </>;
}

