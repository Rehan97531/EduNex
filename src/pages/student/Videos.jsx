import { useEffect, useState } from 'react';
import { Empty, Loading, PageTitle } from '../../common';
import { Link, useNavigate, useSearchParams } from 'react-router-dom';
import { RecommendedVideos } from '../../components/learning/RecommendedVideos';
import { LessonVideoSearch, VideoOptions } from '../../components/learning/LessonVideoSearch';
import { useLoad } from '../../hooks/useRequest';
import {AdditionalTopicSuggestions} from './AdditionalLearning';

export function StudentVideos() {
  const library = useLoad('/videos/library');
  const courses = useLoad('/videos/course-options');
  const [params, setParams] = useSearchParams();
  const navigate=useNavigate();
  const [activity,setActivity]=useState(null);
  const open=(video,related=[],topicName='',search={})=>{
    const custom=search.custom || (topicName&&topicName.trim().toLowerCase()!==topic?.title.trim().toLowerCase());
    const watchParams=new URLSearchParams({...(course?.enrolled&&{course:course._id,...(topic&&!custom&&{lesson:topic._id})}),...(search.learningId&&{learning:search.learningId})});
    const backParams=new URLSearchParams(params);
    if(topicName)backParams.set('q',topicName);
    navigate('/videos/watch/'+video.id+(watchParams.size?'?'+watchParams:''),{state:{video,related,topic:topicName||topic?.title,learningId:search.learningId,back:'/videos'+(backParams.size?'?'+backParams:'')}});
  };
  const course = courses.data?.find(item => item._id === params.get('course'));
  const courseData = useLoad(course && (course.enrolled ? '/courses/' + course._id + '/player' : '/catalog/' + course._id));
  const topics = courseData.data?.sections.flatMap(section => section.lessons.filter(item => item.type !== 'quiz')) || [];
  const topic = params.get('topic')==='custom'?undefined:topics.find(item => item._id === params.get('topic')) || topics[0];
  const recommendations = topic && (course.enrolled || topic.preview) && '/courses/' + course._id + '/lessons/' + topic._id + '/recommendations';
  const { reload } = library;
  useEffect(() => {
    window.addEventListener('edunex:video-library', reload);
    return () => window.removeEventListener('edunex:video-library', reload);
  }, [reload]);
  const saved = library.data?.saved.map(item => item.video) || [];
  const recent = library.data?.recent.map(item => item.video) || [];
  return <>
    <PageTitle title="Video Learning" text="Search YouTube by topic or channel, and watch public videos in EduNex."><Link className="button subtle" to="/additional-learning">My Additional Learning</Link><Link className="button subtle" to="/videos/saved">Saved Videos</Link></PageTitle>
    <section className="surface panel stack">
      <h2>Discover YouTube videos</h2>
      {!courses.data ? <Loading error={courses.error}/> : <div className="field-grid">
        <label>Course<select aria-label="Filter videos by course" value={course?._id || ''} onChange={event => {setActivity(null);setParams(event.target.value ? { course: event.target.value } : {});}}>
          <option value="">All courses</option>{courses.data.map(item => <option key={item._id} value={item._id}>{item.title}</option>)}
        </select></label>
        {topics.length > 0 && <label>Course topic<select aria-label="Choose a course topic" value={topic?._id || 'custom'} onChange={event => {setActivity(null);setParams({ course: course._id, topic: event.target.value });}}>
          <option value="custom">Enter a custom topic</option>{topics.map(item => <option key={item._id} value={item._id}>{item.title}</option>)}
        </select></label>}
      </div>}
      {course && !courseData.data && <Loading error={courseData.error}/>}
      {topic && !recommendations && <p className="muted">Public video search is available. <Link className="text-link" to={'/courses/' + course._id}>View course</Link> for lesson access.</p>}
      {(!course||courseData.data)&&<LessonVideoSearch live independent inline onSearch={setActivity} initialChannel={params.get('channel')||''} initialTopic={params.get('q')||undefined} courseId={course?._id} selectedLessonId={topic?._id} onWatch={open} key={course?._id + ':' + topic?._id + ':' + params.get('q') + ':' + params.get('channel')} courseTitle={course?.title} lessonTitle={topic?.title || ''}/>}
    </section>
    {activity&&<AdditionalTopicSuggestions key={activity._id} record={activity}/>}
    {recommendations && <RecommendedVideos key={recommendations} path={recommendations}/>}
    {!library.data ? <Loading error={library.error}/> : <>
      <section className="surface panel stack"><h2>Continue watching</h2>{recent.length
        ? <VideoOptions items={recent} onSelect={item=>open(item,recent)} cards title="Recently watched"/>
        : <Empty>Videos you watch appear here.</Empty>}</section>
      <section className="surface panel stack"><h2>Saved videos</h2>{saved.length
        ? <VideoOptions items={saved} onSelect={item=>open(item,saved)} cards title="Saved videos"/>
        : <Empty>Save a video to find it here later.</Empty>}</section>
    </>}
  </>;
}
