import { useEffect, useRef, useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import { ArrowRight, BookOpen, ShieldCheck, Target } from 'lucide-react';
import { date, Empty, Loading, PageTitle } from '../../common';
import { useLoad } from '../../hooks/useRequest';
import { useApp } from '../../context/AppContext';
import { skillEvidence } from '../../data/skillEvidence';

const positions={javascript:[1,1],react:[1,2],node:[2,1],express:[3,1],apis:[2,2],mongo:[1,3],security:[2,3],deployment:[3,3]};
const tones={'Not Started':'idle',Learning:'learning',Developing:'developing',Proficient:'proficient',Verified:'verified'};

export function SkillUniverse() {
  const insights=useLoad('/me/insights');
  const practice=useLoad('/me/practice');
  const [params,setParams]=useSearchParams();
  const [view,setView]=useState(()=>matchMedia('(max-width:600px)').matches?'list':'graph');
  if(!insights.data) return <><PageTitle title="Skill Universe"/><Loading error={insights.error}/></>;
  const skills=skillEvidence(insights.data.courses);
  const selected=skills.find(skill=>skill.id===params.get('skill')) || skills[0];
  const select=id=>setParams({skill:id});
  return <>
    <PageTitle label="SKILL DNA" title="Skill Universe" text="Explore how development skills connect and use your assessment evidence to pick a next step."/>
    <div className="ux-split">
      <section className="surface panel stack ux-panel">
        <div className="section-heading"><h2>Development skills</h2><div className="pills" aria-label="Skill view">
          {['graph','list'].map(mode=><button type="button" aria-pressed={view===mode} className={view===mode?'selected':''}
            key={mode} onClick={()=>setView(mode)}>{mode==='graph'?'Map':'List'}</button>)}
        </div></div>
        {view==='graph'?<SkillGraph skills={skills} selected={selected.id} onSelect={select}/>:<div className="stack" aria-label="Skills list">
          {skills.map(skill=><SkillButton key={skill.id} skill={skill} selected={selected.id===skill.id} onSelect={()=>select(skill.id)}/>)}
        </div>}
        <div className="skill-legend" aria-label="Skill status legend">{Object.keys(tones).map(state=><span key={state} data-tone={tones[state]}>{state}</span>)}</div>
      </section>
      <SkillDetails skill={selected} items={practice.data?.items || []}/>
    </div>
    <p className="muted">Skill states reflect recorded course work. Verified evidence links a completed, assessed topic to an active course certificate.</p>
  </>;
}

function SkillButton({ skill, selected, onSelect, position }) {
  return <button type="button" aria-pressed={selected} data-skill={skill.id} data-tone={tones[skill.state]} className="skill-node"
    style={position ? {gridColumn:position[0],gridRow:position[1]} : undefined} onClick={onSelect}>
    <Target size={16} aria-hidden="true"/><span><strong>{skill.title}</strong><small>{skill.state}</small></span>
  </button>;
}

function SkillGraph({ skills, selected, onSelect }) {
  const grid=useRef();
  const canvas=useRef();
  const { theme }=useApp();
  useEffect(()=>{
    const host=grid.current;
    const surface=canvas.current;
    const draw=()=>{
      const bounds=host.getBoundingClientRect();
      if(!bounds.width || !bounds.height) return;
      const scale=Math.min(window.devicePixelRatio || 1,2);
      surface.width=Math.ceil(bounds.width*scale);
      surface.height=Math.ceil(bounds.height*scale);
      const ctx=surface.getContext('2d');
      if(!ctx) return;
      ctx.scale(scale,scale);
      const nodes=new Map([...host.querySelectorAll('[data-skill]')].map(node=>{
        const rect=node.getBoundingClientRect();
        return [node.dataset.skill,[rect.x-bounds.x+rect.width/2,rect.y-bounds.y+rect.height/2]];
      }));
      const style=getComputedStyle(host);
      for(const skill of skills) for(const edge of skill.links){
        const from=nodes.get(skill.id), to=nodes.get(edge);
        if(!from || !to) continue;
        const highlighted=skill.id===selected || edge===selected;
        ctx.strokeStyle=style.getPropertyValue(highlighted?'--chart-purple':'--ux-map-line').trim();
        ctx.lineWidth=highlighted?2:1;
        ctx.beginPath();
        ctx.moveTo(...from);
        ctx.lineTo(...to);
        ctx.stroke();
      }
    };
    const observer=new ResizeObserver(draw);
    observer.observe(host);
    draw();
    return ()=>observer.disconnect();
  },[skills,selected,theme]);
  return <div className="skill-graph" ref={grid} aria-label="Interactive skill map">
    <canvas ref={canvas} aria-hidden="true"/>
    {skills.map(skill=><SkillButton key={skill.id} skill={skill} selected={selected===skill.id} position={positions[skill.id]} onSelect={()=>onSelect(skill.id)}/>)}
  </div>;
}

function SkillDetails({ skill, items }) {
  const related=skill.related;
  const weak=related.filter(topic=>topic.questions>topic.correct);
  const next=weak[0] || related.find(topic=>!topic.completed) || related[0];
  const quizzes=[...new Map(related.flatMap(topic=>topic.quizzes.map(quiz=>[topic.courseId+':'+quiz.id,{...quiz,courseId:topic.courseId}]))).values()];
  const exercises=items.filter(item=>related.some(topic=>topic.id===item.lessonId && topic.courseId===item.courseId));
  return <section className="surface panel stack ux-panel" aria-labelledby="skill-detail-heading">
    <div className="section-heading"><h2 id="skill-detail-heading">{skill.title}</h2><span className="tag">{skill.state}</span></div>
    <p role="status">{skill.questions?skill.correct+' of '+skill.questions+' mapped answers correct.':'No mapped assessment evidence yet.'}</p>
    {skill.verified && <Link className="text-link inline-icon" to={'/certificates/'+skill.verified.certificateCode}><ShieldCheck size={17}/> Verify course evidence</Link>}
    {weak.length>0 && <p><strong>Review:</strong> {weak.map(topic=>topic.title).join(', ')}</p>}
    {next ? <div className="notice stack"><strong>Next activity · {next.title}</strong><div className="row-actions">
      <Link className="button primary" to={'/learn/'+next.courseId+'/'+next.id}>Open lesson <ArrowRight size={16}/></Link>
      <Link className="button subtle" to={'/practice?'+new URLSearchParams({course:next.courseId,lesson:next.id,kind:'challenge'})}>Practice this skill</Link>
      <Link className="button subtle" to={'/videos?'+new URLSearchParams({course:next.courseId,topic:next.id})}>Find related videos</Link>
    </div></div> : <Empty icon={BookOpen}>Enroll in a related course to build evidence. <Link className="text-link" to="/explore">Explore courses</Link></Empty>}
    {related.length>0 && <details><summary>Related topics ({related.length})</summary><ul>{related.map(topic=><li key={topic.courseId+':'+topic.id}>
      <Link className="text-link" to={'/learn/'+topic.courseId+'/'+topic.id}>{topic.title}</Link>{topic.completed?' · Completed':''}</li>)}</ul></details>}
    {quizzes.length>0 && <details><summary>Completed assessments ({quizzes.length})</summary><ul>{quizzes.map(quiz=><li key={quiz.courseId+':'+quiz.id}>{quiz.title} · {quiz.score}% · {date(quiz.submittedAt)}</li>)}</ul></details>}
    {exercises.length>0 && <details><summary>Practice attempts ({exercises.length})</summary><ul>{exercises.map(item=><li key={item._id}>
      <Link className="text-link" to={'/practice?attempt='+item._id}>{item.title}</Link> · {item.result?.type==='scored'?item.result.score+'%':item.result?'Advisory feedback':'In progress'}</li>)}</ul></details>}
  </section>;
}
