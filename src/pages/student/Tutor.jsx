import { Link, useParams, useSearchParams } from 'react-router-dom';
import { BookOpen, Sparkles } from 'lucide-react';
import { Empty, Loading, PageTitle } from '../../common';
import { useLoad } from '../../hooks/useRequest';
import { TutorPanel } from '../../components/learning/TutorPanel';
export function Tutor() {
  const { courseId } = useParams();
  const [params] = useSearchParams();
  const enrolled = useLoad('/me/learning');
  const lessonId = params.get('lesson');
  const activeCourse = enrolled.data?.items.find(item => item._id === courseId);
  const currentLesson = useLoad(activeCourse && lessonId ? '/courses/' + courseId + '/lessons/' + encodeURIComponent(lessonId) : null);
  if (!enrolled.data) return <Loading error={enrolled.error}/>;
  const course = activeCourse;
  return <><PageTitle title="AI Tutor" text="Get help with your coursework, programming questions, and other study topics."/><div className="player-layout">
    <aside className="surface panel syllabus"><h2>Your courses</h2>{enrolled.data.items.length ? enrolled.data.items.map(item => <Link key={item._id} to={'/tutor/' + item._id} aria-current={item._id === courseId ? 'page' : undefined}><BookOpen size={17}/> {item.title}</Link>) : <Link className="text-link" to="/explore">Explore courses</Link>}</aside>
    {course ? <TutorPanel key={course._id + ':' + (params.get('chat') || 'default')} initialChat={params.get('chat') || 'default'} initialQuestion={(params.get('ask') || '').slice(0,1600)} courseId={course._id} title={course.title} lessonId={lessonId} topic={currentLesson.data?.title} practiceRequested={params.get('practice') === '1'} planRequested={params.get('plan') === '1'}/> : <Empty icon={Sparkles}>Choose an enrolled course to ask the Tutor.</Empty>}
  </div></>;
}
