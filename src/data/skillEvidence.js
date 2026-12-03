import { skills } from '../../shared/skills';

export function weakTopics(courses) {
  return (courses || []).flatMap(course => course.topics.filter(topic=>topic.questions>topic.correct)
    .map(topic=>({...topic,courseId:course.id,courseTitle:course.title}))).sort((a,b)=>b.historicalMisses-a.historicalMisses);
}

export function skillEvidence(courses) {
  const topics=(courses || []).flatMap(course=>course.topics.map(topic=>({...topic,courseId:course.id,courseTitle:course.title,
    certificateCode:course.certificateCode,quizzes:course.quizzes.filter(quiz=>topic.assessments?.includes(quiz.id))})));
  return skills.map(skill=>{
    const related=topics.filter(topic=>topic.skills?.includes(skill.id));
    const questions=related.reduce((sum,topic)=>sum+topic.questions,0);
    const correct=related.reduce((sum,topic)=>sum+topic.correct,0);
    const verified=related.find(topic=>topic.completed && topic.questions>0 && topic.correct===topic.questions
      && topic.certificateCode && topic.quizzes.some(quiz=>quiz.passed));
    const state=verified?'Verified':questions>0?(correct===questions?'Proficient':'Developing')
      :related.some(topic=>topic.completed || topic.visited)?'Learning':'Not Started';
    return {...skill,related,questions,correct,verified,state};
  });
}
