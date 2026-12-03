import {assert} from '../db.js';
import {LEGACY_BUNDLES,PERMISSIONS,legacyRoleAllowed} from './registry.js';
const issued=new WeakSet(),requests=new WeakMap();
export function legacyContext(user){
 assert(user,401,'Sign in to continue.');
 assert(legacyRoleAllowed(user),403,'Unsupported LMS authority.');
 const context=Object.freeze({userId:user._id,role:user.role,permissions:LEGACY_BUNDLES[user.role]});issued.add(context);return context;
}
export function restrictContext(context,permissions){
 assert(issued.has(context),403,'Server authorization context required.');
 assert(Array.isArray(permissions)&&permissions.every(p=>Object.hasOwn(PERMISSIONS,p)),400,'Unknown permission.');
 // Restrictions can only remove existing rights. No union, new role or caller grant.
 const next=Object.freeze({...context,permissions:Object.freeze(context.permissions.filter(p=>permissions.includes(p)))});issued.add(next);return next;
}
export function legacyAuthorization({restrict=()=>undefined}={}){
 return (req,res,next)=>{if(legacyRoleAllowed(req.user)){let context=legacyContext(req.user);const limit=restrict(req.user);if(limit!==undefined)context=restrictContext(context,limit);requests.set(req,context);}next();};
}
export function authorizationFor(req){
 if(requests.has(req))return requests.get(req);
 const context=legacyContext(req.user);requests.set(req,context);return context;
}
export function hasPermission(context,permission){return Boolean(issued.has(context)&&Object.hasOwn(PERMISSIONS,permission)&&context.permissions.includes(permission));}
export function requirePermission(context,permission){assert(hasPermission(context,permission),403,'LMS permission denied.');}
export function requireCourseRead(context,course){
 requirePermission(context,'courses.read');
 assert(course&&(context.role==='admin'||(course.instructorId??course.ownerId)===context.userId),404,'Course not found.');
}
export function studentView(context,record,name,lessons){
 requirePermission(context,'students.read');
 const view={_id:record._id,name};
 if(hasPermission(context,'progress.read')){const required=lessons.filter(l=>l.required);view.lastAt=record.lastAt;view.percent=required.length?Math.floor(100*required.filter(l=>(record.completed||[]).includes(l._id)).length/required.length):0;}
 if(hasPermission(context,'assessments.read'))view.quizzes=(record.attempts||[]).filter(a=>a.submittedAt).map(a=>({score:a.score,passed:a.passed,name:lessons.find(l=>l._id===a.lessonId)?.title||'Quiz'}));
 return view;
}
export function enrollmentProjection(context){
 requirePermission(context,'students.read');
 return {userId:1,...(hasPermission(context,'progress.read')&&{completed:1,lastAt:1}),...(hasPermission(context,'assessments.read')&&{attempts:1})};
}
export function metricView(context,counts={}){
 const result={};if(hasPermission(context,'students.read'))result.enrolled=counts.enrolled??0;
 if(hasPermission(context,'progress.read')){result.engaged=counts.engaged??0;result.finished=counts.finished??0;}
 return result;
}
