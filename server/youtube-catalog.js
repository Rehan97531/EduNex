const mosh = 'Programming with Mosh';
const apna = 'Apna College';
const runtime = { TlB_eWDSMt4: 4695 };
const releaseDates = { y0aTs56DJWk: '2023-01-09', 'c2M-rlkkT5o': '2023-04-14', '-bt_y4Loofg': '2021-07-14', VlPiVmYuoqw: '2023-12-21', exmSJpJvIPs: '2025-02-17' };
const spokenLanguage = channel => [apna, 'CodeWithHarry'].includes(channel) ? 'hi' : 'en';
const durationBand = seconds => seconds < 240 ? 'short' : seconds <= 1200 ? 'medium' : 'long';
const videos = [
  ['M1dKYQ7GsTg', 'MongoDB Crash Course 2026 (with Handbook)', 'CodeWithHarry', 'mongo mongodb crud operations create read update delete database collections documents', 'Includes MongoDB CRUD examples for creating, reading, updating, and deleting documents.'],
  ['zHoWgJD0jw4', 'Hooks & State in React | Sigma Web Development Course - Tutorial #107', 'CodeWithHarry', 'react hooks state events usestate core', 'Introduces React hooks and demonstrates managing component state.'],
  ['jIbXtgL0qrg', 'The useContext hook in React | Sigma Web Development Course - Tutorial #116', 'CodeWithHarry', 'react hooks composition context usecontext state core', 'Demonstrates React Context and the useContext hook.'],
  ['fUWkVxCv4IQ', 'How to Authorize User Roles and Permissions | Node.js & Express Authorization Tutorial', 'Dave Gray', 'node express authentication authorization roles permissions jwt middleware', 'Adds role checks and permission enforcement to an Express authentication flow.'],
  ['mbsmsi7l3r4', 'JWT Authentication Tutorial - Node.js', 'Web Dev Simplified', 'node express authentication authorization middleware jwt access token', 'Walks through JWT authentication middleware for a Node.js and Express application.'],
  ["5LrDIWkK_Bc","Learn useContext In 13 Minutes","Web Dev Simplified","react composition context providers usecontext","Demonstrates sharing values between components with React Context."],
  ["Ul3y1LXxzdU","Learn React Router v6 In 45 Minutes","Web Dev Simplified","react routing navigation react router nested links parameters","Covers links, nested routes, and route parameters in React Router."],
  ["bYFYF2GnMy8","React Hooks Tutorial - 12 - Fetching data with useEffect Part 1","Codevolution","react api integration fetch data useeffect hooks","Shows how to request data and display the result in a React component."],
  ["uimJYtZ2iqQ","How to DEPLOY a Vite React App on Vercel (Step by Step)","Side Quest","react production build deployment vite vercel","Walks through deploying a React and Vite application to Vercel."],
  ["eiSem0cqaN0","Automatic Swagger Documentation with Node & Express","Kris Foster","express testing documentation swagger rest api openapi","Demonstrates documenting an Express API with Swagger."],
  ["c9fvwC3OBjI","Build a File Upload API with Node.js, Express, and Multer | Step-by-Step Tutorial","Tutor Joe's Stanley","node express uploads security multer api files","Builds and tests a file-upload endpoint with Express and Multer."],
  ["_7UQPve99r4","CRUD API Tutorial – Node, Express, MongoDB","freeCodeCamp.org","mongo mongodb crud operations node express mongoose models validation api project","Builds a CRUD API backed by MongoDB."],
  ["nH9E25nkk3I","Express JS Full Course","Anson","express introduction setup routes parameters middleware lifecycle rest api design controllers validation databases mongodb authentication authorization Testing documentation jest unit e2e testing production practices node","An Express course with chapters on routing, validation, authentication, MongoDB, and automated tests."],
  ["RVFAyFWO4go","React JS Full Course for Beginners | Complete All-in-One Tutorial | 9 Hours","Dave Gray","react installation introduction setup jsx components props state events conditional rendering lists controlled forms core hooks composition context usecontext routing navigation router api integration fetch axios state management practical projects","Builds React projects while covering forms, routing, API requests, and Context."],
  ["f2EqECiTBL8","Node.js Full Course for Beginners | Complete All-in-One Tutorial | 7 Hours","Dave Gray","node runtime installation npm package json commonjs es modules built-in asynchronous javascript event loop streams http fundamentals environment configuration errors logging build service express rest api design controllers services mongodb mongoose authentication authorization","Builds a Node and Express service, covering core modules, event logging, and connecting to MongoDB with Mongoose."],
  ["cUV3uYXEOxI","MongoDB MERN Stack Tutorial | MERN Project Data","Dave Gray","mongo mongodb atlas collections documents crud operations database project schema design relationships data modeling mongoose models validation express node","Builds Mongoose data models for a MERN project and demonstrates connecting the application to MongoDB."],
  ["NQ1li804gWk","11 Guidelines for Embedding or Referencing in MongoDB | Schema Design for Beginners","MongoDB for Developers","mongo mongodb schema design relationships data modeling embedding referencing","Explains how to choose between embedding related documents and storing references."],
  ["CbYitR4mR6I","MongoDB Aggregation Framework Explained in 2 Minutes | A Beginner's Guide","MongoDB","mongo mongodb aggregation pipeline group match project","A short introduction to transforming and summarizing documents using a pipeline."],
  ["UrU8uXBZkSE","How to Build Your First Aggregation Pipeline Sequence in MongoDB ($Match, $Group, $Project)","MongoDB for Developers","mongo mongodb aggregation pipeline practical database project group match project","Builds a pipeline with filtering, grouping, and projection."],
  ["THL1OPn72vo","Learn useMemo In 10 Minutes","Web Dev Simplified","react core hooks usememo performance debugging memoization","Demonstrates memoizing a calculation and when that optimization matters."],
  ["Qwb-Za6cBws","How To Maximize Performance In Your React Apps","Web Dev Simplified","react performance debugging renders state memoization","Explains how React renders and how to reduce avoidable work."],
  ["kpsFSciCOGA","Conditional Rendering & Lists in React – React Tutorial for Beginners | Web Dev Series | JDCodebase","JDCodebase","react conditional rendering lists keys","Shows how to render content conditionally and display lists in React."],
  ["kMuSTAOkwn0","Mastering Portfolio Deployment: Vite + React with Netlify CI/CD","Gang Luo","react production build deployment vite netlify practical projects","Deploys a React and Vite project using Netlify."],
  ["qcGYBsdOc8I","Backup and Restore with Mongodump and Mongorestore | Backup and Restore in Mongodb","StackWise Dev","mongo mongodb backup restore security production mongodump mongorestore","Shows how to back up and restore a MongoDB database with its command-line tools."],
  ["O0fcXh3vbDE","MongoDB Backup Strategies for Beginners: Logical, Physical & Cloud Backups","CodeLucky","mongo mongodb backup restore security production atlas","Compares logical, physical, and cloud backups for MongoDB."],
  ["5p6hTOSNQI8","Node.js Native Test Runner Tutorial 1 - How to Setup and Run Your First Test in Node.js","ProgrammingKnowledge","node testing production practices native test runner node:test","Shows how to set up and run a test using the built-in Node.js test runner."],
  ["XBdoRrK8CrE","How to use environment variables with Node.js - dotenv tutorial","Raddy","node environment configuration dotenv variables","Demonstrates reading environment variables in a Node.js application."],
  ["iloCYP4FspY","From Console to Cloud: Node.js Logging with Winston","Web Wizard","node errors logging winston","Demonstrates moving from console output to application logging with Winston."],
  ["epHcqiOR9L0","Node.js Logging: Winston & Morgan Tutorial for Beginners","CodeLucky","node express errors logging winston morgan","Shows how to log Express requests and application events."],
  ["aD2xR6rhc88","Upload files in NodeJS like a PRO with Express and Multer","Alexey Horbunov | Frontend","node express uploads security files upload multer","Demonstrates handling file uploads in an Express application with Multer."],
  ['y0aTs56DJWk', 'How NodeJS Works?', 'Piyush Garg', 'node runtime architecture v8 event loop threading libuv asynchronous javascript', 'Explains Node.js architecture and how the JavaScript runtime handles work.'],
  ['Oe421EPjeBE', 'Node.js and Express.js Full Course', 'freeCodeCamp.org', 'node express introduction environment installation npm package json modules commonjs filesystem fs asynchronous promises event loop streams http server routing routing parameters middleware lifecycle rest api design controllers requests responses error handling', 'A project-based walkthrough of Node.js, Express, and web APIs.'],
  ['SccSCuHhOw0', 'Learn Express JS In 35 Minutes', 'Web Dev Simplified', 'express setup introduction routing routes parameters middleware lifecycle request response controllers routers', 'Builds routes, route parameters, and middleware in an Express app.'],
  ['c2M-rlkkT5o', 'Learn MongoDB in 1 hour', 'Bro Code', 'mongo mongodb nosql document databases collections installation atlas compass queries crud insert find update delete operators projections indexes sorting', 'Introduces MongoDB setup, documents, CRUD, query operators, and indexes.'],
  ['bMknfKXIFA8', 'React Course for Beginners', 'freeCodeCamp.org', 'react installation setup jsx components props state events conditional rendering lists keys forms hooks usestate useeffect projects', 'Practices React fundamentals and hooks through several projects.'],
  ['UrsmFxEIp5k', 'Python Tutorial for Beginners in Hindi', 'CodeWithHarry', 'python functions variables loops objects classes oop projects', 'Covers Python fundamentals, including functions, with Hindi explanations and examples.'],
  ['TlB_eWDSMt4', 'Node.js Tutorial for Beginners: Learn Node in 1 Hour', mosh, 'node runtime npm installation package modules commonjs asynchronous events', 'Introduces the Node.js runtime and demonstrates modules, npm, events, and a basic HTTP server.'],
  ['BLl32FvcdVM', 'Node.js Tutorial in Hindi', 'CodeWithHarry', 'node runtime npm installation fs modules commonjs http express asynchronous hindi', 'Hindi-language introduction to Node.js, its built-in modules, and basic backend development.'],
  ['VlPiVmYuoqw', 'JavaScript Tutorial (2024) for Beginners to Pro', apna, 'javascript js introduction basics fundamentals loops functions arrays dom events promises', 'Introduces JavaScript fundamentals through lessons, projects, and practice questions.'],
  ['exmSJpJvIPs', 'Docker Tutorial for Beginners: Complete One Shot', apna, 'docker containers images deployment node application', 'Explains Docker fundamentals and uses a Node.js application to demonstrate containers.'],
  ['pKd0Rpw7O48', 'REST API with Node.js and Express', mosh, 'node express routing middleware rest http api backend requests', 'Builds a REST API with Node.js and Express, covering common routes and HTTP requests.'],
  ['-MTSQjw5DrM', 'RESTful APIs in 100 Seconds: Build an API with Node.js Express', 'Fireship', 'node express introduction fundamentals routing rest http api backend', 'Explains REST and demonstrates a small API built with Express.'],
  ['Tn6-PIqc4UM', 'React in 100 Seconds', 'Fireship', 'react introduction fundamentals components jsx frontend', 'Briefly introduces React, component-based interfaces, and core concepts.'],
  ['SqcY0GlETPk', 'React Tutorial for Beginners', mosh, 'react installation setup jsx component components props state hooks forms frontend', 'Beginner React course covering setup, JSX, components, props, and state.'],
  ['-bt_y4Loofg', 'MongoDB in 100 Seconds', 'Fireship', 'mongodb mongo document databases database collections query aggregation nosql', 'A short introduction to document databases and MongoDB features.'],
  ['DHjqpvDnNGE', 'JavaScript in 100 Seconds', 'Fireship', 'javascript js introduction basics fundamentals', 'A short overview of JavaScript and what it is used for.'],
  ['8aGhZQkoFbQ', 'What the heck is the event loop anyway?', 'JSConf', 'javascript node events event loop asynchronous callback callbacks call stack concurrency', 'Philip Roberts uses visual demonstrations to explain the JavaScript event loop and call stack.'],
];
const ignore = new Set(['a', 'an', 'and', 'as', 'by', 'complete', 'course', 'for', 'from', 'full', 'how', 'in', 'learn', 'of', 'the', 'to', 'tutorial', 'with']);
const normalize = value => value.normalize('NFKC').toLowerCase()
  .replace(/\bnode\s*\.ja\b/g, 'node')
  .replace(/\b(node|react|express)(?:\s*\.?\s*js)\b/g, '$1')
  .replace(/[^\p{L}\p{N}]+/gu, ' ').trim();
const channelKey = value => normalize(value).replaceAll(' ', '');
export function canonicalVideoChannel(value) {
  const key = channelKey(value);
  if (['apnacollage', 'apnacollege', 'apnacollegeofficial', 'apnacollageofficial'].includes(key)) return apna;
  return key === 'codewithharry' && !value.startsWith('@') ? 'CodeWithHarry' : value;
}
const words = value => normalize(value).split(' ').filter(word => word && !ignore.has(word));

export function searchVideoCatalog(topic, channel, context = '', filters = {}) {
  const terms = [...new Set(words(topic))];
  const creator = channelKey(channel);
  const contextTerms = new Set(words(context));
  if (!terms.length && !creator) return [];
  return videos.flatMap(([id, title, name, tags, description]) => {
    if (creator && !channelKey(name).includes(creator)) return [];
    if (filters.language && spokenLanguage(name) !== filters.language) return [];
    if (filters.duration && (!runtime[id] || durationBand(runtime[id]) !== filters.duration)) return [];
    const titleWords = new Set(words(title));
    const tagWords = new Set(words(tags));
    const contextWeight = [...contextTerms].filter(term => titleWords.has(term) || tagWords.has(term)).length;
    if (contextTerms.size && !contextWeight) return [];
    const weight = terms.reduce((sum, term) => sum + (titleWords.has(term) ? 3 : tagWords.has(term) ? 1 : 0), contextWeight);
    return (filters.related ? weight > contextWeight : terms.every(term => titleWords.has(term) || tagWords.has(term))) ? [{ ...catalogDetails(id, title, name, description), weight }] : [];
  }).sort((a, b) => b.weight - a.weight).slice(0, filters.related ? 4 : 60).map(({ weight, ...video }) => video);
}

function catalogDetails(id, title, channel, description) {
  return { id, title, channel, description,
    ...(runtime[id] && { duration: runtime[id] }),
    ...(releaseDates[id] && { publishedAt: releaseDates[id] }) };
}

export function catalogVideo(id) {
  const row = videos.find(item => item[0] === id);
  if (!row) return null;
  const [, title, channel, , description] = row;
  return catalogDetails(id, title, channel, description);
}
