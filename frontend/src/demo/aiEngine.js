/* Demo AI engine: runs in the browser with no API key.
   1. Question generator: picks real MCQs (with answer and explanation) for a subject/topic and difficulty
      from a built-in library; unknown topics get clearly marked template drafts for faculty to finish.
   2. Interview agent: interview tracks with questions at three levels, an answer scorer based on the key points
      an interviewer listens for, and adaptive difficulty (a strong answer gets a harder next question).
   Swap these functions for real AI calls later; the pages only use the exported functions. */

/* ---------------- Question library ---------------- */
const mcq = (topic, difficulty, prompt, options, answer, explanation) => ({ topic, difficulty, prompt, options, answer, explanation });

const LIBRARY = {
  java: { label: 'Java', aliases: ['java', 'oops in java', 'core java', 'jvm', 'collections'], items: [
    mcq('Basics', 'easy', 'Which of these is NOT a primitive type in Java?', ['int', 'boolean', 'String', 'char'], 2, 'String is a class in java.lang; the eight primitives are byte, short, int, long, float, double, char and boolean.'),
    mcq('Basics', 'easy', 'What is the default value of an int field in a Java class?', ['null', '0', '-1', 'Garbage value'], 1, 'Instance and static fields of numeric primitive types default to 0. Local variables have no default and must be initialised.'),
    mcq('OOP', 'easy', 'Which keyword is used to inherit a class in Java?', ['implements', 'extends', 'inherits', 'super'], 1, 'A class extends one superclass; it implements interfaces.'),
    mcq('OOP', 'medium', 'Which statement about method overloading is correct?', ['Methods must have different return types only', 'Methods must have different parameter lists', 'It needs inheritance', 'It is resolved at runtime'], 1, 'Overloading is compile-time polymorphism: same name, different parameter lists. A different return type alone is not enough.'),
    mcq('Strings', 'medium', 'Why are String objects immutable in Java?', ['To save memory only', 'For security, caching (string pool) and thread safety', 'Because char arrays cannot change', 'Because String is final only'], 1, 'Immutability lets the JVM share literals in the string pool, makes Strings safe as keys and in multithreaded code, and protects values such as file paths.'),
    mcq('Collections', 'medium', 'Which collection does NOT allow duplicate elements?', ['ArrayList', 'LinkedList', 'HashSet', 'Vector'], 2, 'Set implementations such as HashSet store unique elements, using equals() and hashCode().'),
    mcq('Collections', 'hard', 'What happens when two keys have the same hashCode in a HashMap (Java 8+)?', ['The second key overwrites the first', 'They are stored in the same bucket as a list, turned into a tree when the bucket grows large', 'An exception is thrown', 'The map resizes immediately'], 1, 'Colliding keys share a bucket; equals() tells them apart. From Java 8 a bucket with 8+ entries becomes a red-black tree for O(log n) lookups.'),
    mcq('Exceptions', 'medium', 'Which of these is a checked exception?', ['NullPointerException', 'ArithmeticException', 'IOException', 'ArrayIndexOutOfBoundsException'], 2, 'Checked exceptions (IOException, SQLException…) must be caught or declared; RuntimeException subclasses are unchecked.'),
    mcq('JVM', 'hard', 'Which memory area stores objects created with new?', ['Stack', 'Heap', 'Method area', 'PC register'], 1, 'Objects live on the heap and are garbage-collected; the stack holds frames with local variables and references.'),
    mcq('Multithreading', 'hard', 'What does the volatile keyword guarantee?', ['Atomicity of compound operations', 'Visibility of the latest value across threads', 'Mutual exclusion', 'That the variable is never cached in the heap'], 1, 'volatile guarantees visibility and ordering, not atomicity: count++ on a volatile int is still not thread-safe.'),
  ] },
  c: { label: 'C', aliases: ['c programming', 'c language', 'pointers', ' c '], items: [
    mcq('Basics', 'easy', 'Which format specifier prints an int in C?', ['%f', '%d', '%c', '%s'], 1, '%d prints a signed decimal integer; %f is for float/double, %c for char, %s for strings.'),
    mcq('Basics', 'easy', 'What is the size of char in C?', ['1 byte', '2 bytes', '4 bytes', 'Depends on the compiler, at least 2 bytes'], 0, 'sizeof(char) is always 1 byte by definition of the C standard.'),
    mcq('Pointers', 'medium', 'If int a = 5; int *p = &a; what does *p give?', ['The address of a', '5', 'The address of p', 'Undefined'], 1, '*p dereferences the pointer and reads the value stored at the address of a, which is 5.'),
    mcq('Arrays', 'medium', 'For int arr[5]; what is arr equivalent to?', ['&arr[0]', '&arr[5]', 'arr[0]', '*arr[0]'], 0, 'An array name decays to a pointer to its first element, so arr equals &arr[0].'),
    mcq('Memory', 'hard', 'What happens if memory from malloc() is never freed?', ['It is freed automatically when the function returns', 'A memory leak', 'A compile-time error', 'The pointer becomes NULL'], 1, 'Heap memory stays allocated until free() is called; losing the pointer without freeing it leaks memory.'),
    mcq('Storage classes', 'hard', 'A static local variable in a C function…', ['is re-initialised on every call', 'keeps its value between calls', 'is visible to other files', 'is stored on the stack'], 1, 'Static locals are initialised once and live for the whole program, so they keep their value between calls.'),
  ] },
  cpp: { label: 'C++', aliases: ['c++', 'cpp', 'stl'], items: [
    mcq('OOP', 'easy', 'Which keyword creates an object on the heap in C++?', ['malloc', 'new', 'alloc', 'create'], 1, 'new allocates memory and calls the constructor; it must be paired with delete.'),
    mcq('OOP', 'medium', 'What makes a C++ function virtual?', ['It is declared static', 'The virtual keyword in the base class', 'It is inline', 'It is a friend function'], 1, 'Declaring the function virtual in the base class enables runtime polymorphism through base pointers or references.'),
    mcq('OOP', 'medium', 'When is a copy constructor called?', ['When an object is created from another object of the same class', 'When an object is deleted', 'When a static member is read', 'Only when = is used on existing objects'], 0, 'It runs when a new object is initialised from an existing one, e.g. passing or returning by value.'),
    mcq('STL', 'medium', 'Which STL container keeps elements sorted and unique?', ['vector', 'list', 'set', 'deque'], 2, 'std::set stores unique keys in sorted order (usually as a red-black tree).'),
    mcq('Memory', 'hard', 'What does std::unique_ptr guarantee?', ['Shared ownership with a reference count', 'Single ownership; the object is deleted when the pointer goes out of scope', 'No heap allocation', 'Thread-safe access'], 1, 'unique_ptr owns its object exclusively and deletes it automatically; it can be moved but not copied.'),
  ] },
  python: { label: 'Python', aliases: ['python', 'py', 'pandas', 'django'], items: [
    mcq('Basics', 'easy', 'Which of these Python types is immutable?', ['list', 'dict', 'set', 'tuple'], 3, 'Tuples (and str, int, frozenset) cannot be changed after creation; lists, dicts and sets can.'),
    mcq('Basics', 'easy', 'What does len("Agnes") return?', ['4', '5', '6', 'Error'], 1, 'len() counts characters: A-g-n-e-s is 5.'),
    mcq('Functions', 'medium', 'What is printed? def f(x=[]): x.append(1); return x — then print(f(), f())', ['[1] [1]', '[1, 1] [1, 1]', '[1] [1, 1]', 'Error'], 1, 'Default arguments are evaluated once; both calls share and return the same list, which holds [1, 1] when printed.'),
    mcq('Data structures', 'medium', 'What is the average time complexity of looking up a key in a dict?', ['O(1)', 'O(log n)', 'O(n)', 'O(n log n)'], 0, 'dicts are hash tables, so lookups are O(1) on average.'),
    mcq('OOP', 'medium', 'What is the purpose of __init__ in a Python class?', ['It deletes the object', 'It initialises a new object’s attributes', 'It makes the class abstract', 'It is called when the module loads'], 1, '__init__ runs after the object is created to set up its state.'),
    mcq('Advanced', 'hard', 'What does a generator function use to produce values lazily?', ['return', 'yield', 'lambda', 'async'], 1, 'yield pauses the function and hands back one value at a time, saving memory for large sequences.'),
    mcq('Advanced', 'hard', 'Why does the GIL limit CPU-bound threads in CPython?', ['Threads cannot share memory', 'Only one thread executes Python bytecode at a time', 'Threads are run as processes', 'It disables the garbage collector'], 1, 'The Global Interpreter Lock lets one thread run bytecode at a time; use multiprocessing for CPU-bound work.'),
  ] },
  dbms: { label: 'DBMS & SQL', aliases: ['dbms', 'sql', 'database', 'normalization', 'normalisation', 'mysql', 'rdbms', 'joins'], items: [
    mcq('SQL', 'easy', 'Which SQL clause filters groups after GROUP BY?', ['WHERE', 'HAVING', 'ORDER BY', 'LIMIT'], 1, 'WHERE filters rows before grouping; HAVING filters the grouped results.'),
    mcq('Keys', 'easy', 'A primary key column can contain…', ['Duplicate values', 'NULL values', 'Only unique, non-NULL values', 'Only numbers'], 2, 'A primary key uniquely identifies each row, so it must be unique and NOT NULL.'),
    mcq('Joins', 'medium', 'Which join returns all rows from the left table and matching rows from the right?', ['INNER JOIN', 'LEFT JOIN', 'RIGHT JOIN', 'CROSS JOIN'], 1, 'LEFT (OUTER) JOIN keeps every left row and fills NULLs where the right table has no match.'),
    mcq('Normalization', 'medium', 'A table is in 2NF when it is in 1NF and…', ['has no transitive dependencies', 'has no partial dependency on a composite key', 'has only one candidate key', 'has no NULLs'], 1, '2NF removes partial dependencies (non-key columns depending on part of a composite key); 3NF removes transitive ones.'),
    mcq('Transactions', 'medium', 'What does the "I" in ACID stand for?', ['Integrity', 'Isolation', 'Indexing', 'Independence'], 1, 'Atomicity, Consistency, Isolation, Durability. Isolation keeps concurrent transactions from seeing each other’s partial work.'),
    mcq('Indexing', 'hard', 'When can an index slow a database down?', ['On SELECT with WHERE', 'On heavy INSERT/UPDATE workloads', 'On ORDER BY', 'Never'], 1, 'Every write must also update the indexes, so too many indexes slow inserts and updates.'),
    mcq('SQL', 'hard', 'Which query finds the second highest salary?', ['SELECT MAX(salary) FROM emp', 'SELECT MAX(salary) FROM emp WHERE salary < (SELECT MAX(salary) FROM emp)', 'SELECT salary FROM emp ORDER BY salary LIMIT 2', 'SELECT MIN(salary) FROM emp'], 1, 'The subquery finds the top salary; the outer MAX takes the highest below it.'),
  ] },
  os: { label: 'Operating Systems', aliases: ['os', 'operating system', 'operating systems', 'process', 'deadlock', 'scheduling', 'memory management'], items: [
    mcq('Processes', 'easy', 'What is the main difference between a process and a thread?', ['Threads have separate memory', 'Threads of a process share its memory', 'Processes are lighter', 'There is no difference'], 1, 'Threads share the process’s address space and resources, which makes them cheaper to create and switch.'),
    mcq('Scheduling', 'easy', 'Which scheduling algorithm can cause starvation?', ['Round Robin', 'FCFS', 'Shortest Job First', 'All of these equally'], 2, 'SJF keeps picking short jobs, so a long job can wait forever unless ageing is used.'),
    mcq('Deadlock', 'medium', 'Which is NOT one of the four Coffman conditions for deadlock?', ['Mutual exclusion', 'Hold and wait', 'Preemption', 'Circular wait'], 2, 'The conditions are mutual exclusion, hold and wait, NO preemption and circular wait.'),
    mcq('Memory', 'medium', 'What causes thrashing?', ['Too few processes', 'Too much time spent paging instead of executing', 'A full hard disk', 'Too many CPU cores'], 1, 'When working sets do not fit in RAM, the system pages constantly and useful work collapses.'),
    mcq('Memory', 'hard', 'What does a TLB speed up?', ['Disk reads', 'Virtual-to-physical address translation', 'Context switching', 'Interrupt handling'], 1, 'The Translation Lookaside Buffer caches recent page-table entries.'),
    mcq('Synchronization', 'hard', 'A binary semaphore is closest to…', ['A counting queue', 'A mutex lock', 'A monitor', 'A pipe'], 1, 'With values 0/1 it allows one holder at a time, like a mutex (though without ownership).'),
  ] },
  cn: { label: 'Computer Networks', aliases: ['cn', 'networks', 'networking', 'computer networks', 'tcp', 'osi', 'http'], items: [
    mcq('OSI', 'easy', 'Which OSI layer handles routing between networks?', ['Data link', 'Network', 'Transport', 'Session'], 1, 'The network layer (IP) decides paths between networks.'),
    mcq('Protocols', 'easy', 'Which protocol resolves domain names to IP addresses?', ['DHCP', 'DNS', 'ARP', 'FTP'], 1, 'DNS maps names like agnes.edu to IP addresses.'),
    mcq('TCP/UDP', 'medium', 'Why is UDP preferred for live video calls?', ['It guarantees delivery', 'It has lower latency with no retransmission waits', 'It encrypts data', 'It uses less bandwidth for headers only'], 1, 'Late packets are useless in live media; UDP avoids TCP’s retransmission and ordering delays.'),
    mcq('TCP/UDP', 'medium', 'How many steps are in the TCP connection handshake?', ['2', '3', '4', '5'], 1, 'SYN, SYN-ACK, ACK.'),
    mcq('HTTP', 'hard', 'What does an HTTP 304 response mean?', ['Moved permanently', 'Not modified; use the cached copy', 'Forbidden', 'Server error'], 1, '304 tells the client its cached version is still valid.'),
  ] },
  dsa: { label: 'Data Structures & Algorithms', aliases: ['dsa', 'data structures', 'algorithms', 'arrays', 'linked list', 'trees', 'sorting', 'graphs', 'stack', 'queue'], items: [
    mcq('Stacks & queues', 'easy', 'Which data structure follows LIFO order?', ['Queue', 'Stack', 'Heap', 'Graph'], 1, 'Last In, First Out: the last pushed item is popped first.'),
    mcq('Searching', 'easy', 'Binary search needs the array to be…', ['Unsorted', 'Sorted', 'Of even length', 'Stored in a linked list'], 1, 'It halves a sorted range each step, giving O(log n).'),
    mcq('Sorting', 'medium', 'Which sort has O(n log n) worst-case time?', ['Quick sort', 'Merge sort', 'Bubble sort', 'Insertion sort'], 1, 'Merge sort is always O(n log n); quick sort degrades to O(n²) on bad pivots.'),
    mcq('Linked lists', 'medium', 'How do you detect a cycle in a linked list in O(1) space?', ['Use a hash set', 'Slow and fast pointers (Floyd)', 'Sort the list', 'Reverse the list twice'], 1, 'If a fast pointer (2 steps) ever meets the slow one (1 step), there is a cycle.'),
    mcq('Trees', 'medium', 'Inorder traversal of a binary search tree gives…', ['Random order', 'Sorted order', 'Level order', 'Reverse insertion order'], 1, 'Left, root, right visits BST keys in ascending order.'),
    mcq('Graphs', 'hard', 'Which algorithm finds shortest paths with non-negative edge weights?', ['DFS', 'Dijkstra', 'Kruskal', 'Topological sort'], 1, 'Dijkstra greedily settles the nearest unvisited node using a priority queue.'),
    mcq('Dynamic programming', 'hard', 'Dynamic programming applies when a problem has…', ['Only greedy choices', 'Overlapping subproblems and optimal substructure', 'No recursion', 'Sorted input'], 1, 'DP stores answers to repeated subproblems and builds the optimum from optimal sub-answers.'),
  ] },
  aptitude: { label: 'Aptitude', aliases: ['aptitude', 'quant', 'quantitative', 'percentages', 'profit', 'time and work', 'reasoning', 'logical'], items: [
    mcq('Percentages', 'easy', 'What is 15% of 240?', ['32', '36', '38', '40'], 1, '10% is 24 and 5% is 12, so 15% is 36.'),
    mcq('Profit & loss', 'easy', 'An item costs ₹200 and sells for ₹250. What is the profit %?', ['20%', '25%', '30%', '50%'], 1, 'Profit 50 on cost 200 is 25%.'),
    mcq('Time & work', 'medium', 'A finishes a job in 10 days, B in 15. Together they take…', ['5 days', '6 days', '8 days', '12.5 days'], 1, 'Rates 1/10 + 1/15 = 1/6 of the job per day, so 6 days.'),
    mcq('Speed & distance', 'medium', 'A train 150 m long passes a pole in 10 s. Its speed is…', ['45 km/h', '54 km/h', '60 km/h', '15 km/h'], 1, '150/10 = 15 m/s; × 18/5 = 54 km/h.'),
    mcq('Averages', 'medium', 'The average of 5 numbers is 20. If one number, 40, is removed, the new average is…', ['15', '16', '18', '20'], 0, 'Total 100 − 40 = 60 across 4 numbers is 15.'),
    mcq('Reasoning', 'hard', 'Find the next number: 2, 6, 12, 20, 30, ?', ['40', '42', '44', '36'], 1, 'Differences grow 4, 6, 8, 10, 12, so 30 + 12 = 42 (or n × (n+1)).'),
    mcq('Probability', 'hard', 'Two dice are thrown. Probability the sum is 7?', ['1/6', '1/9', '1/12', '5/36'], 0, '6 favourable outcomes of 36 is 1/6.'),
  ] },
  web: { label: 'Web Technologies', aliases: ['web', 'html', 'css', 'javascript', 'js', 'react', 'web technologies', 'frontend'], items: [
    mcq('HTML', 'easy', 'Which HTML element is best for the main navigation links?', ['<div>', '<nav>', '<section>', '<aside>'], 1, '<nav> marks primary navigation for browsers and screen readers.'),
    mcq('CSS', 'easy', 'Which CSS property makes a flex container?', ['display: block', 'display: flex', 'position: flex', 'float: flex'], 1, 'display: flex turns the element into a flex container.'),
    mcq('JavaScript', 'medium', 'What does === check that == does not?', ['Value only', 'Type as well as value', 'Reference only', 'Nothing; they are the same'], 1, '=== is strict equality with no type coercion: 1 === "1" is false.'),
    mcq('JavaScript', 'medium', 'What is a closure?', ['A function bundled with the variables of the scope it was created in', 'A way to close the browser', 'A sealed object', 'An ended promise'], 0, 'Inner functions keep access to outer variables even after the outer function returns.'),
    mcq('React', 'hard', 'Why should list items in React have a stable key?', ['For CSS styling', 'So React can match items between renders and update them correctly', 'To make them sortable', 'Keys are optional and unused'], 1, 'Keys let React tell which items were added, removed or moved; index keys break when the list reorders.'),
  ] },
};

const norm = (s) => String(s || '').toLowerCase().trim();
/* Library questions as question-bank rows (used to add C and C++ practice questions to existing data) */
export function libraryQuestions(keys) {
  return keys.flatMap((k) => LIBRARY[k].items.map((q) => ({ subject: LIBRARY[k].label, topic: q.topic, difficulty: q.difficulty, skill: 'Programming', question_type: 'mcq', prompt: q.prompt, options: q.options, answer: [q.answer], explanation: q.explanation, marks: q.difficulty === 'hard' ? 2 : 1, status: 'approved', source: 'manual', visibility: 'shared', version: 1 })));
}
export function matchSubject(subject, topic) {
  const text = ` ${norm(subject)} ${norm(topic)} `;
  let best = null; let bestLen = 0;
  for (const [key, s] of Object.entries(LIBRARY)) {
    for (const a of s.aliases) if (text.includes(a) && a.length > bestLen) { best = key; bestLen = a.length; }
  }
  return best;
}
export const SUBJECTS = Object.entries(LIBRARY).map(([key, s]) => ({ key, label: s.label, topics: [...new Set(s.items.map((q) => q.topic))] }));

const shuffle = (arr) => { const a = [...arr]; for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; };

/* Returns `count` questions for the subject/topic at the difficulty ('easy' | 'medium' | 'hard' | 'mixed').
   Options are shuffled (answer index updated); `avoid` holds prompts already in the bank so repeats come last. */
export function generateMcqs({ subject, topic, difficulty = 'mixed', count = 3, avoid = [] }) {
  const key = matchSubject(subject, topic);
  if (!key) {
    return Array.from({ length: count }, (_, i) => ({
      topic: topic || subject, difficulty: difficulty === 'mixed' ? 'medium' : difficulty, matched: false,
      prompt: `${topic || subject}: write question ${i + 1} here (the AI had no material on this topic)`, options: ['Option A', 'Option B', 'Option C', 'Option D'], answer: [0],
      explanation: 'Template draft: fill in the question, options and answer before approving.',
    }));
  }
  const lib = LIBRARY[key].items;
  const t = norm(topic);
  const score = (q) => (difficulty === 'mixed' || q.difficulty === difficulty ? 2 : 0) + (t && norm(q.topic).includes(t) ? 1 : 0) - (avoid.includes(q.prompt) ? 5 : 0);
  const pool = shuffle(lib).sort((a, b) => score(b) - score(a)).slice(0, count);
  return pool.map((q) => {
    const order = shuffle(q.options.map((o, i) => i));
    return { topic: q.topic, difficulty: q.difficulty, matched: true, subjectLabel: LIBRARY[key].label, prompt: q.prompt, options: order.map((i) => q.options[i]), answer: [order.indexOf(q.answer)], explanation: q.explanation };
  });
}

/* ---------------- Interview agent ---------------- */
/* Each key point is a list of words/phrases; saying any of them counts the point as covered. */
const iq = (level, q, points, ideal) => ({ level, q, points, ideal });
const pt = (label, ...words) => ({ label, words });

export const TRACKS = {
  hr: { label: 'HR & Behavioural', icon: 'hr', blurb: 'Self-introduction, strengths, teamwork and goals', questions: [
    iq(1, 'Tell me about yourself.', [pt('your education', 'b.tech', 'btech', 'degree', 'studying', 'college', 'engineering', 'student', 'graduat'), pt('your skills', 'skill', 'java', 'python', 'sql', 'web', 'coding', 'programming', 'technolog'), pt('a project or achievement', 'project', 'built', 'developed', 'intern', 'achiev', 'won', 'certif'), pt('what you are looking for', 'looking for', 'goal', 'want to', 'opportunity', 'role', 'career')],
      'I am a final-year B.Tech CSE student at Agnes College. I enjoy backend development and work mainly in Java and SQL. Recently I built a library management system with my team, where I designed the database and the REST APIs. I also completed the CRT aptitude track. I am looking for a developer role where I can keep learning and contribute to real products.'),
    iq(1, 'What are your strengths?', [pt('a clear strength', 'strength', 'good at', 'strong', 'quick learner', 'hardworking', 'problem solving', 'team player', 'consistent'), pt('an example that proves it', 'example', 'for instance', 'when', 'once', 'during', 'project'), pt('the result', 'result', 'so that', 'which helped', 'finished', 'improved', 'achieved', 'deadline')],
      'My main strength is problem solving. For example, during our college project the login module kept failing under load; I traced it to repeated database calls, added caching, and response time dropped from 3 seconds to under 1. I enjoy breaking hard problems into small steps.'),
    iq(2, 'Tell me about a time you worked in a team and faced a disagreement.', [pt('the situation', 'project', 'team', 'group', 'when', 'during'), pt('your action', 'i suggested', 'i spoke', 'discussed', 'listened', 'i proposed', 'compromise', 'i explained'), pt('the result', 'result', 'finally', 'agreed', 'completed', 'submitted', 'learned', 'outcome')],
      'In our final-year project two teammates disagreed on using MySQL or MongoDB. I set up a short meeting where each listed pros and cons for our use case. Our data was highly relational, so we agreed on MySQL and kept MongoDB for logs. We finished on time and the discussion made the team more open.'),
    iq(2, 'Where do you see yourself in five years?', [pt('growth in skills', 'learn', 'grow', 'expert', 'skill', 'master'), pt('responsibility', 'lead', 'responsib', 'mentor', 'senior', 'manage'), pt('link to this company', 'company', 'organisation', 'organization', 'here', 'team')],
      'In five years I see myself as a strong full-stack developer who owns important modules, mentors juniors, and maybe leads a small team. I would like to grow that way here, because your work on large products would teach me a lot.'),
    iq(3, 'Why should we hire you?', [pt('relevant skills', 'skill', 'java', 'python', 'sql', 'coding', 'technical'), pt('proof', 'project', 'intern', 'certif', 'built', 'result', 'achiev'), pt('attitude', 'learn', 'dedicat', 'adapt', 'hardworking', 'team', 'committed'), pt('value to the company', 'contribute', 'value', 'company', 'help', 'benefit')],
      'You should hire me because I bring solid Java and SQL skills that I have already applied in two full projects and an internship. I learn quickly, I work well in teams, and I care about finishing work properly. I am ready to contribute from the first month and to keep growing with the company.'),
    iq(3, 'Describe a failure and what you learned from it.', [pt('an honest failure', 'fail', 'mistake', 'missed', 'lost', 'did not', "didn't", 'wrong'), pt('what you did next', 'then i', 'so i', 'fixed', 'improved', 'started', 'changed'), pt('the lesson', 'learn', 'lesson', 'now i', 'since then', 'realised', 'realized')],
      'In my second year I failed to clear an online coding round because I rushed and did not test edge cases. After that I started practising daily on timed problems and always writing test cases first. Since then I have cleared three coding rounds; the lesson was that preparation and testing beat speed.'),
  ] },
  java: { label: 'Java Developer', icon: 'java', blurb: 'OOP, collections, exceptions and the JVM', questions: [
    iq(1, 'What are the four pillars of object-oriented programming?', [pt('encapsulation', 'encapsulat'), pt('inheritance', 'inherit'), pt('polymorphism', 'polymorph'), pt('abstraction', 'abstract')],
      'Encapsulation hides data behind methods, inheritance lets a class reuse another class, polymorphism lets one interface have many forms (overloading and overriding), and abstraction exposes only what is needed through abstract classes and interfaces.'),
    iq(1, 'What is the difference between JDK, JRE and JVM?', [pt('JVM runs bytecode', 'jvm', 'bytecode', 'virtual machine'), pt('JRE = JVM + libraries', 'jre', 'runtime', 'librar'), pt('JDK adds dev tools', 'jdk', 'compiler', 'javac', 'development kit', 'tools')],
      'The JVM executes bytecode. The JRE is the JVM plus the core libraries needed to run programs. The JDK is the JRE plus development tools such as the javac compiler and debugger.'),
    iq(2, 'Explain the difference between an abstract class and an interface.', [pt('abstract class can have state/constructors', 'constructor', 'state', 'fields', 'instance variable'), pt('multiple interfaces can be implemented', 'multiple', 'implements', 'many interfaces'), pt('default/static methods in interfaces', 'default method', 'static method', 'java 8'), pt('when to use which', 'is-a', 'contract', 'capability', 'when to use', 'common base')],
      'An abstract class can have fields, constructors and both abstract and concrete methods, and a class can extend only one. An interface is a contract; a class can implement many, and since Java 8 interfaces can have default and static methods. Use an abstract class for a common base with shared state, an interface for a capability.'),
    iq(2, 'How does a HashMap work internally?', [pt('hashing the key', 'hashcode', 'hash'), pt('buckets/array', 'bucket', 'array', 'index'), pt('collisions handled with equals', 'collision', 'equals', 'linked list'), pt('resizing / treeify', 'resize', 'load factor', 'rehash', 'tree')],
      'HashMap stores entries in an array of buckets. It calls hashCode() on the key to pick a bucket; colliding keys are chained and told apart with equals(). When size exceeds capacity × load factor (0.75) it resizes and rehashes, and since Java 8 large buckets become red-black trees.'),
    iq(3, 'How would you make a class immutable in Java?', [pt('final class', 'final class', 'class final', 'cannot be extended'), pt('private final fields', 'private final', 'final fields'), pt('no setters', 'no setter', 'without setter'), pt('defensive copies', 'defensive', 'copy', 'clone', 'unmodifiable')],
      'Declare the class final, make all fields private and final, set them only in the constructor, provide no setters, and make defensive copies of mutable fields both when receiving them and when returning them (for example, return an unmodifiable list).'),
    iq(3, 'What is the difference between synchronized and ReentrantLock?', [pt('both give mutual exclusion', 'mutual exclusion', 'lock', 'one thread'), pt('tryLock / timeout', 'trylock', 'timeout', 'try lock'), pt('fairness', 'fair'), pt('explicit unlock in finally', 'unlock', 'finally')],
      'Both provide mutual exclusion. synchronized is simpler and releases automatically. ReentrantLock adds tryLock with timeouts, interruptible waits, optional fairness and multiple conditions, but you must call unlock() in a finally block.'),
  ] },
  python: { label: 'Python Developer', icon: 'python', blurb: 'Data types, functions, OOP and performance', questions: [
    iq(1, 'What is the difference between a list and a tuple?', [pt('mutability', 'mutable', 'immutable', 'change'), pt('syntax', 'square', 'bracket', 'parenthes', '[]', '()'), pt('use as dict key / hashable', 'hashable', 'dictionary key', 'dict key', 'key'), pt('performance', 'faster', 'memory', 'performance')],
      'Lists are mutable and written with [], tuples are immutable and written with (). Because tuples cannot change they are hashable (usable as dict keys), a little faster and lighter; use them for fixed records.'),
    iq(2, 'What are decorators and where have you used them?', [pt('function that wraps a function', 'wrap', 'function that takes a function', 'higher order', 'takes a function'), pt('@ syntax', '@'), pt('a real use', 'logging', 'timing', 'auth', 'cache', 'route', 'login_required', 'lru_cache')],
      'A decorator is a function that takes another function and returns a wrapped version, applied with @name. I used one to log execution time of API handlers, and Flask uses @app.route; functools.lru_cache is a built-in caching decorator.'),
    iq(2, 'Explain shallow copy versus deep copy.', [pt('shallow copies the outer object', 'shallow', 'outer', 'top level'), pt('nested objects are shared', 'nested', 'shared', 'same reference', 'inner'), pt('deep copy copies everything', 'deepcopy', 'deep copy', 'recursive', 'independent')],
      'A shallow copy creates a new outer object but nested objects are still shared, so changing an inner list affects both. copy.deepcopy recursively copies everything, giving a fully independent object.'),
    iq(3, 'How would you speed up a slow Python program?', [pt('measure first', 'profile', 'cprofile', 'measure', 'timeit'), pt('better algorithms/data structures', 'algorithm', 'complexity', 'set', 'dict'), pt('vectorise / built-ins', 'numpy', 'vectori', 'built-in', 'comprehension'), pt('parallelism or caching', 'multiprocessing', 'cache', 'async', 'parallel')],
      'First profile with cProfile to find the hot spot. Then improve the algorithm or data structure (a set instead of a list for lookups), use built-ins and NumPy vectorisation, cache repeated work, and use multiprocessing for CPU-bound or asyncio for I/O-bound tasks.'),
  ] },
  dbms: { label: 'DBMS & SQL', icon: 'dbms', blurb: 'Keys, joins, normalisation and transactions', questions: [
    iq(1, 'What is the difference between a primary key and a foreign key?', [pt('primary key uniquely identifies', 'unique', 'identif', 'primary'), pt('not null', 'not null', 'null'), pt('foreign key references another table', 'reference', 'another table', 'foreign', 'relationship'), pt('referential integrity', 'integrity', 'consisten')],
      'A primary key uniquely identifies each row and cannot be NULL. A foreign key is a column that references the primary key of another table, creating a relationship and enforcing referential integrity.'),
    iq(2, 'Explain normalisation up to 3NF.', [pt('reduce redundancy', 'redundan', 'duplicate', 'anomal'), pt('1NF atomic values', '1nf', 'atomic', 'first normal'), pt('2NF partial dependency', '2nf', 'partial'), pt('3NF transitive dependency', '3nf', 'transitive')],
      'Normalisation reduces redundancy and update anomalies. 1NF needs atomic values with no repeating groups; 2NF also removes partial dependencies on part of a composite key; 3NF also removes transitive dependencies, where a non-key column depends on another non-key column.'),
    iq(2, 'What are the different types of joins?', [pt('inner join', 'inner'), pt('left join', 'left'), pt('right join', 'right'), pt('full/cross/self join', 'full', 'cross', 'self')],
      'INNER JOIN returns matching rows; LEFT JOIN returns all left rows plus matches; RIGHT JOIN the reverse; FULL OUTER JOIN returns all rows from both; CROSS JOIN returns every combination; a self join joins a table to itself.'),
    iq(3, 'Explain ACID properties with an example.', [pt('atomicity', 'atomic'), pt('consistency', 'consisten'), pt('isolation', 'isolat'), pt('durability', 'durab'), pt('an example', 'bank', 'transfer', 'example', 'payment')],
      'Take a bank transfer: atomicity means debit and credit both happen or neither does; consistency keeps the total balance valid; isolation stops two concurrent transfers from seeing each other’s partial work; durability means once committed it survives a crash.'),
  ] },
  dsa: { label: 'Data Structures', icon: 'dsa', blurb: 'Arrays, lists, trees, sorting and complexity', questions: [
    iq(1, 'What is the difference between an array and a linked list?', [pt('contiguous memory vs nodes', 'contiguous', 'node', 'pointer'), pt('random access', 'index', 'random access', 'o(1)'), pt('insert/delete cost', 'insert', 'delet'), pt('fixed vs dynamic size', 'size', 'dynamic', 'fixed')],
      'An array stores elements contiguously, so access by index is O(1) but inserting in the middle is O(n) and the size is fixed. A linked list stores nodes with pointers, so insert/delete at a known node is O(1), size is dynamic, but access is O(n).'),
    iq(2, 'Explain time complexity of quick sort and when it is worst.', [pt('average n log n', 'n log n', 'nlogn'), pt('worst n²', 'n^2', 'n2', 'n square', 'quadratic'), pt('bad pivot / sorted input', 'pivot', 'sorted'), pt('fix: random / median pivot', 'random', 'median')],
      'Quick sort averages O(n log n). Its worst case is O(n²) when the pivot is always the smallest or largest element, for example on already-sorted input with a first-element pivot. Random or median-of-three pivots avoid this.'),
    iq(2, 'How would you find whether a linked list has a cycle?', [pt('two pointers', 'two pointer', 'slow', 'fast', 'floyd', 'tortoise'), pt('they meet if there is a cycle', 'meet', 'same node'), pt('O(n) time, O(1) space', 'o(n)', 'o(1)', 'constant space')],
      'Use Floyd’s algorithm: move a slow pointer one step and a fast pointer two steps. If they ever meet there is a cycle; if fast reaches null there is not. It runs in O(n) time and O(1) space.'),
    iq(3, 'Explain BFS versus DFS and when you would use each.', [pt('BFS uses a queue / level order', 'queue', 'level'), pt('DFS uses a stack / recursion', 'stack', 'recurs', 'depth'), pt('BFS for shortest path in unweighted graphs', 'shortest'), pt('DFS for cycles, topological sort, paths', 'cycle', 'topolog', 'backtrack', 'connected')],
      'BFS explores level by level with a queue and gives the shortest path in unweighted graphs. DFS goes deep first using a stack or recursion and suits cycle detection, topological sorting, backtracking and finding connected components.'),
  ] },
  web: { label: 'Web Developer', icon: 'web', blurb: 'HTML, CSS, JavaScript and how the web works', questions: [
    iq(1, 'What happens when you type a URL into the browser?', [pt('DNS lookup', 'dns'), pt('TCP/TLS connection', 'tcp', 'tls', 'ssl', 'handshake', 'connection'), pt('HTTP request/response', 'request', 'response', 'http'), pt('rendering', 'render', 'html', 'dom', 'parse')],
      'The browser resolves the domain via DNS, opens a TCP connection (with a TLS handshake for HTTPS), sends an HTTP request, receives the response, then parses HTML into the DOM, loads CSS and JavaScript, and renders the page.'),
    iq(2, 'Explain the CSS box model.', [pt('content', 'content'), pt('padding', 'padding'), pt('border', 'border'), pt('margin', 'margin'), pt('box-sizing', 'box-sizing', 'border-box')],
      'Every element is a box: content, then padding, then border, then margin. By default width covers only the content; box-sizing: border-box makes width include padding and border, which makes layouts easier.'),
    iq(2, 'What is the difference between let, const and var?', [pt('var is function-scoped', 'function scope', 'function-scoped', 'var'), pt('let/const are block-scoped', 'block'), pt('const cannot be reassigned', 'reassign', 'constant'), pt('hoisting / TDZ', 'hoist', 'temporal dead zone', 'tdz')],
      'var is function-scoped and hoisted with undefined. let and const are block-scoped and sit in the temporal dead zone until declared. const cannot be reassigned, though an object it holds can still be changed.'),
    iq(3, 'How do you improve the performance of a web page?', [pt('reduce/compress assets', 'minif', 'compress', 'gzip', 'bundle size'), pt('images', 'image', 'lazy', 'webp'), pt('caching / CDN', 'cache', 'cdn'), pt('fewer re-renders / code splitting', 'code split', 'lazy load', 'debounce', 're-render', 'memo')],
      'Measure with Lighthouse first. Then minify and compress assets, code-split and lazy-load, serve images in WebP at the right size, cache with proper headers and a CDN, and avoid unnecessary re-renders or layout thrashing.'),
  ] },
};

const FILLERS = ['um', 'uh', 'like like', 'basically basically', 'you know'];
const has = (text, w) => text.includes(w);

/* Scores one answer out of 10 and explains why. */
export function evaluateAnswer(question, answer) {
  const text = ` ${norm(answer).replace(/\s+/g, ' ')} `;
  const words = text.trim() ? text.trim().split(' ').length : 0;
  const covered = question.points.filter((p) => p.words.some((w) => has(text, w)));
  const missed = question.points.filter((p) => !covered.includes(p));
  const coverage = question.points.length ? covered.length / question.points.length : 0;
  const lengthScore = words < 8 ? 0.2 : words < 20 ? 0.6 : words <= 220 ? 1 : 0.8;
  const structure = /(for example|for instance|because|so that|as a result|first|then|finally|e\.g\.)/.test(text) ? 1 : 0;
  const fillers = FILLERS.reduce((n, f) => n + (text.split(` ${f} `).length - 1), 0);
  let score = coverage * 7 + lengthScore * 2 + structure - Math.min(1.5, fillers * 0.5);
  if (!words) score = 0;
  score = Math.max(0, Math.min(10, Math.round(score * 2) / 2));

  const strengths = [];
  if (covered.length) strengths.push(`You covered ${covered.map((p) => p.label).join(', ')}.`);
  if (structure) strengths.push('Good structure: you explained with a reason or an example.');
  if (words >= 20 && words <= 220) strengths.push('Good length: complete but not rambling.');
  const improve = [];
  if (missed.length) improve.push(`Also mention ${missed.map((p) => p.label).join(', ')}.`);
  if (words < 20 && words) improve.push('Your answer is short. Aim for 3–5 sentences.');
  if (words > 220) improve.push('Your answer is long. Keep it under 2 minutes; lead with the main point.');
  if (!structure && words) improve.push('Add a concrete example, or explain "because…", to make it convincing.');
  if (fillers) improve.push('Cut filler words such as "um" and "basically".');
  const verdict = score >= 8 ? 'Excellent answer' : score >= 6 ? 'Good answer' : score >= 4 ? 'Fair answer, needs more depth' : 'Needs work';
  return { score, verdict, covered: covered.map((p) => p.label), missed: missed.map((p) => p.label), strengths, improve, ideal: question.ideal, words };
}

const OPENERS = ['Let’s begin.', 'Next question.', 'Okay, moving on.', 'Here’s the next one.', 'Let’s go a bit further.'];
const REACT = (s) => (s >= 8 ? 'Very well answered.' : s >= 6 ? 'Good, that covers the main idea.' : s >= 4 ? 'That’s a start; there’s more to it.' : 'Let’s try an easier one so you can build up.');

/* Picks the next question: harder after a strong answer, easier after a weak one, never repeating. */
export function nextQuestion(trackKey, asked, lastScore) {
  const qs = TRACKS[trackKey].questions;
  const left = qs.map((q, i) => ({ ...q, idx: i })).filter((q) => !asked.includes(q.idx));
  if (!left.length) return null;
  const lastLevel = asked.length ? qs[asked[asked.length - 1]].level : 1;
  const want = lastScore == null ? 1 : lastScore >= 7 ? Math.min(3, lastLevel + 1) : lastScore < 4 ? Math.max(1, lastLevel - 1) : lastLevel;
  left.sort((a, b) => Math.abs(a.level - want) - Math.abs(b.level - want) || a.level - b.level);
  return left[0];
}
export function interviewerLine(n, lastScore) {
  return n === 0 ? 'Hello! I’m your AI interviewer. Answer as you would in a real interview: speak clearly, give examples. Let’s begin.' : `${REACT(lastScore)} ${OPENERS[n % OPENERS.length]}`;
}

/* Overall report from the per-question evaluations. */
export function interviewReport(trackKey, results) {
  const avg = results.length ? results.reduce((a, r) => a + r.eval.score, 0) / results.length : 0;
  const score = Math.round(avg * 10);
  const allMissed = results.flatMap((r) => r.eval.missed);
  const best = [...results].sort((a, b) => b.eval.score - a.eval.score)[0];
  const worst = [...results].sort((a, b) => a.eval.score - b.eval.score)[0];
  const tier = score >= 80 ? 'Interview ready' : score >= 60 ? 'Almost there' : score >= 40 ? 'Needs practice' : 'Start with the basics';
  const tips = [];
  if (results.some((r) => r.eval.words < 20)) tips.push('Give fuller answers: point, explanation, example.');
  if (results.some((r) => !/because|for example|for instance/.test(norm(r.answer)))) tips.push('Back up each answer with a real example from a project or internship.');
  if (allMissed.length) tips.push(`Revise: ${[...new Set(allMissed)].slice(0, 4).join(', ')}.`);
  if (!tips.length) tips.push('Keep practising at the hardest level and time yourself to 2 minutes per answer.');
  return { score, tier, track: TRACKS[trackKey].label, best: best?.question.q, worst: worst?.question.q, tips,
    summary: `${TRACKS[trackKey].label} mock interview: ${score}/100 (${tier}). ${tips[0]}` };
}
