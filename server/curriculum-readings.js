// Original practice material for the flagship topics, in curriculum order.
const readings = {
  "react": [
    [
      "Install a supported Node.js release, then scaffold a Vite project with the React template.|Install dependencies and start the development server. Open the address printed in the terminal.|Edit the heading in `src/App.jsx`. Save it, then check the browser for the update and the terminal for compile errors.",
      "`npm create vite@latest study-ui -- --template react` creates the project. Inside `study-ui`, run `npm install` and `npm run dev`.",
      "Replace the initial screen with a heading and two paragraphs. Break one JSX tag deliberately, read the error, then fix it."
    ],
    [
      "Write a `ProductCard` function using PascalCase. Return a JSX element with a heading and body.|Destructure `name` and `price` from the props object. Insert the values with braces.|Render two cards from the parent with different props. Keep product data in the parent so the card has one job.",
      "`<ProductCard name=\"Notebook\" price={12} />` passes the number `12`, whereas `price=\"12\"` passes a string.",
      "Add a `currency` prop and render two cards with different currencies. Update only the parent values to verify that both cards are reusable."
    ],
    [
      "Declare `const [count, setCount] = useState(0)` at the top level of a component.|Attach a function to `onClick`. Pass the function itself so it runs on a click.|Use the updater form to calculate new state from previous state. React queues each updater in order.",
      "`onClick={() => setCount(value => value + 1)}` increments once per click. Two queued updater calls add two.",
      "Build increment, decrement and reset buttons. Confirm that decrement stops at zero and that a double-increment button adds two."
    ],
    [
      "Design separate views for loading, errors, an empty result and a list of results.|Map over the result array when it contains records. Put the key on the outermost element returned by each iteration.|Use the permanent ID from each record. Reorder the data to check that existing item state follows the correct record.",
      "`items.map(item => <TodoRow key={item.id} item={item} />)` associates a row with a record when the list changes order.",
      "Build a to-do list with an editable input per row. Reverse the list and check that edits stay with the correct item."
    ],
    [
      "Store the field value in state and pass it to the input's `value` prop.|Read `event.target.value` in `onChange`. Handle form submission on the form and prevent its default navigation.|Trim and validate the current value before sending it. Keep the input and error visible if submission fails.",
      "With an initial state of `''`, `<input value={email} onChange={event => setEmail(event.target.value)} />` always displays the current state.",
      "Build a registration form that rejects blank names. Try keyboard submission, a valid name and a whitespace-only name."
    ],
    [
      "Decide whether the value drives rendering, connects to an external system or belongs in an ordinary calculation.|Use state for visible data, an effect for subscriptions and a ref for a mutable handle that should survive renders.|Declare dependencies from the values the effect uses and clean up timers or subscriptions. Measure before adding memoization.",
      "`useEffect(() => { const id = setInterval(tick, 1000); return () => clearInterval(id); }, [tick])` pairs timer creation with cleanup when `tick` is a stable callback.",
      "Add a running timer to a component. Show and hide the component twice and verify no old timer keeps firing."
    ],
    [
      "Start by composing a flexible component through `children`. Pass values directly when the owner and consumer are close.|Create a Context for a shared concern, such as theme. Set the nearest provider value where the group of consumers begins.|Read the value with `useContext`. Split unrelated state so changes to the theme need not update session context consumers.",
      "Wrap a toolbar with `<ThemeContext.Provider value=\"dark\">` and render a button that reads `useContext(ThemeContext)`. A sibling outside that provider reads the default.",
      "Make two sections with different theme provider values and use the same child button in both."
    ],
    [
      "List the routes and what data each route needs. Use a URL parameter for a record identifier.|Build a shared layout with an outlet and use router links to move between screens.|Handle a missing record or route and store shareable filters in the query string. Test direct navigation and Back.",
      "In `/courses/express?tab=outline`, `express` is the route ID and `tab` is a search parameter. They play separate roles.",
      "Create `/courses`, `/courses/:id` and a fallback route. Refresh a valid detail URL, click Back and try an unknown course ID."
    ],
    [
      "Model fetch states explicitly so a pending request and an empty result have distinct UI.|Check `response.ok`, parse the success payload and show a useful failure state for non-success responses.|Create an abort controller for each fetch. On cleanup, abort the old request and ignore its abort error so a stale response cannot overwrite the new state.",
      "`fetch(url, { signal: controller.signal })` accepts a cancellation signal. Run `controller.abort()` when the query changes or the component unmounts.",
      "Build a search screen backed by your own local endpoint. Simulate a slow query, then change it before the first response arrives."
    ],
    [
      "Identify which component owns each value. Keep input drafts local and lift shared filters to the nearest common parent.|When several fields change together, define reducer actions with clear names and immutable transitions.|Keep server results separate from UI state. Derive filtered totals from current records instead of storing a redundant copy.",
      "A reducer action `{ type: 'filterChanged', value: 'free' }` can reset the visible page to 1 and set the filter in one state transition.",
      "Build a reducer for search, filter and page changes. Test that changing a filter resets the page and does not mutate its previous state."
    ],
    [
      "Record the slow interaction with React DevTools Profiler and identify expensive commits.|Check for unstable keys, unnecessary effect-triggered updates and large subtrees that re-render when local input changes.|Make one change at a time and repeat the same profile. Memoize an expensive calculation only if the comparison shows a gain.",
      "Filter a fixed list of 5,000 records while typing. Compare commit durations before and after moving input state away from unaffected siblings.",
      "Save before-and-after measurements for two comparable runs. Explain which change helped and which workload you used."
    ],
    [
      "Build static assets with the production command and preview the output to catch build-only mistakes.|Configure your static host to serve `index.html` on application routes while keeping `/api` requests pointed at the API.|Verify the asset base path, backend URL and a direct load of a nested route. Public frontend environment values should contain only public configuration.",
      "`npm run build` creates `dist` in a typical Vite project. Load `/courses/react` directly in the deployed preview and check both HTML and API requests.",
      "Write a four-check release checklist covering build output, direct route refresh, asset loading and a failed API request."
    ],
    [
      "Plan a screen for browsing records, one for viewing a record and one action that persists a change.|Implement the smallest end-to-end path first. Add loading, empty, success and error states using real fixtures.|Trace each user action through the network request to storage and verify what happens after refresh.",
      "A task dashboard can create a task, list tasks, toggle completion and render the updated count from the persisted data after reload.",
      "Build the task dashboard and record test cases for empty data, successful creation, invalid input and an unavailable API."
    ]
  ],
  "node": [
    [
      "Run a script with `node` and observe its terminal output. Open the REPL for small expression experiments.|Compare APIs available in Node and the browser. Node can read process arguments and provides file and HTTP modules.|Write a small command-line entry point that validates its input and communicates failures with a nonzero exit code.",
      "`node greet.js Rehan` makes the name available at `process.argv[2]`. The script can print a greeting without a browser DOM.",
      "Build a CLI that accepts a name, displays helpful usage for missing input and returns a nonzero exit code when it cannot proceed."
    ],
    [
      "Initialize a project and inspect the `scripts`, `dependencies` and `devDependencies` fields in `package.json`.|Add a repeatable script so teammates run the same command from the project root.|Commit the lockfile. Use `npm ci` in automation to install the resolved dependency tree from that file.",
      "A `\"test\": \"node --test\"` script makes `npm test` run the Node test runner. `npm ci` expects the manifest and lockfile to agree.",
      "Create an npm project with a test script and one development dependency. Perform a clean installation from the lockfile."
    ],
    [
      "Identify the module convention from the file extension or `package.json`. Use `.mjs` for explicit ES modules and `.cjs` for explicit CommonJS.|Export one function from a separate file, then import it from the entry point. Include the extension for a relative ES module import.|Run the entry point as Node will run it in production and check how missing exports or mismatched module settings are reported.",
      "In a project with `\"type\": \"module\"`, `import { total } from './math.js'` loads a named ES module export. A `.cjs` file can explicitly use `module.exports`.",
      "Implement the same small totals helper once in each module style. Execute each with a matching entry point."
    ],
    [
      "Use `node:path` to build a platform-appropriate path and `node:fs/promises` to read a file without blocking on a synchronous read.|Inspect the OS using `node:os`. Use an `EventEmitter` when a specific part of your program needs to signal an in-process event.|Handle missing files explicitly and register listeners before emitting the event you expect to observe.",
      "`const file = join(process.cwd(), 'notes.txt')` builds the path. `await readFile(file, 'utf8')` returns the contents as text.",
      "Read a notes file, count its lines and emit a `reportReady` event. Confirm that a missing file produces a useful message."
    ],
    [
      "Use `await` for steps that depend on one another. Represent rejected I/O as a failure to handle.|Start independent operations together with `Promise.all` when all are required. Use `Promise.allSettled` when partial results are useful.|Catch failures at a boundary where you can add context or return a usable error. Keep one error path for each dependency.",
      "`const [users, settings] = await Promise.all([loadUsers(), loadSettings()])` waits for both independent tasks and rejects if one fails.",
      "Create two asynchronous loaders. Compare sequential and concurrent timing, then test the handling when one loader rejects."
    ],
    [
      "Observe that synchronous JavaScript keeps other work waiting on the event loop. Keep heavy work out of frequently called request handlers.|Use a readable stream to consume large input in chunks and a writable stream to handle output at its own pace.|Use `pipeline` to coordinate backpressure and propagate errors. Test a failed read and an interrupted write.",
      "`await pipeline(createReadStream('input.txt'), createWriteStream('copy.txt'))` copies a file through streams without holding the whole file in memory.",
      "Copy a large local test file with `pipeline`. Check output size and verify that a missing input file rejects."
    ],
    [
      "Inspect the request method and URL. Create a small router that recognizes routes your service supports.|Choose a status code and content type before writing the response. Set consistent JSON error shapes.|When accepting a body, bound its size and validate its data. End the response on every branch.",
      "A `GET /health` handler can return `200` with `Content-Type: application/json` and `{ \"ok\": true }`. Unknown routes return `404`.",
      "Implement a two-route service and verify the JSON response, an unknown route and a method the service rejects."
    ],
    [
      "List your required settings and defaults before starting the application. Choose names that describe their purpose.|Convert environment variables to expected types and validate ranges. Stop startup with a field name when a required setting is missing.|Use local configuration for development and managed secrets for deployed systems. Keep credentials out of logs and source control.",
      "`const port = Number(process.env.PORT ?? 3000)` produces a number. Follow it with validation using `Number.isInteger(port)` and the allowed port range.",
      "Start the service with a valid port, a malformed port and a missing optional setting. Verify that the result is predictable in each case."
    ],
    [
      "Classify expected client mistakes separately from unexpected server failures. Keep response status and shape consistent.|Attach a request identifier to related logs. Record operation name, duration and an error category without logging credentials or request payloads.|Return a safe message to clients and retain diagnostic details in controlled server logs.",
      "A failed dependency can log `{ requestId, operation: 'loadNotes', error: 'TimeoutError' }`. The client gets a readable temporary failure message.",
      "Trigger a validation error and a dependency failure. Show which log fields and response codes differ, and verify that neither includes private data."
    ],
    [
      "Define a note as an ID and nonempty text. Use a small in-memory repository for the first development version.|Implement GET and POST handlers around that repository. Validate input before writing and reply with a stable JSON shape.|Add automated tests of valid and invalid writes, then replace the development repository with persistence behind the same interface.",
      "After `POST /notes` returns `201` with an ID, `GET /notes` should include that exact ID. Rejected input should leave the collection unchanged.",
      "Build the service and write tests for creation, listing and invalid note text. Verify behavior before integrating database storage."
    ],
    [
      "Write unit tests around pure validators and integration tests around a server listening on a temporary port.|Cover malformed input, failures and timeouts, then verify that tests clean up their server and connections.|Handle shutdown signals by stopping new requests and releasing resources after active work finishes. Apply a bounded shutdown policy.",
      "`import { test } from 'node:test'` and `import assert from 'node:assert/strict'` let a test check expected output without a third-party test framework.",
      "Add tests for a health route and a bad request, then close the listener and verify that the test process exits on its own."
    ]
  ],
  "express": [
    [
      "Create a Node.js project, install Express and import it using the project’s module convention.|Create an app and register a `GET /health` route before starting the listener.|Use an HTTP client to check the status and JSON body. Try an unknown route to observe the default behavior.",
      "`app.get('/health', (req, res) => res.json({ ok: true }))` handles GET requests to `/health`.",
      "Add a second route that returns application information and verify both routes without using a browser UI."
    ],
    [
      "Use `:id` for the required identity in a route pattern, and read optional controls from the query string.|Validate IDs and parse numeric query values. Return a clear error when a value is malformed.|Keep route handlers focused on choosing a response based on the validated input and result.",
      "For `/products/7?page=2`, `req.params.id` is `'7'` and `req.query.page` is `'2'`. Convert the page to a number after checking it.",
      "Implement `/products/:id` with a validated page parameter. Test a valid ID, an invalid page and an ID missing from the dataset."
    ],
    [
      "Put request-wide middleware early in the stack and route-specific middleware on the route that needs it.|A middleware should send a response or call `next()` to continue. Pass errors to the error handler when appropriate.|Place the error handler after ordinary routes. Verify the order by recording which middleware runs on each request.",
      "In `app.get('/profile', requireSession, showProfile)`, the profile handler runs only if `requireSession` continues the chain.",
      "Build two middleware functions that record their order, and a guard that stops the chain when no test session exists."
    ],
    [
      "Model endpoints around collections and resources. Choose methods based on the operation: GET to read and POST to create.|Use stable identifiers, consistent JSON structures and predictable status codes. Add ordering before applying pagination.|Write example requests for success, validation failure and absent records so clients can implement all outcomes.",
      "`POST /notes` can return `201` and the created record. `GET /notes/42` returns `404` if note 42 does not exist.",
      "Design a notes API with list, detail and create operations. Document the status and body for each route."
    ],
    [
      "Read HTTP fields and return HTTP responses in the controller. Keep business decisions in a service function.|Put database queries in a repository only when there is a useful boundary to reuse or test.|Test service behavior with a small substitute repository and test the controller with an actual request.",
      "A `createNote` controller passes validated text to a service. The service normalizes the title and calls `notes.insert`; the controller returns `201`.",
      "Extract one long route into controller and service code. Test the service without starting Express."
    ],
    [
      "Check type, length and allowed values when reading request input. Avoid accepting unexpected fields into the stored record.|For Express 5 async handlers, allow rejected promises to reach the error handler. Add a separate route for requests that match nothing.|Use one response format for known errors, and log unexpected exceptions while returning a generic server message.",
      "`app.use((err, req, res, next) => { if (res.headersSent) return next(err); res.status(500).json({ error: 'Request failed' }); })` shows the four-argument handler signature.",
      "Send an empty body, a bad ID and a request that triggers a simulated database error. Compare the status and response for all three."
    ],
    [
      "Open one database connection at service startup and share it across requests.|Define the schema, field constraints and indexes for the resource. Use a database unique index when a value must be globally unique.|Handle duplicate-key and validation failures in your service. Confirm that concurrent requests cannot create duplicate records.",
      "A unique index on `{ ownerId: 1, slug: 1 }` allows the same slug under different owners and enforces uniqueness within one owner.",
      "Build a small notes model with per-owner slugs. Send two concurrent create requests for the same owner and slug."
    ],
    [
      "Use a server-verified session to identify the caller. Keep identity checks separate from permission checks.|Scope reads and writes to the verified user or role. Prefer a query that includes the resource ID and owner ID together.|Write denial-path tests using two authorized users with different records, plus a signed-out request.",
      "`Note.findOne({ _id: req.params.id, ownerId: req.user.id })` scopes a read to its owner after the session is verified.",
      "Create two test accounts and one resource each. Verify that each can read its own record and cannot read the other's private record."
    ],
    [
      "Authenticate before processing uploads and set explicit file-size and count limits.|Validate the allowed file type and check the actual file signatures where applicable. Generate server-controlled storage names.|Serve private downloads through an authorization check. Treat uploaded filenames and metadata as untrusted display values.",
      "For a PDF-only upload, check the size and PDF signature before storing, then return a server-generated file ID to the authorized caller.",
      "Test an allowed PDF, an oversized file and an unauthorized download against a local upload endpoint."
    ],
    [
      "Make a test matrix for successful requests, malformed input, signed-out clients and authenticated clients without permission.|Use isolated fixtures and verify status, body and database side effects. Reset fixtures between cases.|Record request formats and error responses in your API documentation and keep the examples runnable against the current implementation.",
      "For `POST /notes`, document `201` for valid creation, `400` for malformed text and `401` for a missing session.",
      "Write three integration checks and update the endpoint documentation. Run the examples against your test server."
    ],
    [
      "Implement a feature slice from request validation to a scoped database write and response.|Add listing with a stable order and a predictable page size. Keep service and storage logic independently testable.|Exercise an authorized path and denial paths before changing the UI. Check duplicates and invalid payloads.",
      "A notes list sorted by `createdAt` and then `_id` has a deterministic order even when two notes share a timestamp.",
      "Build the service for two accounts. Demonstrate create, list, update and delete operations along with isolation between accounts."
    ]
  ],
  "mongo": [
    [
      "Start with the information one application screen needs. Represent related values that are read together as nested fields where appropriate.|Insert a sample BSON document and inspect its types, including identifiers, strings and dates.|Query the record by a nested field and compare its shape to what the screen expects.",
      "`db.courses.find({ 'author.name': 'Sam' })` matches documents with a nested `author.name` field.",
      "Create three course documents with an embedded author and tags array. Query one nested field and one tag."
    ],
    [
      "Use a local development instance or an Atlas test deployment. Keep its connection URI in protected configuration.|Connect Compass and inspect databases and collections. Use a small test collection to verify reads and writes.|For hosted databases, restrict network access and choose minimally privileged accounts. Verify that a fresh session uses the intended database.",
      "In a local shell, `use edunex_practice` selects the practice database. Insert a test document before expecting the database to appear in Compass.",
      "Create a practice database, add one course and view the same record in Compass and the shell."
    ],
    [
      "Choose a collection name that describes the kind of records it holds. Identify which fields should exist on every record.|Insert a document and inspect its `_id`. Use consistent field names and BSON date fields rather than mixing strings and dates.|List the invariants the database should enforce and define suitable indexes for unique data.",
      "A `users` collection can use a unique index on `email`. Two documents with the same email are then rejected regardless of which client writes them.",
      "Create a practice collection with a unique key and report what happens when you insert the same key twice."
    ],
    [
      "Insert a document and retain its identifier for subsequent reads and updates.|Read it with a precise filter. Update selected fields with `$set`, then inspect `matchedCount` and `modifiedCount`.|Delete using the same identifier. Verify that other fixture documents are still present.",
      "An update can report `matchedCount: 1` and `modifiedCount: 0` when the selected field already has the requested value.",
      "Insert three records. Update one field, repeat the update and delete only that record. Compare the returned counts at each step."
    ],
    [
      "Start with a selective equality filter and add one operator at a time. Use `$gte` and `$in` for common range and membership conditions.|Specify a projection to return only fields the caller needs. Exclude `_id` explicitly when appropriate.|Try boundary values and compare results with a hand-checked set of documents.",
      "`db.courses.find({ minutes: { $gte: 60 }, level: { $in: ['Intermediate', 'Advanced'] } }, { title: 1, _id: 0 })` returns only titles of matching courses.",
      "Create fixtures at 59, 60 and 61 minutes. Verify the inclusive boundary and check that private fields are absent from the projection."
    ],
    [
      "Write down your frequent reads and writes before choosing the document shape. Identify bounded and unbounded relationships.|Embed small, bounded details read with their parent. Reference independent data that changes frequently or grows without a practical bound.|Test the model with realistic data volume and check that common queries still use straightforward filters and projections.",
      "Embed a few course outcomes in a course document, but keep enrollment records in a separate collection since their count can grow independently.",
      "Model a catalog and justify which fields are embedded and which reference another document."
    ],
    [
      "Find a common query pattern and capture its execution statistics before adding an index.|Choose the compound index fields and order for the equality filter and requested sort. Measure the query again after adding it.|Compare keys examined, documents examined and returned rows. Keep the performance tradeoff for writes in mind.",
      "For a query filtering by `status` and sorting by descending `createdAt`, test `{ status: 1, createdAt: -1 }` alongside `explain('executionStats')`.",
      "Create a realistic fixture, run the query before and after the index, and record which execution statistics changed."
    ],
    [
      "Write a pipeline outcome in plain language, such as the number of active enrollments per course.|Use `$match` to select the documents you need, then `$group` to aggregate and `$project` to shape output.|Run stages incrementally and compare the final totals against individual test queries.",
      "`[{ $match: { status: 'active' } }, { $group: { _id: '$courseId', total: { $sum: 1 } } }]` groups active enrollments by course ID.",
      "Create a fixture with two courses and both active and revoked enrollments. Confirm that the final totals exclude revoked entries."
    ],
    [
      "Identify the relationship cardinality and whether the relationship carries fields such as status or enrollment date.|Use a join collection for many-to-many records and create a compound unique index for the two references.|Query the relationship collection first and fetch related documents only when the caller needs their details. Handle missing referenced records.",
      "`db.enrollments.createIndex({ userId: 1, courseId: 1 }, { unique: true })` enforces one relationship record for each user/course pair.",
      "Model enrollments for two learners and three courses. Test duplicate prevention and a listing by course."
    ],
    [
      "Define document fields and validation in Mongoose. Choose application checks for field rules and database indexes for cross-document uniqueness.|Validate on creates and enable `runValidators` on supported update operations where you want update validation.|Handle validation and duplicate-key failures separately so callers receive useful responses.",
      "`Model.updateOne(filter, { $set: fields }, { runValidators: true })` requests update validation. Test the exact operation because update validators only check affected paths.",
      "Write one create test and one update test for a field with a minimum value. Add a duplicate-key test for a uniqueness rule."
    ],
    [
      "Choose a backup method appropriate for your storage setup, then practice the restore in an isolated database.|Use a limited database account, restrict network reachability, and require encrypted connections in deployed environments.|Record recovery checks and alert on failures. Verify counts, representative queries and recovery time after a restore.",
      "For a local practice dataset, create an export or backup and restore into a separate test database. Compare the original and restored course counts.",
      "Write a recovery checklist and perform a test restore. Record what was verified and what data would still need recovery."
    ],
    [
      "Design collections for courses, users and enrollments around the queries the application needs.|Add unique constraints and indexes for public course search and enrollment lookups. Seed a small representative fixture.|Build an aggregation for completion and verify it by hand. Include duplicate enrollment and unpublished course cases in QA.",
      "A catalog query matches `{ status: 'published' }`. A completion pipeline groups active enrollments by course and counts completed records.",
      "Build the fixture, show public and admin query results side by side, and explain which constraints prevent inconsistent records."
    ]
  ]
};

const boundaries = { react: [5, 10], node: [4, 8], express: [3, 7], mongo: [4, 8] };

export function flagshipReading(track, index, introduction) {
  const [intermediate, advanced] = boundaries[track];
  const [instructions, example, practice] = readings[track][index];
  const steps = instructions.split('|').map((step, i) => (i + 1) + '. ' + step);
  const content = [introduction, '## Step by step', steps.join('\n'), '## Worked example', example, '## Try it', practice].join('\n\n');
  const level = index >= advanced ? 'Advanced' : index >= intermediate ? 'Intermediate' : 'Beginner';
  return { level, content, contentFormat: 'markdown' };
}
