import { createHash } from 'node:crypto';
import {discoveryAI} from './ai-providers.js';
const templates={
  html:[
    ['Introduction to HTML','HTML Document Structure','HTML Elements','HTML Attributes','Headings and Paragraphs','Links and Images','Lists','Tables','Forms','Input Types'],
    ['Semantic HTML','HTML5 Elements','Audio and Video','Iframes','Form Validation','Meta Tags','Accessibility','SEO Fundamentals'],
    ['Advanced HTML Forms','Web Accessibility','ARIA Attributes','Structured Data','HTML Best Practices','Performance Optimization']
  ],
  css:[
    ['Introduction to CSS','CSS Syntax','CSS Selectors','Colors','Backgrounds','Typography','Fonts','Box Model','Margin and Padding'],
    ['Display Properties','Positioning','Flexbox','CSS Grid','Pseudo Classes','Pseudo Elements','Borders and Shadows','Responsive Design','Media Queries'],
    ['CSS Variables','CSS Functions','Advanced Selectors','Transitions','Animations','Transformations','CSS Architecture','Modern Layout Techniques','Accessibility','Performance Optimization']
  ],
  javascript:[
    ['Introduction to JavaScript','Variables: let, const, var','Data Types','Operators','Conditions','Loops','Functions','Arrays','Objects'],
    ['Array Methods','String Methods','DOM Manipulation','Events','Event Listeners','Scope','Hoisting','Closures','ES6+ Features','Destructuring','Spread Operator','Modules'],
    ['Promises','Async/Await','Fetch API','Error Handling','Event Loop','Local Storage','Session Storage','Advanced Functions','Performance Optimization','JavaScript Projects']
  ]
};
const levels=['Beginner','Intermediate','Advanced'];
const cache=new Map();
export async function curriculumTemplate(title,description='') {
  const normalizedTitle=title.normalize('NFKC').toLowerCase().trim();
  const key=createHash('sha256').update(JSON.stringify([normalizedTitle,description])).digest('hex');
  const kind=/\bjavascript\b|\bjs\b/.test(normalizedTitle)?'javascript':/\bhtml\b/.test(normalizedTitle)?'html':/\bcss\b/.test(normalizedTitle)?'css':null;
  let groups=templates[kind],source='template';
  if(!groups){
    const cached=cache.get(key);
    if(cached&&cached.expiresAt>Date.now())return cached.value;
    const response=await discoveryAI('Create an editable curriculum outline for the following course. Return only JSON in this shape: {"sections":[{"level":"Beginner","topics":["topic title"]},{"level":"Intermediate","topics":["topic title"]},{"level":"Advanced","topics":["topic title"]}]}. Each level needs 5 to 12 specific educational topics, with no duplicates. Do not provide lesson bodies or claim learning achievements. Course: '+title+'. Description: '+description.slice(0,1500));
    try{
      const parsed=JSON.parse(response?.replace(/^\s*\x60\x60\x60(?:json)?\s*/,'').replace(/\s*\x60\x60\x60\s*$/,''));
      if(parsed.sections?.length===3&&parsed.sections.every((section,index)=>section.level===levels[index]&&Array.isArray(section.topics)&&section.topics.length>=3&&section.topics.length<=15&&section.topics.every(topic=>typeof topic==='string'&&topic.trim().length>2&&topic.length<=120))){
        groups=parsed.sections.map(section=>section.topics.map(topic=>topic.trim()));source='ai';
      }
    }catch{/* Invalid or unavailable provider output cannot become a course automatically. */}
    if(!groups){source='starter';groups=[
      [title+' fundamentals','Core terminology','Tools and setup','First practical example','Foundations review'],
      ['Applying core concepts','Working with real examples','Common errors and troubleshooting','Guided practice','Intermediate project'],
      ['Advanced techniques','Performance and reliability','Security and responsible use','Independent project','Review and next steps']
    ];}
  }
  const seen=new Set();
  const value={source,requiresContent:true,sections:groups.map((topics,index)=>({title:levels[index]+' topics',level:levels[index],lessons:topics.filter(topic=>{const k=topic.toLowerCase();if(seen.has(k))return false;seen.add(k);return true;}).map((topic,n)=>({
    title:topic.slice(0,120),type:'text',minutes:10,preview:index===0&&n===0,required:true,content:'',contentFormat:'markdown',fileId:''
  }))}))};
  if(cache.size>=30)cache.delete(cache.keys().next().value);
  cache.set(key,{value,expiresAt:Date.now()+3600000});
  return value;
}
