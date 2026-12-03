import assert from 'node:assert/strict';
import test from 'node:test';
import { addOutlineAnswers,courseOutline,outlineBatchSize,validateOutlineBatch } from './ai-course-outline.js';

test('a 412-line MySQL-style outline retains every original item over multiple model calls', async()=>{
 const labels=Array.from({length:412},(_,position)=>position===411?'COUNT':'Item '+(position+1)); labels[90]='COUNT';
 const details=labels.map((label,position)=>(position%2?'\\- ':String(position+1)+'. ')+label).join('\\\n')+'\nInclude small visual tables for joins.';
 const outline=courseOutline(details);
 assert.deepEqual(outline.items,labels);
 assert.match(outline.notes,/visual tables/);
 const course={title:'MySQL',language:'English',sections:[{title:'SQL',lessons:[
  {_id:'syntax',title:'Query syntax',type:'text',studyQuestions:[{question:'Item 1',answer:'Instructor-written explanation that must remain as written.'}]},
  {_id:'joins',title:'Joins',type:'text'},
  {_id:'quiz',title:'Final assessment',type:'quiz',quiz:{questions:['existing assessment']}},
 ]}]};
 const visits=[];
 const output=await addOutlineAnswers(course,outline,{requestBatch:async(input,complete,total)=>{
  visits.push(input.items.length);
  assert.equal(total,412);
  assert.ok(input.items.every(item=>item.number>1));
  assert.match(input.notes,/visual tables/);
  return {data:{answers:input.items.map(item=>({number:item.number,lesson:item.number%2?1:2,answer:'An explanation with specific guidance for outline item number '+item.number+'.'})).reverse()}};
 }});
 assert.equal(visits.length,Math.ceil(411/outlineBatchSize));
 assert.ok(visits.every(n=>n<=outlineBatchSize));
 assert.equal(output.count,412);
 const lessons=output.course.sections[0].lessons;
 assert.equal(lessons.flatMap(lesson=>lesson.studyQuestions||[]).length,412);
 assert.equal(lessons.flatMap(lesson=>lesson.studyQuestions||[]).filter(item=>item.question==='COUNT').length,2);
 assert.equal(lessons[0].studyQuestions[0].answer,course.sections[0].lessons[0].studyQuestions[0].answer);
 assert.deepEqual(lessons[2].quiz,course.sections[0].lessons[2].quiz);
});

test('missing, duplicate and unknown results cannot be saved as completed answers',()=>{
 const batch=[{number:11},{number:12}];
 const row={number:11,lesson:1,answer:'A sufficiently detailed answer for the outline topic.'};
 for(const answers of [[row],[row,row],[row,{...row,number:99}],[row,{...row,number:12,lesson:2}]]){
  assert.throws(()=>validateOutlineBatch({answers},batch,[{number:1}]),error=>error.code==='AI_OUTPUT_INVALID');
 }
});
