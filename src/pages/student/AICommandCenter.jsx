import { useState } from 'react';
import { Link } from 'react-router-dom';
import { MessageSquare, Sparkles, Target } from 'lucide-react';
import { date, Empty, Loading, PageTitle } from '../../common';
import { useLoad } from '../../hooks/useRequest';
import { weakTopics } from '../../data/skillEvidence';

export function AICommandCenter() {
  const insights=useLoad('/me/insights');
  const history=useLoad('/me/ai-activity');
  const [query,setQuery]=useState('');
  const weak=weakTopics(insights.data?.courses);
  const recent=(history.data || []).filter(row=>(row.course+' '+row.title).toLowerCase().includes(query.trim().toLowerCase()));
  const next=weak[0] || insights.data?.courses.flatMap(course=>course.topics.filter(topic=>!topic.completed)
    .map(topic=>({...topic,courseId:course.id,courseTitle:course.title})))[0];
  return <>
    <PageTitle title="AI Learning Command Center" text="Find previous explanations and decide what to practice next.">
      <Link className="button primary" to="/tutor"><Sparkles size={17}/> Open AI Tutor</Link>
    </PageTitle>
    <div className="ux-split">
      <section className="surface panel stack ux-panel"><div className="section-heading"><h2>Conversations</h2><MessageSquare size={18}/></div>
        <label>Search conversations<input value={query} onChange={event=>setQuery(event.target.value)} maxLength={100} placeholder="Search by course or conversation title"/></label>
        {!history.data?<Loading error={history.error}/>:recent.length?recent.map(chat=><Link className="data-row" key={chat.courseId+chat.chat}
          to={'/tutor/'+chat.courseId+'?'+new URLSearchParams({chat:chat.chat})}>
          <span><strong>{chat.title}</strong><small>{chat.course} · {date(chat.at)}</small></span><span>Open</span></Link>):<Empty>{query?'No matching conversations.':'Your Tutor conversations will appear here.'}</Empty>}
      </section>
      <div className="stack">
        <section className="surface panel stack ux-panel ux-focus"><h2 className="inline-icon"><Target size={18}/> Recommended next step</h2>
          {!insights.data?<Loading error={insights.error}/>:next?<><strong>{next.title}</strong><p>{weak.length?'Review the topic identified in a graded assessment.':next.courseTitle}</p>
            <Link className="button primary fit" to={'/tutor/'+next.courseId+'?'+new URLSearchParams({lesson:next.id,plan:'1'})}>Ask for a study plan</Link>
            <Link className="text-link" to={'/practice?'+new URLSearchParams({course:next.courseId,lesson:next.id,kind:'challenge'})}>Generate a challenge</Link>
          </>:<p>Enroll in a course or continue to your learning analytics.</p>}
        </section>
        {insights.data && <section className="surface panel stack ux-panel"><h2>Weekly goals</h2><p>{insights.data.weekly.completedLessons} / {insights.data.weekly.goal.lessons} lessons</p>
          <p>{insights.data.weekly.completedPractice} / {insights.data.weekly.goal.practice} practice attempts</p><Link className="text-link" to="/roadmap">Open roadmap</Link></section>}
      </div>
    </div>
  </>;
}
