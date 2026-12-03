// Original EduNex foundation readings; official reference links are supplementary.
const definitions = [
  {
    "id": "html",
    "name": "HTML",
    "subtitle": "Structure accessible web pages with semantic HTML, forms, media and responsive images.",
    "prereq": "No coding experience required. A computer, browser and text editor.",
    "rows": [
      [
        "Your first HTML page",
        "HTML describes the meaning and structure of a document. The browser parses elements into a document tree; CSS styles that tree and JavaScript changes its behavior. Create index.html and open it in a browser.",
        "<!doctype html>\n<html lang=\"en\">\n<head><meta charset=\"utf-8\"><meta name=\"viewport\" content=\"width=device-width, initial-scale=1\"><title>My learning journal</title></head>\n<body><h1>My learning journal</h1><p>Today I started HTML.</p></body>\n</html>",
        "The doctype requests standards mode. lang identifies the page language, charset supports Unicode, and the viewport setting helps mobile layouts. Only body content is visible in the page.",
        "Create a page with your name as its heading and three learning goals. Change the browser tab title.",
        "Do not place visible paragraphs inside head or omit the document language."
      ],
      [
        "Headings, paragraphs and lists",
        "Use headings to express a logical outline, paragraphs for prose, and lists for related items. Heading numbers indicate hierarchy rather than font size.",
        "<h1>Web development</h1>\n<h2>Tools</h2>\n<ul><li>Editor</li><li>Browser</li></ul>\n<h2>Study steps</h2>\n<ol><li>Read</li><li>Build</li><li>Review</li></ol>",
        "The page has one main subject and two subsections. An unordered list has no essential sequence; an ordered list does. strong conveys importance and em conveys emphasis.",
        "Write a recipe using one main heading, subsections, ingredients and numbered instructions.",
        "Do not use headings just to make text large or insert repeated br elements for spacing."
      ],
      [
        "Links, paths and images",
        "Links navigate to documents or locations. Relative paths resolve against the current document URL. Images need alternatives that communicate their purpose to people who cannot see them.",
        "<a href=\"about.html\">About this project</a>\n<a href=\"#contact\">Contact details</a>\n<img src=\"images/workspace.jpg\" alt=\"A laptop showing a student portfolio\" width=\"640\" height=\"360\">\n<section id=\"contact\"><h2>Contact</h2></section>",
        "href identifies the link destination and id creates an in-page target. width and height reserve image space. Use alt=\"\" for a purely decorative image and meaningful alternatives for informative images.",
        "Create two linked pages and an image folder. Verify links from both pages.",
        "Avoid vague link labels such as click here and check filename spelling on case-sensitive servers."
      ],
      [
        "Semantic page structure",
        "Semantic elements describe the purpose of content. main marks the primary content, nav groups navigation, article stands alone, and section groups a topic with a heading.",
        "<header><h1>Student portfolio</h1></header>\n<nav aria-label=\"Main\"><a href=\"#projects\">Projects</a></nav>\n<main id=\"main\"><section id=\"projects\"><h2>Projects</h2><article><h3>Recipe page</h3><p>A semantic HTML exercise.</p></article></section></main>\n<footer><p>Created for learning.</p></footer>",
        "Landmarks help assistive technology users navigate. Keep one visible main landmark. Use div when grouping has no more specific meaning. Native semantics should come before adding ARIA.",
        "Refactor your first page into header, navigation, main content and footer.",
        "Do not use section for every styling wrapper or replace real buttons with clickable div elements."
      ],
      [
        "Accessible forms and validation",
        "A form collects user input through named controls. Explicit labels connect visible instructions to inputs. Browser validation helps users but a receiving server must independently validate submitted data.",
        "<form action=\"/contact\" method=\"post\">\n<label for=\"email\">Email</label><input id=\"email\" name=\"email\" type=\"email\" required autocomplete=\"email\">\n<label for=\"message\">Message</label><textarea id=\"message\" name=\"message\" minlength=\"10\" required></textarea>\n<button type=\"submit\">Send message</button>\n</form>",
        "Matching for and id associates the label. name becomes the submitted field key. POST sends fields in the request body; this example requires a real backend endpoint to send anything.",
        "Build a registration form with email, a password and a fieldset of study interests. Test empty and malformed input.",
        "A placeholder is not a replacement for a label. Do not claim client-side validation secures a server."
      ],
      [
        "Tables and embedded media",
        "Use tables for relationships between rows and columns, not page layout. Native media controls provide familiar playback. Third-party embeds require permission and may be unavailable.",
        "<table><caption>Weekly study plan</caption><thead><tr><th scope=\"col\">Day</th><th scope=\"col\">Topic</th></tr></thead><tbody><tr><th scope=\"row\">Monday</th><td>HTML</td></tr></tbody></table>\n<video controls width=\"640\"><source src=\"lesson.mp4\" type=\"video/mp4\"><track kind=\"captions\" src=\"captions.vtt\" srclang=\"en\" label=\"English\"></video>",
        "caption names the table. scope describes header relationships. The media example needs your own permitted video and caption files. Captions communicate speech and meaningful sounds.",
        "Create a timetable with row and column headers. Explain where captions would come from for an owned video.",
        "Do not use copyrighted media without permission or use tables as a replacement for CSS layouts."
      ],
      [
        "Responsive images and document metadata",
        "Responsive images let the browser choose an appropriate source. Metadata describes a page to browsers and search tools. Accurate titles and descriptions should reflect actual content.",
        "<meta name=\"description\" content=\"A beginner portfolio of web development projects.\">\n<img src=\"project-640.jpg\" srcset=\"project-320.jpg 320w, project-640.jpg 640w\" sizes=\"(max-width: 600px) 100vw, 640px\" alt=\"Portfolio project preview\" width=\"640\" height=\"360\" loading=\"lazy\">",
        "srcset lists candidates with their intrinsic widths; sizes describes the expected displayed width. The browser chooses based on layout and device density. Lazy loading suits images below the first screen.",
        "Prepare two image sizes and inspect the selected resource in browser developer tools.",
        "Do not invent candidate widths or lazy-load an important above-the-fold hero image unnecessarily."
      ],
      [
        "Native interactions and accessibility review",
        "Native interactive HTML provides keyboard behavior without custom scripting. An accessibility review combines automated checks with real keyboard testing and content inspection.",
        "<a href=\"#content\">Skip to content</a>\n<main id=\"content\"><h1>Study questions</h1><details><summary>What does HTML do?</summary><p>It describes document structure and meaning.</p></details></main>",
        "details and summary form a disclosure control. A skip link avoids repetitive navigation. Check focus visibility, sensible tab order, descriptive names and whether content still works without styling.",
        "Audit your earlier pages with keyboard only. Record three problems and fix them.",
        "Do not remove focus outlines without a visible replacement or add positive tabindex values to force a confusing order."
      ],
      [
        "Build an accessible portfolio",
        "Combine document structure, meaningful links, responsive images and forms in an original multipage project. Start with content and a logical outline before visual decoration.",
        "<main>\n<h1>My portfolio</h1>\n<section aria-labelledby=\"work-title\"><h2 id=\"work-title\">Selected work</h2><article><h3>Learning journal</h3><p>A record of practical exercises.</p><a href=\"journal.html\">Read my learning journal</a></article></section>\n</main>",
        "Build a home page, projects page and contact page. Verify every navigation path, image alternative and form label. A static form can demonstrate structure but needs a backend to deliver messages.",
        "Submit your three-page portfolio and a checklist showing keyboard navigation, valid structure and working links.",
        "Do not describe a static form as a working email service. Test at narrow and wide browser widths."
      ]
    ],
    "lang": "html",
    "docs": "https://developer.mozilla.org/en-US/docs/Learn_web_development/Core/Structuring_content",
    "outcomes": [
      "Build semantic multipage websites",
      "Create accessible forms and meaningful navigation",
      "Use responsive images and media responsibly",
      "Complete an accessible portfolio project"
    ]
  },
  {
    "id": "css",
    "name": "CSS",
    "subtitle": "Style responsive websites with the cascade, Flexbox, Grid and accessible design patterns.",
    "prereq": "Basic HTML knowledge; complete the HTML course first if you are new to web development.",
    "rows": [
      [
        "CSS rules and selectors",
        "CSS maps selectors to presentation declarations. Keep content in HTML and reusable styles in a stylesheet. The browser matches selectors against elements in the document.",
        "/* styles.css */\nbody { font-family: system-ui, sans-serif; color: #eee; background: #14141f; }\n.card { padding: 1.5rem; border: 1px solid #555; }\n.card h2 { color: #c4b5fd; }",
        "Link this stylesheet with <link rel=\"stylesheet\" href=\"styles.css\"> in the HTML head. A class selector matches class tokens; a descendant selector matches a nested element.",
        "Style an HTML study card using element and class selectors.",
        "Do not put CSS declarations directly into a JavaScript file or forget the stylesheet path."
      ],
      [
        "Cascade, specificity and inheritance",
        "The cascade resolves competing declarations using origin, importance, layers, specificity and order. Many text properties inherit; margins and borders generally do not.",
        ".card { color: white; }\n.card .title { color: #c4b5fd; }\n.title { color: #67e8f9; }",
        "For normal declarations in the same origin and layer, the more specific .card .title wins. Source order breaks otherwise equal rules. Inspect the Styles panel to see overridden declarations.",
        "Create competing title rules and explain the winning declaration using developer tools.",
        "Avoid escalating every selector or adding !important as a default fix."
      ],
      [
        "Box model, sizing and spacing",
        "Each box has content, padding, border and margin. border-box includes padding and borders in the declared width, which makes component sizing easier to predict.",
        "*, *::before, *::after { box-sizing: border-box; }\n.card { width: min(100%, 36rem); padding: 1.5rem; margin-inline: auto; border: 1px solid #555; }\nimg { max-width: 100%; height: auto; }",
        "min prevents the card exceeding its container. Margin separates boxes while padding separates content from the border. Avoid fixed heights for variable amounts of text.",
        "Build two cards with different text lengths and verify neither clips on a phone-sized viewport.",
        "Do not add widths, padding and borders without considering the selected box-sizing mode."
      ],
      [
        "Typography, color and focus states",
        "Readable typography needs comfortable line height, controlled line length and sufficient contrast. Interactive states should remain clear to keyboard users as well as mouse users.",
        "body { font-size: 1rem; line-height: 1.6; }\n.prose { max-width: 65ch; }\na { color: #c4b5fd; text-decoration: underline; }\nbutton:focus-visible, a:focus-visible { outline: 3px solid #67e8f9; outline-offset: 3px; }",
        "Relative text sizing respects user preferences. ch approximates character width for readable paragraphs. Focus styles show the current keyboard target; color alone should not communicate an error or state.",
        "Create a readable lesson panel and test all links and buttons with Tab.",
        "Do not use low contrast muted text for essential information or suppress focus indicators."
      ],
      [
        "Flexbox layouts",
        "Flexbox distributes items along one main axis. flex-wrap permits multiple lines, gap separates items, and alignment controls how items share space.",
        ".toolbar { display: flex; flex-wrap: wrap; align-items: center; gap: 1rem; }\n.toolbar h2 { flex: 1 1 15rem; margin: 0; }\n.toolbar button { flex: 0 0 auto; }",
        "The title can grow and shrink from a preferred basis; the action keeps its content width. The toolbar wraps when there is insufficient space. min-width: 0 may be needed on shrinking text containers.",
        "Build a responsive heading with search and action buttons.",
        "Do not assume justify-content always controls horizontal placement; it follows the main axis."
      ],
      [
        "Grid layouts",
        "CSS Grid controls rows and columns together. Flexible tracks and minmax allow card layouts to adapt without a large collection of fixed breakpoints.",
        ".courses { display: grid; grid-template-columns: repeat(auto-fit, minmax(min(100%, 16rem), 1fr)); gap: 1.25rem; }\n.course { min-width: 0; }\n.course h2 { overflow-wrap: anywhere; }",
        "auto-fit collapses unused tracks. Each occupied track can grow to share available space. The inner min prevents a minimum track width from overflowing a narrow container.",
        "Create a course grid with five cards and test at 320px, 768px and desktop widths.",
        "Do not use fixed desktop column widths that force horizontal scrolling on small screens."
      ],
      [
        "Responsive design and media queries",
        "Start with a usable narrow layout, then add enhancements when the content needs more space. Breakpoints should follow layout problems rather than individual device names.",
        ".workspace { display: grid; gap: 1.5rem; }\n@media (min-width: 60rem) { .workspace { grid-template-columns: 16rem minmax(0, 1fr); } }\nh1 { font-size: clamp(1.8rem, 4vw, 3rem); }",
        "The mobile layout has one column. A wider layout introduces a sidebar while preserving a shrinkable main column. clamp gives responsive typography with explicit lower and upper bounds.",
        "Turn your portfolio into a responsive layout and document where each breakpoint becomes necessary.",
        "Do not hide essential content on mobile or rely only on hover for important actions."
      ],
      [
        "Design tokens, transitions and reduced motion",
        "Custom properties centralize repeated design decisions. Transitions can explain a state change, while reduced-motion preferences help people who experience discomfort from movement.",
        ":root { --accent: #c4b5fd; --surface: #242236; --radius: 1rem; }\n.card { background: var(--surface); border-radius: var(--radius); transition: border-color 160ms ease; border: 1px solid #555; }\n.card:hover { border-color: var(--accent); }\n@media (prefers-reduced-motion: reduce) { .card { transition: none; } }",
        "Tokens keep components consistent. Transition only properties needed for feedback. A hover border is optional decoration, so the card must still be understandable without motion or hover.",
        "Create a small token system and a button with visible default, hover, focus and disabled states.",
        "Do not animate everything or treat reduced-motion support as a substitute for keyboard accessibility."
      ],
      [
        "Build a responsive learning dashboard",
        "Combine flexible layout, reusable tokens and accessible states into a small dashboard. Use real sample content you author and label practice statistics as examples rather than measured achievements.",
        ".dashboard { display: grid; gap: 1.5rem; }\n.stats { display: grid; grid-template-columns: repeat(auto-fit, minmax(min(100%, 12rem), 1fr)); gap: 1rem; }\n.lesson-title { overflow-wrap: anywhere; }\n@media (min-width: 64rem) { .dashboard { grid-template-columns: 15rem minmax(0, 1fr); } }",
        "Build navigation, course cards and a readable lesson area. Test long titles, 200 percent zoom, keyboard focus and reduced motion. Use the browser inspector to diagnose overflow rather than hiding it globally.",
        "Submit a responsive dashboard and screenshots at three widths, including a long-content test.",
        "Do not set overflow-x: hidden just to conceal a broken layout."
      ]
    ],
    "lang": "css",
    "docs": "https://developer.mozilla.org/en-US/docs/Learn_web_development/Core/Styling_basics",
    "outcomes": [
      "Understand the cascade and box model",
      "Build responsive Flexbox and Grid layouts",
      "Create reusable design tokens and accessible states",
      "Complete a responsive dashboard project"
    ]
  },
  {
    "id": "javascript",
    "name": "JavaScript",
    "subtitle": "Build interactive web experiences with JavaScript, DOM events, modules and asynchronous APIs.",
    "prereq": "Basic HTML and CSS. No previous JavaScript experience required.",
    "rows": [
      [
        "JavaScript setup and values",
        "JavaScript adds behavior to documents and also runs outside browsers. Use a browser console for experiments and load your application with a module script. Values include strings, numbers, booleans, null and undefined.",
        "const student = \"Amina\";\nlet completed = 0;\ncompleted += 1;\nconsole.log(student, completed, typeof completed);",
        "const prevents reassignment of the binding, not mutation inside an object. let permits reassignment. typeof helps inspect primitive types, but typeof null is the historical string object.",
        "Create a profile with a name, a numeric study target and a boolean enrollment flag. Print their types.",
        "Do not place secret API keys in browser JavaScript."
      ],
      [
        "Conditions and loops",
        "Conditions choose behavior and loops repeat it. Strict equality compares without implicit type conversion. Keep loop boundaries explicit so each intended element is processed once.",
        "const scores = [45, 80, 92];\nfor (const score of scores) {\n  if (score >= 75) console.log(\"Passed\");\n  else console.log(\"Revise and retry\");\n}",
        "for...of iterates array values. The condition is evaluated for each score. A loop should make progress and eventually terminate. Prefer clear conditions over clever coercion.",
        "Count how many quiz scores are at least 75 without changing the original array.",
        "Avoid == when you intend strict comparison and check for off-by-one index errors."
      ],
      [
        "Functions and scope",
        "Functions name reusable behavior and can accept inputs and return outputs. Block scope limits let and const to their enclosing block. Separate calculations from display updates for easier testing.",
        "function progress(done, total) {\n  if (total <= 0) return 0;\n  return Math.floor(done / total * 100);\n}\nconsole.log(progress(3, 8));",
        "Parameters are local bindings. return sends a value back to the caller; console.log only displays it. The zero guard handles an empty course rather than dividing by zero.",
        "Write a function that calculates a total price from unit price and quantity. Test zero quantity.",
        "Do not confuse logging a value with returning it."
      ],
      [
        "Arrays and objects",
        "Arrays represent ordered collections and objects group named properties. map creates transformed values and filter selects items without directly changing the original array.",
        "const lessons = [{ title: \"HTML\", done: true }, { title: \"CSS\", done: false }];\nconst remaining = lessons.filter(lesson => !lesson.done);\nconst titles = remaining.map(lesson => lesson.title);\nconsole.log(titles);",
        "The callback receives each item. filter produces a new array, but its objects still reference the original objects. Use object spread when you need a changed copy of an individual record.",
        "Transform a list of course prices into discounted copies while keeping the originals unchanged.",
        "Do not assume a copied array deep-copies nested objects."
      ],
      [
        "DOM selection and safe rendering",
        "The DOM is the browser representation of the document. Select elements, check they exist, and update text with textContent when rendering untrusted strings.",
        "const heading = document.querySelector(\"#greeting\");\nif (heading) heading.textContent = \"Welcome to your learning workspace\";\nconst item = document.createElement(\"li\");\nitem.textContent = \"Practice DOM updates\";\ndocument.querySelector(\"#tasks\")?.append(item);",
        "querySelector returns the first matching element or null. createElement builds a real node. textContent treats text as text instead of parsing it as markup. Run after the relevant HTML is parsed.",
        "Build a list of study tasks from an array using createElement and textContent.",
        "Do not insert arbitrary user input with innerHTML."
      ],
      [
        "Events, forms and accessibility",
        "Event listeners respond to interaction without inline handler strings. Native forms support keyboard submission and validation. Prevent the default submission only when your script deliberately handles the result.",
        "const form = document.querySelector(\"#study-form\");\nform.addEventListener(\"submit\", event => {\n  event.preventDefault();\n  const topic = new FormData(form).get(\"topic\")?.trim();\n  if (!topic) return;\n  document.querySelector(\"#result\").textContent = `Next topic: ${topic}`;\n});",
        "Use a form with a named topic input, visible label, submit button and result element. Submit handles Enter as well as button activation. Add an appropriate live region when announcing updates.",
        "Build a topic-entry form and test keyboard submission and empty input.",
        "Do not attach a click listener only to a decorative icon when the whole action should be a button."
      ],
      [
        "Modules and application structure",
        "ES modules split an application into explicit dependencies. Exports define a module interface; imports name the functions or values another module needs.",
        "// progress.js\nexport const percent = (done, total) => total ? Math.floor(done / total * 100) : 0;\n// app.js\nimport { percent } from \"./progress.js\";\nconsole.log(percent(2, 5));",
        "Save the snippets in separate files and load app.js with <script type=\"module\" src=\"./app.js\"></script>. Serve the folder using a development server; file URLs can trigger module loading restrictions.",
        "Split a task-list application into data, rendering and application modules.",
        "Do not paste import and export into a classic script and expect module behavior."
      ],
      [
        "Promises, async and fetch",
        "Promises represent eventual completion or failure. async functions return promises and await pauses that function while a promise settles. HTTP errors must be checked separately from network errors.",
        "async function loadCourses() {\n  const response = await fetch(\"/api/catalog\");\n  if (!response.ok) throw new Error(\"Could not load courses\");\n  return response.json();\n}\ntry { console.log(await loadCourses()); }\ncatch (error) { console.error(error.message); }",
        "Run this as a module within EduNex or adapt it to an endpoint you own. fetch resolves even for many HTTP error statuses, so check ok. Show loading, success, empty and error states in a real interface.",
        "Fetch data from a permitted endpoint and render a useful error message when it fails.",
        "Do not assume every fetch response is a successful JSON result."
      ],
      [
        "Closures and state",
        "A closure lets a function retain access to variables from its lexical scope. This can encapsulate small pieces of state without exposing mutable globals.",
        "function createCounter() {\n  let count = 0;\n  return { increment() { count += 1; return count; }, value() { return count; } };\n}\nconst first = createCounter();\nconst second = createCounter();\nfirst.increment();\nconsole.log(first.value(), second.value());",
        "Each call creates a separate environment, so the two counters are independent. The returned methods share access to their own count. State is in memory and resets when the page reloads.",
        "Create a study-session counter with increment, reset and value methods.",
        "Do not describe an in-memory closure as persistent database storage."
      ],
      [
        "Errors, debugging and verification",
        "Use errors for failures that callers need to handle. Developer tools breakpoints help inspect actual runtime values. Test boundary cases and failure paths, not just a happy example.",
        "function average(scores) {\n  if (!Array.isArray(scores) || !scores.length) throw new Error(\"Provide at least one score\");\n  if (scores.some(score => !Number.isFinite(score))) throw new Error(\"Scores must be finite numbers\");\n  return scores.reduce((sum, score) => sum + score, 0) / scores.length;\n}\nconsole.assert(average([60, 80]) === 70);",
        "The guards reject invalid input before calculation. reduce accumulates a sum. console.assert is useful during exploration; production projects should use their actual test runner for reliable automated checks.",
        "Test average with one score, several scores, an empty array and a string in the array.",
        "Do not silently catch every exception without reporting or recovering from the failure."
      ],
      [
        "Local storage and browser security",
        "localStorage stores strings for the current origin across page reloads. It is useful for small preferences, but browser data can be edited by the user and is not trusted authorization evidence.",
        "const key = \"study-preferences\";\nlocalStorage.setItem(key, JSON.stringify({ theme: \"dark\" }));\ntry {\n  const preferences = JSON.parse(localStorage.getItem(key) || \"{}\");\n  console.log(preferences.theme || \"system\");\n} catch { localStorage.removeItem(key); }",
        "JSON serializes an object into text and parses it back. Handle corrupted data and storage failures in a real app. Store permissions, payments and official progress on a trusted backend.",
        "Persist a small theme preference and recover safely from malformed JSON.",
        "Do not store server API secrets or trust localStorage to grant access to paid lessons."
      ],
      [
        "Build an interactive study planner",
        "Combine modules, event handlers, safe DOM rendering and persistence in a small project. Keep independent study tasks separate from official EduNex lesson completion.",
        "const tasks = [];\nexport function addTask(title) {\n  const clean = title.trim();\n  if (!clean) throw new Error(\"Enter a topic\");\n  const task = { id: crypto.randomUUID(), title: clean, done: false };\n  tasks.push(task);\n  return { ...task };\n}",
        "Build a form to add tasks, accessible completion buttons and a filter for remaining tasks. Render strings safely, persist only personal planning data, and show helpful error states. Assess your code using examples and edge cases.",
        "Submit a study planner with add, complete, filter and reload persistence. Include a short test checklist.",
        "Do not send arbitrary student code to execute inside an LMS backend or count planner tasks as official course achievements."
      ]
    ],
    "lang": "js",
    "docs": "https://developer.mozilla.org/en-US/docs/Web/JavaScript/Guide",
    "outcomes": [
      "Write functions and transform arrays and objects",
      "Build safe and accessible DOM interactions",
      "Use modules, promises and fetch with error handling",
      "Complete an interactive study planner"
    ]
  }
];
const assessments = {
  "html": [
    [
      "Which element represents the primary page content?",
      [
        "main",
        "span",
        "style",
        "meta"
      ],
      0
    ],
    [
      "What links a label to its input?",
      [
        "Matching for and id",
        "Matching class names",
        "A placeholder",
        "The input width"
      ],
      0
    ],
    [
      "What is alt=\"\" appropriate for?",
      [
        "Decorative images",
        "Every image",
        "Missing images only",
        "Navigation text"
      ],
      0
    ],
    [
      "Where must submitted form data be validated for security?",
      [
        "On the receiving server",
        "Only in the browser",
        "Only with CSS",
        "In the page title"
      ],
      0
    ]
  ],
  "css": [
    [
      "What does border-box include in a declared width?",
      [
        "Content, padding and border",
        "Margin only",
        "Only content",
        "Only border"
      ],
      0
    ],
    [
      "Which layout controls rows and columns together?",
      [
        "Grid",
        "Text decoration",
        "Font weight",
        "Opacity"
      ],
      0
    ],
    [
      "What helps keyboard users locate the active control?",
      [
        "Visible focus styles",
        "Removing outlines",
        "Hover alone",
        "Hidden labels"
      ],
      0
    ],
    [
      "What does prefers-reduced-motion detect?",
      [
        "A user motion preference",
        "The network speed",
        "The screen width",
        "The browser language"
      ],
      0
    ]
  ],
  "javascript": [
    [
      "Which property safely renders a user string as plain text?",
      [
        "textContent",
        "innerHTML",
        "outerHTML",
        "srcdoc"
      ],
      0
    ],
    [
      "What does an async function return?",
      [
        "A promise",
        "Always undefined",
        "Only a string",
        "A DOM node"
      ],
      0
    ],
    [
      "What should be checked after fetch resolves?",
      [
        "response.ok",
        "Only the URL length",
        "The page title",
        "CSS specificity"
      ],
      0
    ],
    [
      "Can browser storage prove paid course authorization?",
      [
        "No, authorization belongs on the backend",
        "Yes, always",
        "Only when JSON",
        "Only after refreshing"
      ],
      0
    ]
  ]
};
export function foundationCourses(ownerId, timestamp = new Date()) {
  return definitions.map((definition, rank) => {
    const {id, name, subtitle, prereq, rows, lang, docs, outcomes} = definition;
    const levels = ['Beginner','Intermediate','Advanced'];
    const sections = levels.map((level, group) => ({
      _id: id + '-section-' + group, title: level + ' ' + name, level,
      lessons: rows.map((row,index) => ({row,index})).filter(({index}) => Math.min(2, Math.floor(index * 3 / rows.length)) === group).map(({row,index}) => {
        const [title, explanation, example, walkthrough, exercise, mistake] = row;
        return {_id:id+'-lesson-'+index,title,type:'text',minutes:15,preview:index===0,required:true,contentFormat:'markdown',downloadAllowed:true,
          ...(id==='javascript' && {skillIds:['javascript']}), challenge:exercise,
          content:['## '+title,explanation,'### Worked example','\x60\x60\x60'+lang+'\n'+example+'\n\x60\x60\x60','### Step-by-step explanation',walkthrough,'### Practice task',exercise,'### Common mistakes',mistake,'### Check your understanding','Explain why the example works, change one input or element, and predict the result before testing it.','### Further reading','[Official MDN reference]('+docs+')'].join('\n\n')};
      })
    }));
    sections.push({_id:id+'-assessment',title:'Course assessment',lessons:[{_id:id+'-quiz',title:'Final knowledge check',type:'quiz',minutes:10,preview:false,required:true,content:'Apply the concepts from your lessons. Pass this assessment and complete the required readings to earn the course certificate.',quiz:{pass:75,limit:3,time:10,questions:assessments[id].map(([text,choices,correct],index)=>{const offset=index%choices.length; return {_id:id+'-question-'+index,text,choices:[...choices.slice(offset),...choices.slice(0,offset)],correct:(correct-offset+choices.length)%choices.length};})}}]});
    return {_id:id,ownerId,title:name+' Complete Course',subtitle,description:subtitle+' Learn through original topic-by-topic readings, worked code examples, practice tasks and a final assessment. Begin with the foundations and progress to intermediate and advanced applications. The final project is a practice assignment; the certificate records required lesson completion and the final quiz result.',category:'Frontend',language:'English',level:'Beginner',status:'draft',currency:'usd',price:0,theme:id,rank:10+rank,tags:[name,'Frontend','Web Development'],outcomes,prerequisites:prereq,certificate:{enabled:true,requireQuizPass:true},sections,createdAt:timestamp,updatedAt:timestamp};
  });
}
