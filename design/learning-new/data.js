// Dates, and a sample semester built around today
const pad = (n) => String(n).padStart(2, '0')
const iso = (d) => d.getFullYear() + '-' + pad(d.getMonth() + 1) + '-' + pad(d.getDate())
const day = (s) => { const [y, m, d] = s.split('-').map(Number); return new Date(y, m - 1, d) }
const add = (s, n) => { const d = day(s); d.setDate(d.getDate() + n); return iso(d) }
const gap = (a, b) => Math.round((day(b) - day(a)) / 864e5)
const wd = (s) => (day(s).getDay() + 6) % 7 // Monday is 0
const monday = (s) => add(s, -wd(s))
const today = () => iso(new Date())
const WD = ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun']
const TYPES = ['Learn', 'Practice', 'Project', 'Review', 'Task']
const COLS = [['backlog', 'Backlog'], ['todo', 'To do'], ['doing', 'Doing'], ['done', 'Done']]

// Two people using exactly the same screens: one works, one studies
const WHO = [['work', 'a working engineer'], ['study', 'a student']]
function sample(who = 'work') {
  const T = today(), M = monday(T), now = Date.now(), H = 36e5; let tn = 0
  // section title, then its lessons with how far each one is: 0 not started, 1 learnt, 2 practised, 3 confident
  const mods = (list) => list.map(([title, ...ls], m) => ({ title, links: [], topics: ls.map((x, i) => ({ id: 't' + ++tn, name: x.slice(0, -1), s: +x.slice(-1), at: add(T, -(30 - m * 6 - i)) })) }))
  const topic = (id, code, name, goal, seq, list, status = 'now', why = '') => ({ id, code, name, goal, seq, status, why, mods: mods(list) })
  const W = who === 'work'
  const dsa = (goal) => topic('dsa', 'DSA', 'Data structures', goal, 4, [['Arrays', 'Two pointers3', 'Prefix sums3', 'Binary search2'], ['Linked lists', 'Reversal3', 'Fast and slow2', 'Merging2'], ['Trees', 'Traversals2', 'Search trees1', 'Lowest ancestor1'], ['Graphs', 'BFS and DFS1', 'Topological sort0', 'Shortest path0']])
  const subs = W ? [
    topic('aws', 'AWS', 'AWS Solutions Architect', 240, 6, [['Access', 'Users and roles3', 'Policies3', 'Organisations2'], ['Networking', 'VPC and subnets2', 'Security groups2', 'Load balancers2', 'Route 531'], ['Compute', 'EC22', 'Auto scaling1', 'Lambda1', 'Containers0'], ['Storage', 'S3 classes2', 'EBS and EFS1', 'Backups0'], ['Databases', 'RDS1', 'DynamoDB0', 'Caching0']], 'now', 'Move into a cloud role'),
    topic('sd', 'SD', 'System design', 180, 5, [['Basics', 'Scaling up and out3', 'Caching2', 'Load balancing2'], ['Data', 'Replication2', 'Sharding1', 'Consistency1'], ['Messaging', 'Queues1', 'Event streams0'], ['Case studies', 'URL shortener1', 'Chat app0', 'News feed0']], 'now', 'Interviews'),
    dsa(120),
    topic('rs', 'RUST', 'Rust', 120, 3, [['Language', 'Types and structs3', 'Ownership2', 'Borrowing2', 'Lifetimes1'], ['Tools', 'Cargo3', 'Testing1'], ['Command line app', 'Reading arguments1', 'Error handling0', 'Release build0']], 'now', 'For fun'),
    topic('ml', 'ML', 'Machine learning', 0, 0, [['Maths', 'Linear algebra0', 'Probability0'], ['Models', 'Regression0', 'Trees0']], 'later'),
  ] : [
    topic('os', 'OS', 'Operating systems', 240, 6, [['Processes', 'Process states3', 'System calls3', 'Threads3'], ['Scheduling', 'CPU scheduling3', 'Semaphores2', 'Monitors2'], ['Memory', 'Paging2', 'Segmentation1', 'Page replacement0', 'Thrashing0'], ['Deadlocks', "Banker's algorithm1", 'Detection0', 'Prevention0'], ['File systems', 'File allocation0', 'Disk scheduling0']]),
    topic('db', 'DB', 'Databases', 180, 5, [['SQL', 'Joins3', 'Nested queries2', 'Views2', 'Aggregation3'], ['Normal forms', 'Dependencies2', '1NF to 3NF2', 'BCNF1'], ['Transactions', 'ACID1', 'Serializability0', 'Locking0'], ['Storage', 'Indexes1', 'B+ trees0']]),
    dsa(120),
    topic('web', 'WEB', 'Web development', 120, 3, [['Pages', 'HTML3', 'CSS layout2', 'Forms2'], ['JavaScript', 'Functions2', 'Promises1', 'Fetch1'], ['Portfolio site', 'Design1', 'Build0', 'Put it online0']], 'now', 'Own project'),
    topic('ai', 'AI', 'Machine learning', 0, 0, [['Maths', 'Linear algebra0', 'Probability0'], ['Models', 'Regression0', 'Trees0']], 'later'),
  ]
  const [A, B, , C] = subs.map((s) => s.id)
  const tid = (n) => { for (const s of subs) for (const m of s.mods) for (const t of m.topics) if (t.name === n) return t.id; return '' }
  const k = (sub, n, type, title, status, due, o = {}) => ({ id: sub + n, sub, n, type, title, status, due: due === null ? '' : add(T, due), note: '', ask: '', who: '', list: [], plan: null, topic: '', moved: now - 26 * H, ...o })
  const steps = (...l) => l.map((x) => ({ t: x.slice(1), d: x[0] === '+' }))
  const tickets = W ? [
    k(A, 5, 'Learn', 'Auto scaling: policies and warm pools', 'doing', 3, { topic: tid('Auto scaling'), moved: now - 3 * H, plan: { date: T, at: 1170, len: 60 } }),
    k(C, 3, 'Project', 'File search tool in Rust', 'doing', null, { moved: now - 26 * H, list: steps('+Read the folder', '+Match the text', '-Handle errors', '-Write the readme'), plan: { date: T, at: 1260, len: 45 } }),
    k(B, 5, 'Learn', 'When to shard a database', 'backlog', 6, { topic: tid('Sharding'), ask: 'How do you pick a shard key when most reads are by date but writes are by user?', who: 'A colleague' }),
    k(A, 6, 'Practice', 'Practice test 2, 65 questions', 'todo', 2, { list: steps('+Book two quiet hours', '-Take the test', '-Go over the wrong answers') }),
    k(A, 4, 'Practice', 'Build a VPC with two subnets', 'todo', 5, { topic: tid('VPC and subnets') }),
    k(B, 4, 'Practice', 'Draw the chat app design', 'todo', 9, { topic: tid('Chat app') }),
    k('dsa', 4, 'Practice', 'Topological sort, 4 problems', 'todo', null, { topic: tid('Topological sort') }),
    k(A, 3, 'Review', 'Go over policies again', 'done', -1, { moved: now - 28 * H }),
    k('dsa', 3, 'Practice', 'Search tree insert and delete', 'done', null, { moved: now - 50 * H }),
    k(C, 2, 'Learn', 'Ownership chapter', 'done', null, { moved: now - 74 * H }),
  ] : [
    k(A, 5, 'Learn', 'Page replacement: FIFO, LRU, optimal', 'doing', 3, { topic: tid('Page replacement'), moved: now - 3 * H, plan: { date: T, at: 1140, len: 60 } }),
    k(B, 5, 'Task', 'Assignment 3: normalise the library schema', 'doing', 1, { list: steps('+List the dependencies', '+Reach 3NF', '-Check for BCNF', '-Write it up and submit'), plan: { date: T, at: 1230, len: 45 } }),
    k(B, 4, 'Practice', 'Serializability questions', 'backlog', 6, { topic: tid('Serializability'), ask: 'Why is this schedule view serializable but not conflict serializable?', who: 'A teacher or mentor' }),
    k(A, 6, 'Task', "Lab record: Banker's algorithm", 'todo', 2, { list: steps('+Run the program', '-Paste the output', '-Get it signed') }),
    k('dsa', 4, 'Practice', 'Topological sort, 4 problems', 'todo', null, { topic: tid('Topological sort') }),
    k(C, 3, 'Project', 'Portfolio: build the home page', 'todo', 8, { topic: tid('Build') }),
    k(A, 4, 'Task', 'Assignment 2: scheduling comparison', 'done', -3, { moved: now - 74 * H }),
    k('dsa', 3, 'Practice', 'Search tree insert and delete', 'done', null, { moved: now - 50 * H }),
  ]
  // days are weekdays, 0 is Monday; times are minutes from midnight
  const b = (id, name, kind, days, at, end) => ({ id, name, kind, days, at, len: end - at })
  const busy = W ? [b('b1', 'Work', 'Work', [0, 1, 2, 3, 4], 570, 1110), b('b2', 'Gym', 'Personal', [0, 2, 4], 1110, 1170), b('b3', 'Football', 'Personal', [6], 480, 600)]
    : [b('b1', 'Classes', 'College', [0, 1, 2, 3, 4], 540, 780), b('b2', 'Lab', 'College', [0, 2, 3], 840, 960), b('b3', 'Tuition', 'Work', [1, 4], 1020, 1110), b('b4', 'Classes', 'College', [5], 540, 660)]
  const e = (sub, n, name, m, at = null) => ({ id: 'e' + sub, sub, name, date: add(T, n), at, mods: m })
  const targets = W ? [e(A, 11, 'AWS certificate', [0, 1, 2, 3, 4], 600), e(B, 17, 'Interview', [0, 1, 3], 900), e(C, 24, 'Share the search tool', [2])] : [e(A, 6, 'Mid-term exam', [2, 3], 600), e(B, 8, 'Mid-term exam', [1, 2], 600), e(C, 20, 'Portfolio online', [2])]
  return upgrade({ v: 2, who, look: '', cap: W ? 120 : 180, subs, tickets, busy, off: {}, targets, timer: null,
    logs: [{ d: add(M, -3), m: 60, sub: 'dsa' }, { d: M, m: 55, sub: A }, ...(wd(T) > 0 ? [{ d: add(M, 1), m: 70, sub: B }] : []), ...(wd(T) > 1 ? [{ d: T, m: 35, sub: A }] : [])] }, W ? 'Certificate push' : 'Mid-term prep')
}
/** Gives older saved data a sprint: open and finished work goes into it, and Stuck becomes the backlog */
function upgrade(d, name = 'Sprint 1') {
  if (d.sprints) return d
  const from = monday(today()); d.tickets.forEach((k) => { if (k.status === 'stuck') k.status = 'backlog'; k.sprint = k.status === 'backlog' ? '' : 's1' })
  d.sprints = [{ id: 's1', name, goal: '', from, to: add(from, 13), topics: [...new Set(d.tickets.filter((k) => k.sprint).map((k) => k.sub))], state: 'active' }]
  return d
}
// What each sample lesson is about; the learner writes their own for the rest
const ABOUT = {
  'Users and roles': 'Who can sign in, and what a service may do for them', Policies: 'Rules that allow or deny each action', Organisations: 'Several accounts under one bill and one set of rules',
  'VPC and subnets': 'Your own private network, split into public and private parts', 'Security groups': 'Which traffic may reach each server', 'Load balancers': 'Share visitors between several servers', 'Route 53': 'Domain names and where they point',
  EC2: 'Virtual servers: sizes, prices and when to pick them', 'Auto scaling': 'Add and remove servers as traffic changes', Lambda: 'Run code without looking after a server', Containers: 'Pack an app so it runs the same everywhere',
  'S3 classes': 'Cheaper storage for files you rarely open', 'EBS and EFS': 'Disks for one server, or shared by many', Backups: 'Copies, how long to keep them, and restoring', RDS: 'Managed SQL databases and standby copies', DynamoDB: 'Key and value tables, and choosing the key', Caching: 'Keep popular answers close so reads are fast',
  'Scaling up and out': 'A bigger machine against more machines', 'Load balancing': 'Ways to spread requests, and health checks', Replication: 'Copies of the data: leaders, followers and delay', Sharding: 'Split one big database by a key', Consistency: 'When every reader sees the newest write', Queues: 'Hand slow work to a background worker', 'Event streams': 'A log many services can read at their own pace', 'URL shortener': 'Short codes, redirects and heavy reads', 'Chat app': 'Live connections, message order and offline users', 'News feed': 'Build the feed on write or on read',
  'Two pointers': 'Walk an array from both ends', 'Prefix sums': 'Answer range totals in one step', 'Binary search': 'Halve a sorted range each time', Reversal: 'Turn the links around in place', 'Fast and slow': 'Find a loop or the middle', Merging: 'Join two sorted lists', Traversals: 'In, pre, post and level order', 'Search trees': 'Insert, delete and look up in order', 'Lowest ancestor': 'The closest shared parent of two nodes', 'BFS and DFS': 'Visit level by level, or go deep first', 'Topological sort': 'Put tasks in order when some depend on others', 'Shortest path': 'Dijkstra, and when it fails',
  'Types and structs': 'Shape your data and give it methods', Ownership: 'Who holds a value and when it is freed', Borrowing: 'Use a value without taking it', Lifetimes: 'How long a borrowed value stays valid', Cargo: 'Build, run and add packages', Testing: 'Unit tests beside the code', 'Reading arguments': 'Take a word and a folder from the command line', 'Error handling': 'Result, Option and clear messages', 'Release build': 'A small fast file to share',
  'Process states': 'New, ready, running, waiting and ended', 'System calls': 'How a program asks the system for something', Threads: 'Several paths of work inside one process', 'CPU scheduling': 'Who runs next: FCFS, SJF, round robin', Semaphores: 'Let only so many in at a time', Monitors: 'Locks and waiting wrapped in one unit', Paging: 'Split memory into fixed pages and map them', Segmentation: 'Split memory by meaning: code, stack, data', 'Page replacement': 'Which page to throw out when memory is full', Thrashing: 'When swapping pages takes all the time', "Banker's algorithm": 'Check that a safe order exists before giving resources', Detection: 'Spot a deadlock and recover from it', Prevention: 'Break one of the four conditions', 'File allocation': 'Contiguous, linked and indexed files', 'Disk scheduling': 'Order the disk requests to move less',
  Joins: 'Bring rows from two tables together', 'Nested queries': 'A query inside another query', Views: 'A saved query you use like a table', Aggregation: 'Count, sum and group rows', Dependencies: 'Which columns decide the others', '1NF to 3NF': 'Remove repeats step by step', BCNF: 'A stricter 3NF for awkward keys', ACID: 'The four promises of a transaction', Serializability: 'Mixed transactions that act as if run one by one', Locking: 'Shared and exclusive locks, in two phases', Indexes: 'Find rows without reading the whole table', 'B+ trees': 'The tree behind most indexes',
  HTML: 'The structure of a page', 'CSS layout': 'Flexbox and grid', Forms: 'Inputs, labels and checking what people type', Functions: 'Arguments, return values and closures', Promises: 'Wait for slow work without blocking', Fetch: 'Get data from a server', Design: 'Sketch the pages and choose the colours', Build: 'Turn the sketch into working pages', 'Put it online': 'Hosting and your own domain',
}
