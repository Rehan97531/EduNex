import mongoose from 'mongoose';
import {pathToFileURL} from 'node:url';
import {connect,db,audit} from './db.js';
import {Course,validateRecord} from './course-models.js';
import {foundationCourses} from './foundation-courses.js';
import {setCourseStatus} from './courses.js';
export async function addFoundationCourses({apply=false}={}) {
  const admin=await db('users').findOne({role:'admin',status:'active',verified:true});
  if(!admin) throw new Error('An active verified administrator is required.');
  const instructor=await db('users').findOne({role:'instructor',status:'active',verified:true});
  const results=[];
  for(const course of foundationCourses(admin._id)) {
    if(instructor) course.instructorId=instructor._id;
    const existing=await db('courses').findOne({$or:[{_id:course._id},{title:course.title},{theme:course.theme}]});
    if(existing) { results.push({course:course.title,status:'already exists',id:existing._id}); continue; }
    await validateRecord(Course,course);
    if(!apply) {results.push({course:course.title,status:'ready to add',lessons:course.sections.flatMap(s=>s.lessons).length});continue;}
    await db('courses').insertOne(course);
    await audit(admin._id,'course.created',course._id,{source:'foundation-course-import'});
    await setCourseStatus(course._id,'published',admin._id,'Original EduNex foundation curriculum.');
    results.push({course:course.title,status:'published',id:course._id});
  }
  return results;
}
if(process.argv[1] && import.meta.url===pathToFileURL(process.argv[1]).href) {
  try {await connect();console.table(await addFoundationCourses({apply:process.argv.includes('--apply')}));}
  finally {await mongoose.disconnect();}
}
