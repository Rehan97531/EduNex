import { Router } from 'express';
import { role } from './auth.js';
import { assert, audit, demo, id, now, optional, throttle } from './db.js';
import { canonicalId } from './authorization/identifiers.js';
import { instructorCourses } from './instructor-courses.js';
import { legacyDb as db } from './tenancy/legacy-boundary.js';
import { courseDetail, summary } from './courses.js';
import { subscriptionDates } from './demo-subscriptions.js';

export const instructorDirectory = Router();
const accountScope = () => ({
 role:'instructor',status:'active',
 ...(!demo() && {$and:[{$or:[{demoAccount:{$ne:true}}, {demoAccount:true,catalogProfile:true}]}]}),
});
const starterCards = new Map([
 ['demo-d29737f96e40294c706eeea9b5862ce3', { portrait: 'furqan', experience: '5 years teaching Python fundamentals' }],
 ['6516c993-fffb-4814-aa5b-f6e25800d98a', { portrait: 'hamza', experience: '4 years teaching PHP and web development' }],
 ['866a5067-bba4-4d20-ba3a-287401696c40', { portrait: 'saim', experience: '3 years teaching project-based programming' }],
]);
const catalogPortraits = new Map([
 ['catalog-edunex-faculty', 'faculty'],
 ['catalog-furqan', 'furqan'],
 ['catalog-hamza', 'hamza'],
 ['catalog-saim', 'saim'],
]);
const publicFields={_id:1,publicTeachingProfile:1,courseIds:1};
const photoPattern = /^data:image\/(png|jpeg|webp);base64,([A-Za-z0-9+/]+={0,2})$/;
const photoUrl = user => user.publicTeachingProfile?.hasPhoto ? '/api/instructors/'+encodeURIComponent(user._id)+'/photo' : '';
const publicCard = user => {
 const {displayName,headline,bio,experience,expertise,subjects}=user.publicTeachingProfile;
 const portrait = catalogPortraits.get(user._id);
 return {id:user._id,name:displayName,headline,bio,experience,expertise,subjects,photo:photoUrl(user),courseCount:user.courseIds.length,
  ...(portrait && {portrait})};
};

function pageNumber(value){
 const page=Number(value??1);
 assert(Number.isSafeInteger(page)&&page>0&&page<=10000,400,'Choose a valid page.');
 return page;
}

function marketplaceStages(filter={}){
 const at=now();
 const standalone={verified:true,demoSubscription:{$ne:true}};
 const subscribed={demoSubscription:true,'simulatedSubscription.createdAt':{$type:'date',$lte:at},
  'simulatedSubscription.months':{$in:[1,3,6,12]}};
 return [
  {$match:{...accountScope(),...filter,$or:[standalone,...(demo()?[subscribed]:[])],
   'publicTeachingProfile.visible':true,'publicTeachingProfile.status':{$in:['approved','published']}}},
  {$match:{$expr:{$cond:[{$eq:['$demoSubscription',true]},
   {$gt:[{$dateAdd:{startDate:'$simulatedSubscription.createdAt',unit:'month',amount:'$simulatedSubscription.months'}},at]},true]}}},
  {$set:{linkedLogin:{$ifNull:['$subscriptionLoginId',{$cond:[{$eq:['$simulatedSubscription.adminTest',true]},null,'$simulatedSubscription.sourceAccountId']}]}}},
  {$lookup:{from:'users',localField:'linkedLogin',foreignField:'_id',pipeline:[{$match:{status:'active',verified:true}},{$project:{_id:1}}],as:'linkedAccounts'}},
  {$match:{$or:[standalone,{'linkedAccounts.0':{$exists:true}}, {linkedLogin:null,verified:true,'simulatedSubscription.adminTest':{$ne:true}}]}},
  {$lookup:{from:'courses',localField:'_id',foreignField:'instructorId',pipeline:[
   {$match:{tenantId:{$exists:false},status:'published'}},{$project:{_id:1}},
  ],as:'assignedCourses'}},
  {$lookup:{from:'courses',localField:'_id',foreignField:'ownerId',pipeline:[
   {$match:{tenantId:{$exists:false},status:'published',instructorId:{$exists:false}}},{$project:{_id:1}},
  ],as:'legacyCourses'}},
  {$set:{courseIds:{$concatArrays:['$assignedCourses','$legacyCourses']}}},

  {$project:publicFields},
 ];
}

const searchText=value=>optional(value,80).replace(/[.*+?^${}()|[\]\\]/g,'\\$&');
const queryField=(field,value)=>value?{[field]:{$regex:value,$options:'i'}}:{};
const reviewScope=ids=>({courseId:{$in:ids},tenantId:{$exists:false},rating:{$gte:1,$lte:5}});
async function reviewStats(ids){
 const result=await db('reviews').aggregate([{$match:reviewScope(ids)},{$group:{_id:null,rating:{$avg:'$rating'},reviewCount:{$sum:1}}}]).next();
 return result?{rating:result.rating,reviewCount:result.reviewCount}:{rating:null,reviewCount:0};
}
async function publicInstructor(id){
 const user=await db('users').aggregate(marketplaceStages({_id:canonicalId(id)})).next();
 assert(user,404,'Instructor profile is unavailable.');
 return user;
}

instructorDirectory.get('/catalog/instructors', async (req, res) => {
 const page = pageNumber(req.query.page);
 const cards = req.query.view === 'cards';
 const size = cards && req.query.preview === '1' ? 4 : 12;
 const name = searchText(req.query.name);
 const subject = optional(req.query.subject, 80);
 const cardCopy = { $cond: [
  { $and: [
   { $eq: ['$publicTeachingProfile.visible', true] },
   { $eq: ['$publicTeachingProfile.publishCardCopy', true] },
   { $in: ['$publicTeachingProfile.status', ['pending', 'approved']] },
  ] },
  { bio: '$publicTeachingProfile.bio', experience: '$publicTeachingProfile.experience' },
  '$$REMOVE',
 ] };
 const [instructors, approved] = await Promise.all([
  db('users').find({ ...accountScope(), ...queryField('name', name) },
   { projection: { _id: 1, name: 1, ...(cards && { cardCopy }), ...(cards && demo() && { faculty: { $eq: ['$email', 'instructor@edunex.test'] } }) } }).toArray(),
  cards ? db('users').aggregate(marketplaceStages()).toArray() : [],
 ]);
 if (!instructors.length) return res.json({ items: [], page, pages: 1 });
 const ownedIds = instructors.map(instructor => instructor._id);
 const filters = subject.split(/\s+/).filter(word => word && !/^courses?$/i.test(word)).slice(0, 10).map(word => {
  const term = searchText(word);
  return { $or: ['title', 'subtitle', 'category', 'tags'].map(field => queryField(field, term)) };
 });
 const results = await db('courses').aggregate([
  { $match: { status: 'published', tenantId: { $exists: false },
   $or: [{ instructorId: { $in: ownedIds } }, { instructorId: { $exists: false }, ownerId: { $in: ownedIds } }],
   ...(filters.length && { $and: filters }) } },
  { $group: { _id: { $ifNull: ['$instructorId', '$ownerId'] }, courseCount: { $sum: 1 } } },
 ]).toArray();
 const counts = new Map(results.map(row => [row._id, row.courseCount]));
 const qualified = new Map(approved.map(instructor => [instructor._id, instructor]));
 const current = now();
 const featured = new Set();
 if (cards && demo()) {
  const records = await db('users').find({ ...accountScope(), _id: { $in: [...starterCards.keys()] }, demoSubscription: true },
   { projection: { simulatedSubscription: 1 } }).toArray();
  for (const record of records) {
   const dates = subscriptionDates(record.simulatedSubscription);
   if (dates && dates.startsAt <= current && dates.expiresAt > current) featured.add(record._id);
  }
 }
 const matches = instructors.filter(({ _id }) => counts.has(_id) || qualified.has(_id) || featured.has(_id))
  .sort((a, b) => Number(featured.has(b._id)) - Number(featured.has(a._id)) || a.name.localeCompare(b.name) || a._id.localeCompare(b._id));
 const items = matches.slice((page - 1) * size, page * size).map(instructor => {
  const id = instructor._id;
  const profile = qualified.get(id);
  const portrait = instructor.faculty ? 'faculty' : featured.has(id) ? starterCards.get(id).portrait : undefined;
  if (profile) return { ...publicCard(profile), publicProfile: true, ...(portrait && { portrait }) };
  return { id, name: instructor.name, courseCount: counts.get(id) || 0, portrait, ...instructor.cardCopy,
   ...(featured.has(id) && { sample: starterCards.get(id) }) };
 });
 res.json({ items, page, pages: Math.max(1, Math.ceil(matches.length / size)) });
});

instructorDirectory.get('/instructors',async(req,res)=>{
 const page=pageNumber(req.query.page),size=12;
 const filter={...queryField('publicTeachingProfile.displayName',searchText(req.query.name)),
  ...queryField('publicTeachingProfile.expertise',searchText(req.query.expertise)),
  ...queryField('publicTeachingProfile.subjects',searchText(req.query.subject))};
 const data=await db('users').aggregate([...marketplaceStages(filter),{$facet:{
  rows:[{$sort:{'publicTeachingProfile.displayName':1,_id:1}},{$skip:(page-1)*size},{$limit:size}],
  counts:[{$count:'total'}],
 }}]).next();
 const items=await Promise.all((data?.rows||[]).map(async user=>({...publicCard(user),...await reviewStats(user.courseIds.map(course=>course._id))})));
 res.json({items,page,pages:Math.max(1,Math.ceil((data?.counts[0]?.total||0)/size))});
});

instructorDirectory.get('/instructors/:id/photo',async(req,res)=>{
 const user=await publicInstructor(req.params.id);
 const current=await db('users').findOne({_id:user._id,'publicTeachingProfile.revision':user.publicTeachingProfile.revision},{projection:{publicTeachingPhoto:1}});
  return respondWithPhoto(res,current?.publicTeachingPhoto);
});

function respondWithPhoto(res, data){
 const photo=photoPattern.exec(data||'');
 assert(photo,404,'Instructor photo not found.');
 res.set('Cache-Control','private, no-store').type('image/'+photo[1]).send(Buffer.from(photo[2],'base64'));
}

instructorDirectory.get('/instructors/:id/courses/:courseId',async(req,res)=>{
 const user=await publicInstructor(req.params.id);
 const courseId=canonicalId(req.params.courseId);
 assert(user.courseIds.some(course=>course._id===courseId),404,'Course not found for this instructor.');
 return courseDetail(req,res,instructorCourses(user._id));
});

instructorDirectory.get('/instructors/:id',async(req,res)=>{
 const user=await publicInstructor(req.params.id),page=pageNumber(req.query.page),size=12;
 const ids=user.courseIds.map(course=>course._id);
 const filter={...instructorCourses(user._id),_id:{$in:ids},status:'published'};
 const [courses,stats,reviews]=await Promise.all([
  db('courses').find(filter).sort({createdAt:-1,_id:1}).skip((page-1)*size).limit(size).toArray(),
  reviewStats(ids),
  db('reviews').find({...reviewScope(ids),showcase:true,comment:{$type:'string',$ne:''}},{projection:{rating:1,comment:1,name:1,createdAt:1}})
    .sort({createdAt:-1,_id:-1}).limit(12).toArray(),
 ]);
 res.json({instructor:{...publicCard(user),...stats,services:user.publicTeachingProfile.services||[]},
  courses:courses.map(course=>summary(course,{name:user.publicTeachingProfile.displayName})),reviews,page,pages:Math.max(1,Math.ceil(ids.length/size))});
});

instructorDirectory.get('/me/teaching-profile',role('instructor'),async(req,res)=>{
 const user=await db('users').findOne({_id:req.user._id},{projection:{publicTeachingProfile:1,publicTeachingPhoto:1}});
 const {experience='',services=[],headline='',bio='',expertise='',subjects='',visible=false,status='draft'}=user?.publicTeachingProfile||{};
 res.json({experience,services,headline,bio,expertise,subjects,visible,status,
  displayName:user?.publicTeachingProfile?.displayName||req.user.name, photo:user?.publicTeachingPhoto||''});
});

instructorDirectory.put('/me/teaching-profile',role('instructor'),async(req,res)=>{
 await throttle('teaching-profile:'+req.user._id,12,60000);
 const experience=optional(req.body.experience,400);
 const input=req.body.services;
 assert(Array.isArray(input)&&input.length<=6,400,'Add up to six services.');
 const services=input.map(value=>optional(value,140)).filter(Boolean);
 const photo=optional(req.body.photo,300000);
 if(photo){
  const match=photoPattern.exec(photo);
  assert(match,400,'Choose a PNG, JPEG or WebP photo.');
  const bytes=Buffer.from(match[2],'base64');
  const mime=match[1];
  const valid=mime==='png' ? bytes.subarray(0,8).equals(Buffer.from([137,80,78,71,13,10,26,10])) :
    mime==='jpeg' ? bytes.subarray(0,3).equals(Buffer.from([255,216,255])) :
    bytes.toString('ascii',0,4)==='RIFF'&&bytes.toString('ascii',8,12)==='WEBP';
  assert(valid,400,'The photo does not match its image format.');
 }
 const fields={headline:optional(req.body.headline,100),bio:optional(req.body.bio,500),
  expertise:optional(req.body.expertise,180),subjects:optional(req.body.subjects,180),experience,services};
 const visible=req.body.visible===true;
 if(visible){
  assert(req.body.confirmPublish===true,400,'Confirm that you want to publish your profile.');
  assert(fields.headline&&fields.bio&&fields.expertise&&fields.subjects,400,'Add a headline, biography, expertise and subjects before publishing.');
 }
 const profile={...fields,visible,hasPhoto:Boolean(photo),displayName:optional(req.body.displayName,80)||req.user.name,
  status:visible?'published':'draft',revision:id(),updatedAt:now()};
 const write=await db('users').updateOne({_id:req.user._id,role:'instructor',status:'active'},{
  $set:{publicTeachingProfile:profile,...(photo&&{publicTeachingPhoto:photo})},...(!photo&&{$unset:{publicTeachingPhoto:''}}),
 });
 assert(write.matchedCount,403,'Instructor account is unavailable.');
 if(visible)await audit(req.user._id,'instructor_profile.published',req.user._id,{revision:profile.revision});
 res.json({status:profile.status});
});
