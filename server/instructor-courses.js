import {assert} from './db.js';
import {legacyDb as db} from './tenancy/legacy-boundary.js';

export const instructorCourses = instructorId => ({tenantId:{$exists:false},$or:[
  {instructorId}, {instructorId:{$exists:false},ownerId:instructorId},
]});

export const staffCourses = user => user.role==='instructor' ? instructorCourses(user._id) : {};

export async function instructorCourseIds(userId) {
  return db('courses').distinct('_id',instructorCourses(userId));
}

export async function findInstructorCourse(userId, courseId) {
  const course=await db('courses').findOne({_id:courseId,...instructorCourses(userId)});
  assert(course,404,'Course not found in your workspace.');
  return course;
}

export async function withPayingStudents(orders) {
  const ids=[...new Set(orders.map(order=>order.userId).filter(Boolean))];
  const users=await db('users').find({_id:{$in:ids},role:'student'},{projection:{name:1,email:1}}).toArray();
  const byId=new Map(users.map(user=>[user._id,user]));
  return orders.map(order=>{
    const student=byId.get(order.userId);
    return {...order,studentName:student?.name,studentEmail:student?.email};
  });
}

// Old transactions predate recorded instructor attribution and use the course association.
export const instructorPayments = instructorId => ({$or:[{instructorId},{instructorId:{$exists:false}}]});
