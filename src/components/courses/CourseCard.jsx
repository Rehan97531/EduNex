import { apiUrl } from '../../services/api';
import {useState} from 'react';
import { Link } from 'react-router-dom';
import { Bookmark, BookOpen, Clock3 } from 'lucide-react';
import { money, Tech, Loading } from '../../common';
import { courseLink } from '../../utils/routes';
import {useLoad} from '../../hooks/useRequest';
import {Dialog} from '../common/Dialog';
import {CourseRating,CourseReviewForm} from './CourseReviewForm';
const tracks = { react: 'React', node: 'Node.js', express: 'Express', mongo: 'MongoDB', html: 'HTML', css: 'CSS', javascript: 'JavaScript' };
export function CourseArt({ course }) {
  const [failedImage, setFailedImage] = useState(null);
  const imageSource = course.thumbnail ? apiUrl('/catalog/' + course._id + '/thumbnail') : null;
  if (imageSource && failedImage !== imageSource) return <div className={'course-art ' + (course.theme || 'course')}><img alt="" src={imageSource} loading="lazy" decoding="async" onError={() => setFailedImage(imageSource)}/></div>;
  return <div className={'course-art course-cover ' + (course.theme || 'course')} aria-hidden="true">
    <div className="cover-topline"><span>{course.category || 'Learning'}</span><span className="cover-dot"/></div>
    <div className="cover-composition"><div className="cover-window"><div className="cover-window-bar"><i/><i/><i/></div>
      <div className="cover-window-body"><Tech theme={course.theme} size={50}/><div className="cover-code-lines"><i/><i/><i/></div></div>
    </div><svg className="cover-path" viewBox="0 0 260 160" fill="none"><path d="M12 125H68V89H126V48H200V20H246" stroke="currentColor" strokeWidth="2"/><circle cx="68" cy="125" r="5" fill="currentColor"/><circle cx="126" cy="89" r="5" fill="currentColor"/><circle cx="200" cy="48" r="5" fill="currentColor"/></svg></div>
    <div className="cover-title"><strong>{tracks[course.theme] || course.category || 'EduNex'}</strong><span>Illustrated course cover</span></div>
  </div>;
}
export function CourseCard({ course, learning = false, showActions = false, onReviewSaved, bookmarked = false, onBookmark, to }) {
  const [reviewing,setReviewing]=useState(false);
  const url = learning ? courseLink(course) : (to || '/courses/' + course._id);
  const status = course.percent === 100 ? 'Completed' : course.completedCount || course.lastAt ? 'In progress' : 'Not started';
  const levels = course.levels?.length ? course.levels : [course.level];
  const withActions = showActions && !learning;
  const interactive=withActions||learning||!!onBookmark;
  const Card = interactive ? 'article' : Link;
  return <><Card className="course-card visual-course-card" {...(!interactive && { to: url })}>
    {onBookmark && <button className="edunex-course-bookmark" type="button" aria-label={'Bookmark ' + course.title}
      aria-pressed={bookmarked} onClick={() => onBookmark(course._id)}><Bookmark size={19} aria-hidden="true"/></button>}
    {interactive?<Link className="course-art-link" to={url} aria-label={'Open '+course.title}><CourseArt course={course}/></Link>:<CourseArt course={course}/>}<div className="card-body">
      <div className="card-category"><div className="course-levels">{(learning ? [status] : levels).map(level => <span key={level}>{level}</span>)}</div></div>
      <h3>{interactive ? <Link to={url}>{course.title}</Link> : course.title}</h3><div className="course-author">{course.instructor}</div>
      <CourseRating rating={course.rating} count={course.reviewCount}/>
      <p>{learning ? (course.lastLesson ? 'Last viewed · ' + course.lastLesson : course.subtitle) : course.subtitle}</p>
      {!learning && <small className="muted">{course.category}{course.previewLessonId ? ' · Preview available' : ''}</small>}
      <div className="card-meta"><span><BookOpen size={15}/>{learning ? (course.completedCount || 0) + ' / ' + course.lessons : course.lessons} lessons</span><span><Clock3 size={15}/>{course.minutes} min</span></div>
      {learning ? <><div className="progress-line"><progress aria-label="Course completion" max="100" value={course.percent}/><span>{course.percent}%</span></div><div className="card-foot"><Link className="text-link" to={url}>{status === 'Completed' ? 'Revisit lessons' : status === 'Not started' ? 'Start learning' : 'Continue learning'}</Link></div>
        {course.canReview&&<button className="button subtle fit" type="button" onClick={()=>setReviewing(true)}>{course.ownRating?'Edit rating':'Rate course'}</button>}</> :
        <div className="card-foot"><strong>{money(course.price, course.currency)}</strong>{course.enrolledCount > 0 ? <span>{course.enrolledCount} enrolled</span> : !withActions && <span>View course</span>}</div>}
      {withActions && <div className="row-actions">
        {course.previewLessonId && <Link className="button subtle" to={'/preview/' + course._id + '/' + course.previewLessonId}>Preview lesson</Link>}
        <Link className="button primary" to={url + '#enrollment'}>Enroll</Link>
      </div>}
    </div>
  </Card>
    {reviewing&&<Dialog title={'Rate '+course.title} onClose={()=>setReviewing(false)}><CardReview courseId={course._id} onSaved={()=>{onReviewSaved?.();setReviewing(false);}}/></Dialog>}
  </>;
}
function CardReview({courseId,onSaved}) {
  const result=useLoad('/catalog/'+courseId);
  return result.data?<CourseReviewForm course={result.data} onSaved={onSaved}/>:<Loading error={result.error}/>;
}
