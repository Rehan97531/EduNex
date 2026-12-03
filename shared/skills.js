export const skills = [
  { id:'javascript', title:'JavaScript', links:['react','node'], tracks:{react:[1,2,3,4,5],node:[2,4,5]} },
  { id:'react', title:'React', links:['apis'], tracks:{react:[0,1,2,3,4,5,6,7,9,10,12]} },
  { id:'node', title:'Node.js', links:['express','deployment'], tracks:{node:[0,1,2,3,5,6,9,10]} },
  { id:'express', title:'Express.js', links:['apis','security'], tracks:{express:[0,1,2,4,5,6,8,9,10]} },
  { id:'apis', title:'REST APIs', links:['mongo'], tracks:{react:[8],express:[1,3,10],node:[6,9]} },
  { id:'mongo', title:'MongoDB', links:['security'], tracks:{mongo:[0,1,2,3,4,5,6,7,8,9,11]} },
  { id:'security', title:'Authentication & security', links:['deployment'], tracks:{express:[7,8],mongo:[10]} },
  { id:'deployment', title:'Deployment', links:[], tracks:{react:[11],node:[7,8,10],mongo:[10]} },
];

export const skillIds = new Set(skills.map(skill => skill.id));
export function topicSkills(courseId, lesson) {
  if (Array.isArray(lesson.skillIds)) return lesson.skillIds.filter(id => skillIds.has(id));
  return skills.filter(skill => skill.tracks[courseId]?.some(index => lesson._id === courseId + '-lesson-' + index)).map(skill => skill.id);
}
