import { TutorMarkdown } from './TutorMarkdown';
import '../../styles/tutor.css';

export function LessonReading({ lesson }) {
  if (!lesson.content) return null;
  return lesson.contentFormat === 'markdown'
    ? <article className="lesson-reading"><TutorMarkdown value={lesson.content}/></article>
    : <p className="preserve">{lesson.content}</p>;
}
