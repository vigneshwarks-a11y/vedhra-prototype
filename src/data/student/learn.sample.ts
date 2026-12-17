/**
 * SAMPLE DATA · Student course workspace: sessions (lecture player, transcript, recording summary),
 * resources (viewer sections), course tutor knowledge, practice bank, grades and topic strengths,
 * quiz review, discussion forum, study plan and goal suggestions.
 * Persona Arjun R, B.Tech CS Sem 6. Today is Wed 2 Dec 2026, 10:40 (DESIGN §13).
 * Data Structures (CS-601) carries the full content; other courses get plan-only sessions from their units.
 */
import { studentCourses, type StudentCourse } from './courses.sample';

export const TODAY_ISO = '2026-12-02';
export const NOW_TIME = '10:40';

/* ───────────── Sessions ───────────── */

export type Cue = { t: number; en: string; hi?: string; mr?: string };
export type Session = {
  id: string;
  courseId: string;
  unit: number;
  kind: 'Lecture' | 'Lab' | 'Tutorial';
  title: string;
  date: string; // display
  iso: string;
  time: string;
  venue: string;
  status: 'done' | 'progress' | 'todo';
  recorded: boolean;
  duration?: number; // seconds
  resumeAt?: number;
  chapters?: { t: number; label: string }[];
  cues?: Cue[];
  plan: { desc: string; outcomes: string[]; prep?: string };
  summary?: { text: string; questions: string[]; carried: string };
  resources: string[]; // resource ids
  threadId?: string;
  topic: string; // practice topic key
};

const L14_CUES: Cue[] = [
  { t: 0, en: 'Good morning. Last week a BST built from sorted keys turned into a straight line, and search became O(n).', hi: 'सुप्रभात। पिछले हफ़्ते sorted keys से बना BST एक सीधी लाइन बन गया था, और search O(n) हो गया था।', mr: 'सुप्रभात. मागच्या आठवड्यात sorted keys पासून बनवलेले BST एक सरळ रेषा झाले, आणि search O(n) झाले.' },
  { t: 110, en: 'Today we fix that. An AVL tree keeps itself balanced after every insert and delete, so search stays O(log n).', hi: 'आज हम इसे ठीक करेंगे। AVL tree हर insert और delete के बाद खुद को balanced रखता है, इसलिए search O(log n) रहता है।', mr: 'आज आपण ते दुरुस्त करू. AVL tree प्रत्येक insert आणि delete नंतर स्वतःला balanced ठेवते, त्यामुळे search O(log n) राहते.' },
  { t: 270, en: 'The balance factor of a node is the height of its left subtree minus the height of its right subtree.', hi: 'किसी node का balance factor उसके left subtree की height में से right subtree की height घटाकर मिलता है।', mr: 'एखाद्या node चा balance factor म्हणजे left subtree ची height वजा right subtree ची height.' },
  { t: 440, en: 'In an AVL tree every node’s balance factor must be −1, 0 or +1. If it becomes +2 or −2, we rotate.', hi: 'AVL tree में हर node का balance factor −1, 0 या +1 होना चाहिए। अगर यह +2 या −2 हो जाए, तो हम rotate करते हैं।', mr: 'AVL tree मध्ये प्रत्येक node चा balance factor −1, 0 किंवा +1 असला पाहिजे. तो +2 किंवा −2 झाला, तर आपण rotate करतो.' },
  { t: 730, en: 'Insert 10, 20, 30. The balance factor at 10 becomes −2: this is the right-right case.', hi: '10, 20, 30 insert करें। 10 पर balance factor −2 हो जाता है: यह right-right case है।', mr: '10, 20, 30 insert करा. 10 वर balance factor −2 होतो: हा right-right case आहे.' },
  { t: 930, en: 'A single left rotation at 10 makes 20 the new root, with 10 on the left and 30 on the right.', hi: '10 पर एक single left rotation से 20 नया root बनता है, 10 बाईं ओर और 30 दाईं ओर।', mr: '10 वर एक single left rotation केल्याने 20 नवीन root होतो, 10 डावीकडे आणि 30 उजवीकडे.' },
  { t: 1120, en: 'The left-left case is the mirror image: a single right rotation at the unbalanced node.', hi: 'Left-left case इसका mirror है: unbalanced node पर एक single right rotation।', mr: 'Left-left case याचे mirror आहे: unbalanced node वर एक single right rotation.' },
  { t: 1360, en: 'Now insert 30, 10, 20. The new key sits in the left child’s right subtree: the left-right case.', hi: 'अब 30, 10, 20 insert करें। नई key left child के right subtree में है: यह left-right case है।', mr: 'आता 30, 10, 20 insert करा. नवीन key left child च्या right subtree मध्ये आहे: हा left-right case आहे.' },
  { t: 1560, en: 'A single rotation won’t fix it. First rotate left at 10, then rotate right at 30. That’s a double rotation.', hi: 'Single rotation से यह ठीक नहीं होगा। पहले 10 पर left rotate करें, फिर 30 पर right rotate करें। यह double rotation है।', mr: 'Single rotation ने हे सुटणार नाही. आधी 10 वर left rotate, मग 30 वर right rotate. हे double rotation आहे.' },
  { t: 1830, en: 'Right-left is the mirror: rotate right at the child, then left at the unbalanced node.', hi: 'Right-left इसका mirror है: पहले child पर right rotate, फिर unbalanced node पर left rotate।', mr: 'Right-left हे त्याचे mirror आहे: आधी child वर right rotate, मग unbalanced node वर left rotate.' },
  { t: 2055, en: 'Let’s insert 10, 20, 30, 25, 28 step by step and check the balance factors after each insert.', hi: 'चलिए 10, 20, 30, 25, 28 को step by step insert करें और हर insert के बाद balance factors देखें।', mr: 'चला 10, 20, 30, 25, 28 step by step insert करू आणि प्रत्येक insert नंतर balance factors तपासू.' },
  { t: 2410, en: 'After 28 the node 30 is unbalanced in the left-right case, so we do a double rotation and 28 moves up.', hi: '28 के बाद node 30 left-right case में unbalanced है, इसलिए double rotation करते हैं और 28 ऊपर आ जाता है।', mr: '28 नंतर node 30 left-right case मध्ये unbalanced आहे, म्हणून double rotation करतो आणि 28 वर येतो.' },
  { t: 2760, en: 'To recap: check balance factors bottom-up after an insert, find the first unbalanced node, and pick one of four rotations.', hi: 'सारांश: insert के बाद नीचे से ऊपर balance factors देखें, पहला unbalanced node ढूँढें, और चार में से एक rotation चुनें।', mr: 'थोडक्यात: insert नंतर खालून वर balance factors तपासा, पहिला unbalanced node शोधा, आणि चार पैकी एक rotation निवडा.' },
  { t: 2970, en: 'Quiz 4 on Thursday 3 December covers AVL trees and B-trees only. Bring your questions to the forum thread.', hi: 'Quiz 4 गुरुवार 3 दिसंबर को है और इसमें सिर्फ़ AVL trees और B-trees आएँगे। अपने सवाल forum thread में पूछें।', mr: 'Quiz 4 गुरुवार 3 डिसेंबरला आहे आणि त्यात फक्त AVL trees आणि B-trees आहेत. तुमचे प्रश्न forum thread मध्ये विचारा.' },
];

const L13_CUES: Cue[] = [
  { t: 0, en: 'A binary search tree keeps every key in the left subtree smaller than the node, and every key in the right subtree larger.', hi: 'Binary search tree में left subtree की हर key node से छोटी और right subtree की हर key बड़ी होती है।', mr: 'Binary search tree मध्ये left subtree मधील प्रत्येक key node पेक्षा लहान आणि right subtree मधील प्रत्येक key मोठी असते.' },
  { t: 420, en: 'To search, compare with the root and go left or right. Each step discards one subtree.', hi: 'Search के लिए root से compare करें और left या right जाएँ। हर step में एक subtree छूट जाता है।', mr: 'Search साठी root शी compare करा आणि left किंवा right जा. प्रत्येक step मध्ये एक subtree सुटतो.' },
  { t: 1050, en: 'Insert works the same way: search for the key, and attach it where the search falls off the tree.', hi: 'Insert भी ऐसे ही होता है: key को search करें, और जहाँ search tree से बाहर जाए वहाँ जोड़ दें।', mr: 'Insert पण असेच होते: key search करा, आणि जिथे search tree बाहेर पडतो तिथे जोडा.' },
  { t: 1680, en: 'Deleting a node with two children: replace it with its in-order successor, the smallest key in the right subtree, then delete that successor.', hi: 'दो children वाले node को delete करना: उसे in-order successor से बदलें, जो right subtree की सबसे छोटी key है, फिर उस successor को delete करें।', mr: 'दोन children असलेला node delete करणे: त्याला in-order successor ने बदला, म्हणजे right subtree मधील सर्वात लहान key, मग तो successor delete करा.' },
  { t: 2300, en: 'Insert sorted keys and the tree becomes a straight line. Search is then O(n). Next week we fix that with AVL trees.', hi: 'Sorted keys insert करें तो tree सीधी लाइन बन जाता है। तब search O(n) हो जाता है। अगले हफ़्ते हम इसे AVL trees से ठीक करेंगे।', mr: 'Sorted keys insert केल्या तर tree सरळ रेषा होते. मग search O(n) होते. पुढच्या आठवड्यात आपण हे AVL trees ने दुरुस्त करू.' },
];

const genericCues = (plan: string, outcomes: string[]): Cue[] =>
  [plan, ...outcomes.map((o) => o.replace(/^CO\d · /, ''))].map((en, i) => ({ t: i * 600, en: en.endsWith('.') ? en : `${en}.` }));

const ds: Session[] = [
  {
    id: 'l10', courseId: 'cs-601', unit: 1, kind: 'Lecture', title: 'Linked lists', date: 'Thu 29 Oct', iso: '2026-10-29', time: '09:00', venue: 'Room 304', status: 'done', recorded: true, duration: 2700, topic: 'll',
    plan: { desc: 'Linked lists from scratch, compared with arrays.', outcomes: ['CO1 · Implement insert and delete at the head, tail and middle of a linked list', 'CO1 · Compare linked lists and arrays on time and memory'], prep: 'Revise pointers and malloc from Programming in C.' },
    resources: ['lec10'], chapters: [{ t: 0, label: 'Why not arrays?' }, { t: 600, label: 'Singly linked lists' }, { t: 1200, label: 'Doubly linked lists' }],
  },
  {
    id: 'l11', courseId: 'cs-601', unit: 2, kind: 'Lecture', title: 'Stacks and queues', date: 'Thu 5 Nov', iso: '2026-11-05', time: '09:00', venue: 'Room 304', status: 'done', recorded: true, duration: 2820, topic: 'sq',
    plan: { desc: 'Stacks (LIFO) and queues (FIFO) on arrays and lists.', outcomes: ['CO2 · Implement a stack and a circular queue on an array', 'CO2 · Use a stack to check balanced brackets'], prep: 'Bring last week’s linked list code.' },
    resources: ['lec11', 'wk4'], chapters: [{ t: 0, label: 'Stacks' }, { t: 900, label: 'Queues' }, { t: 1800, label: 'Circular buffers' }],
  },
  {
    id: 'l12', courseId: 'cs-601', unit: 3, kind: 'Lecture', title: 'Tree basics and traversals', date: 'Thu 12 Nov', iso: '2026-11-12', time: '09:00', venue: 'Room 304', status: 'done', recorded: true, duration: 2900, topic: 'trav',
    plan: { desc: 'Tree vocabulary and the four traversals.', outcomes: ['CO3 · Trace pre-, in-, post- and level-order traversals by hand', 'CO3 · Relate tree height to the number of nodes'], prep: 'Re-read the recursion primer; you’ll trace calls on paper.' },
    resources: ['lec12', 'lab5'], chapters: [{ t: 0, label: 'Vocabulary' }, { t: 700, label: 'Depth-first traversals' }, { t: 1800, label: 'Level-order with a queue' }],
  },
  {
    id: 'l13', courseId: 'cs-601', unit: 3, kind: 'Lecture', title: 'Binary search trees: insert and delete', date: 'Thu 26 Nov', iso: '2026-11-26', time: '09:00', venue: 'Room 304', status: 'done', recorded: true, duration: 2760, topic: 'bst', cues: L13_CUES, threadId: 't-bst',
    chapters: [{ t: 0, label: 'The BST property' }, { t: 420, label: 'Search' }, { t: 1050, label: 'Insert' }, { t: 1680, label: 'Delete: three cases' }, { t: 2300, label: 'When BSTs go wrong' }],
    plan: { desc: 'BST search, insert and delete; why sorted input degrades it.', outcomes: ['CO3 · Insert into and delete from a BST, including a node with two children', 'CO3 · Explain why a BST can degrade to O(n)'], prep: 'Bring Lab 5’s traversal code; we’ll reuse in-order.' },
    summary: {
      text: 'The session covered the BST property, search and insert, and the three delete cases, with the two-children case solved by the in-order successor. It ended on how sorted input turns a BST into a line.',
      questions: ['Insert 50, 30, 70, 20, 40 into an empty BST and draw it.', 'Delete 30 from that tree. Which key replaces it, and why?', 'What is the worst-case search time in a BST, and when does it happen?', 'Why does in-order traversal of a BST give sorted output?', 'Which three cases does BST delete have?'],
      carried: 'Carried to the next session: keeping a BST balanced with AVL trees.',
    },
    resources: ['lec13', 'wk6'],
  },
  {
    id: 'lab6', courseId: 'cs-601', unit: 3, kind: 'Lab', title: 'Lab 6 · BST operations in C', date: 'Mon 30 Nov', iso: '2026-11-30', time: '14:00', venue: 'Lab 1', status: 'done', recorded: false, topic: 'bst',
    plan: { desc: 'Implement BST insert, search and delete in C.', outcomes: ['CO3 · Implement BST operations with test cases'], prep: 'Finish the Lab 5 traversal functions; Lab 6 calls them.' },
    resources: ['lab5'],
  },
  {
    id: 'l14', courseId: 'cs-601', unit: 4, kind: 'Lecture', title: 'AVL trees and rotations', date: 'Mon 30 Nov', iso: '2026-11-30', time: '09:00', venue: 'Room 304', status: 'progress', recorded: true, duration: 3150, resumeAt: 1120, topic: 'avl', cues: L14_CUES, threadId: 't-avl',
    chapters: [{ t: 0, label: 'Why balance matters' }, { t: 270, label: 'Balance factor' }, { t: 730, label: 'Single rotations: LL and RR' }, { t: 1360, label: 'Double rotations: LR and RL' }, { t: 2055, label: 'Insert walk-through' }, { t: 2760, label: 'Recap and Quiz 4 scope' }],
    plan: { desc: 'AVL balance factor and the four rotations.', outcomes: ['CO3 · Compute balance factors and find the unbalanced node after an insert', 'CO3 · Apply LL, RR, LR and RL rotations to restore an AVL tree'], prep: 'Re-read BST insert from Lecture 13; you’ll trace inserts by hand in class.' },
    summary: {
      text: 'The session covered why an unbalanced BST degrades to O(n), the balance factor, and the four AVL rotations (LL, RR, LR, RL), with a worked insert of 10, 20, 30, 25, 28 on the board. It ended on the Quiz 4 scope.',
      questions: ['Insert 10, 20, 30 into an empty AVL tree. Which rotation fixes it, and at which node?', 'What is the balance factor of a node, and which values are allowed in an AVL tree?', 'Insert 30, 10, 20. Why does a single rotation not fix it, and what does?', 'Draw the AVL tree after inserting 10, 20, 30, 25, 28, showing each rotation.', 'Why does an AVL tree keep search at O(log n) when a plain BST may not?'],
      carried: 'Carried to the next session: B-trees, and why databases prefer wide, shallow trees.',
    },
    resources: ['lec14', 'wk7'],
  },
  {
    id: 'l15', courseId: 'cs-601', unit: 4, kind: 'Lecture', title: 'B-trees: search and insert', date: 'Thu 3 Dec', iso: '2026-12-03', time: '09:00', venue: 'Room 304', status: 'todo', recorded: false, topic: 'btree',
    plan: { desc: 'B-trees: many keys per node, and node splits.', outcomes: ['CO3 · Search and insert in a B-tree of a given order, including node splits', 'CO3 · Explain why databases store indexes as B-trees'], prep: 'Read Week 7 notes, pages 4 to 6, before class. Bring the order-3 example worked out.' },
    resources: ['wk7'],
  },
  {
    id: 'lab7', courseId: 'cs-601', unit: 4, kind: 'Lab', title: 'Lab 7 · AVL insertion in C', date: 'Mon 7 Dec', iso: '2026-12-07', time: '14:00', venue: 'Lab 1', status: 'todo', recorded: false, topic: 'avl',
    plan: { desc: 'Add AVL rotations to your Lab 6 BST.', outcomes: ['CO3 · Implement AVL insert with rotations and test it'], prep: 'Read the Lab 7 sheet and finish Lab 6 delete before Monday. The lab record is assessed.' },
    resources: ['lab7'],
  },
  {
    id: 'l16', courseId: 'cs-601', unit: 4, kind: 'Lecture', title: 'B-tree deletion and Quiz 4 revision', date: 'Mon 7 Dec', iso: '2026-12-07', time: '09:00', venue: 'Room 304', status: 'todo', recorded: false, topic: 'btree',
    plan: { desc: 'B-tree delete, then revision for Quiz 4.', outcomes: ['CO3 · Delete from a B-tree using borrow and merge'], prep: 'Bring one question on AVL or B-trees you still find hard.' },
    resources: ['wk7'],
  },
];
ds.forEach((x) => {
  if (!x.cues) x.cues = x.recorded ? genericCues(x.plan.desc, x.plan.outcomes) : undefined;
});

/** Plan-only sessions for the other courses, two per unit, from their unit list. */
function genericSessions(c: StudentCourse): Session[] {
  const out: Session[] = [];
  c.units.forEach((u, i) => {
    const status = u.status === 'done' ? 'done' : u.status === 'progress' ? 'progress' : 'todo';
    const desc = `${u.title}: the key ideas, worked examples from class and the practice set.`;
    out.push({
      id: `u${i + 1}`,
      courseId: c.id,
      unit: i + 1,
      kind: 'Lecture',
      title: u.title,
      date: status === 'todo' ? 'Coming up' : status === 'progress' ? 'This week' : 'Earlier this term',
      iso: '2026-11-30',
      time: '09:00',
      venue: 'Room 302',
      status,
      recorded: status !== 'todo',
      duration: 2700,
      topic: `u${i + 1}`,
      plan: { desc, outcomes: [`Explain and apply ${u.title.toLowerCase()}`], prep: 'Read the notes for this unit before class.' },
      resources: c.materials.slice(0, 1).map((_, k) => `${c.id}-m${k}`),
    });
  });
  out.forEach((x) => (x.cues = x.recorded ? genericCues(x.plan.desc, x.plan.outcomes) : undefined));
  return out;
}

export const sessionsFor = (courseId: string): Session[] => {
  if (courseId === 'cs-601') return ds;
  const c = studentCourses.find((x) => x.id === courseId);
  return c ? genericSessions(c) : [];
};
export const findSession = (courseId?: string, id?: string) => (courseId ? sessionsFor(courseId).find((x) => x.id === id) : undefined);

/* ───────────── Resources ───────────── */

export type Resource = { id: string; courseId: string; title: string; kind: string; meta: string; added: string; unit: number; size: string; sections: [string, string][] };

const dsResources: Resource[] = [
  {
    id: 'lec14', courseId: 'cs-601', title: 'Lecture 14 slides · AVL trees', kind: 'Slides', meta: '32 pages', added: 'Mon 30 Nov', unit: 4, size: '2.4 MB',
    sections: [
      ['Why balance matters', 'Insert 10, 20, 30, 40 into a plain BST and you get a line. Search, insert and delete all become O(n). We want height to stay O(log n).'],
      ['Balance factor', 'Balance factor = height(left subtree) − height(right subtree). In an AVL tree every node has a balance factor of −1, 0 or +1. Example: a node whose left subtree has height 2 and right subtree height 0 has balance factor +2, so it is unbalanced.'],
      ['Single rotations', 'Right-right case: rotate left at the unbalanced node. Left-left case: rotate right. Example: insert 10, 20, 30. Balance factor at 10 becomes −2 (right-right case). Rotate left at 10: 20 becomes the root with 10 on the left and 30 on the right.'],
      ['Double rotations', 'Left-right case: rotate left at the left child, then right at the unbalanced node. Right-left case: rotate right at the right child, then left at the unbalanced node. Example: insert 30, 10, 20. Rotate left at 10, then right at 30; 20 becomes the root.'],
      ['Insert walk-through', 'Insert 10, 20, 30, 25, 28. After 30 we rotate left at 10. After 28 the node 30 is in the left-right case, so we rotate left at 25 and right at 30; 28 moves up between 25 and 30.'],
      ['Cost', 'Each rotation changes a constant number of pointers, so insert stays O(log n). At most one single or double rotation is needed per insert.'],
    ],
  },
  {
    id: 'wk7', courseId: 'cs-601', title: 'Week 7 notes · balanced trees', kind: 'Notes', meta: '6 pages', added: 'Mon 30 Nov', unit: 4, size: '640 KB',
    sections: [
      ['AVL recap', 'An AVL tree is a BST in which every node’s balance factor is −1, 0 or +1. After an insert, walk back up and fix the first unbalanced node with one of four rotations.'],
      ['Why B-trees', 'Disks read whole blocks, so a tree that is wide and shallow needs fewer reads. A B-tree stores many keys in each node, which is why databases use it for indexes.'],
      ['B-tree rules', 'In a B-tree of order m, every node holds at most m − 1 keys and at most m children. All leaves sit at the same depth. Example: in an order-4 B-tree a node holds at most 3 keys.'],
      ['Insert and split', 'Insert into the correct leaf. If the leaf is full, split it and push the middle key up to the parent. Example: insert 8 into the full order-3 node [5, 10]: split into [5] and [10], push 8 up to the parent.'],
      ['Growing in height', 'A B-tree grows taller only when the root splits. That is why all leaves stay at the same depth.'],
    ],
  },
  {
    id: 'lec13', courseId: 'cs-601', title: 'Lecture 13 slides · binary search trees', kind: 'Slides', meta: '28 pages', added: 'Thu 26 Nov', unit: 3, size: '2.1 MB',
    sections: [
      ['The BST property', 'Every key in the left subtree is smaller than the node; every key in the right subtree is larger. In-order traversal therefore visits keys in sorted order.'],
      ['Search and insert', 'Compare with the node and go left or right. Insert attaches the new key where the search falls off the tree. Example: inserting 40 into 50(30, 70) goes left at 50, right at 30.'],
      ['Delete', 'Three cases: a leaf is removed; a node with one child is replaced by that child; a node with two children is replaced by its in-order successor, the smallest key in its right subtree. Example: delete 30 from 50(30(20, 40), 70): 40 replaces 30.'],
      ['Worst case', 'Sorted input makes the tree a line, so search is O(n) in the worst case. Balanced trees fix this.'],
    ],
  },
  {
    id: 'wk6', courseId: 'cs-601', title: 'Week 6 notes · BST deletion', kind: 'Notes', meta: '5 pages', added: 'Mon 23 Nov', unit: 3, size: '520 KB',
    sections: [
      ['Three delete cases', 'Leaf: remove it. One child: link the parent to that child. Two children: copy the in-order successor’s key into the node, then delete the successor, which has at most one child.'],
      ['Worked example', 'Example: delete 50 from 50(30, 70(60, 80)). The in-order successor is 60, so 60 replaces 50 and the old 60 leaf is removed.'],
    ],
  },
  {
    id: 'lab5', courseId: 'cs-601', title: 'Lab 5 sheet · tree traversals', kind: 'Lab sheet', meta: '3 pages', added: 'Wed 25 Nov', unit: 3, size: '210 KB',
    sections: [
      ['Task', 'Write recursive pre-order, in-order and post-order functions, and a level-order function using a queue.'],
      ['Test tree', 'Use the tree A(B(D, E), C(, F)). Example: pre-order gives A B D E C F; post-order gives D E B F C A.'],
    ],
  },
  {
    id: 'lab7', courseId: 'cs-601', title: 'Lab 7 sheet · AVL insertion', kind: 'Lab sheet', meta: '3 pages', added: 'Wed 2 Dec', unit: 4, size: '240 KB',
    sections: [
      ['Task', 'Add a height field to your Lab 6 node, write rotateLeft and rotateRight, and rebalance after each insert.'],
      ['Check', 'Insert 1 to 10 in order. Example: the final tree should have height 3 with 4 at the root. Print the in-order traversal to check it is still sorted.'],
    ],
  },
  { id: 'lec12', courseId: 'cs-601', title: 'Lecture 12 slides · tree basics', kind: 'Slides', meta: '24 pages', added: 'Thu 12 Nov', unit: 3, size: '1.8 MB', sections: [['Vocabulary', 'Root, parent, child, leaf, height (edges on the longest root-to-leaf path), depth, subtree.'], ['Traversals', 'Pre-order: node, left, right. In-order: left, node, right. Post-order: left, right, node. Level-order uses a queue. Example: a perfect tree of height 3 holds 15 nodes.']] },
  { id: 'lec11', courseId: 'cs-601', title: 'Lecture 11 slides · queues', kind: 'Slides', meta: '20 pages', added: 'Thu 5 Nov', unit: 2, size: '1.5 MB', sections: [['Queues', 'First in, first out. Enqueue at the rear, dequeue at the front.'], ['Circular buffer', 'Wrap the rear index around with modulo so the array is reused. Example: with capacity 5, after rear = 4 the next enqueue goes to index 0.']] },
  { id: 'wk4', courseId: 'cs-601', title: 'Week 4 notes · stacks', kind: 'Notes', meta: '4 pages', added: 'Mon 2 Nov', unit: 2, size: '380 KB', sections: [['Stacks', 'Last in, first out: push and pop at the top, both O(1).'], ['Balanced brackets', 'Push each opening bracket and pop on a closing one. Example: for ( [ ] ) the stack ends empty, so the brackets balance.']] },
  { id: 'lec10', courseId: 'cs-601', title: 'Lecture 10 slides · linked lists', kind: 'Slides', meta: '26 pages', added: 'Thu 29 Oct', unit: 1, size: '1.9 MB', sections: [['Singly linked lists', 'Each node holds a value and a pointer to the next node. Insert at the head is O(1); search is O(n).'], ['Deleting at the tail', 'Walk to the second-last node and set its next to NULL. Example: with one node, the head itself becomes NULL, which is the case many submissions missed.']] },
];

const titleToId: Record<string, string> = {
  'Lecture 14 slides · AVL trees': 'lec14',
  'Week 7 notes · balanced trees': 'wk7',
  'Lab 5 sheet · tree traversals': 'lab5',
  'Lecture 13 slides · binary search trees': 'lec13',
  'Week 6 notes · BST deletion': 'wk6',
  'Lecture 12 slides · tree basics': 'lec12',
  'Lecture 11 slides · queues': 'lec11',
  'Week 4 notes · stacks': 'wk4',
  'Lecture 10 slides · linked lists': 'lec10',
};

/** Resource id for a material row (course hub Materials tab). */
export function resourceIdFor(courseId: string, title: string): string {
  if (courseId === 'cs-601' && titleToId[title]) return titleToId[title];
  const c = studentCourses.find((x) => x.id === courseId);
  const i = c ? c.materials.findIndex((m) => m.title === title) : -1;
  return `${courseId}-m${Math.max(0, i)}`;
}

export function findResource(courseId?: string, id?: string): Resource | undefined {
  if (!courseId || !id) return undefined;
  const r = dsResources.find((x) => x.courseId === courseId && x.id === id);
  if (r) return r;
  const c = studentCourses.find((x) => x.id === courseId);
  const m = c?.materials.find((x) => resourceIdFor(courseId, x.title) === id);
  if (!c || !m) return undefined;
  const unit = Math.max(1, c.units.findIndex((u) => u.status === 'progress') + 1);
  return {
    id,
    courseId,
    title: m.title,
    kind: m.kind,
    meta: m.meta,
    added: m.added,
    unit,
    size: '1.2 MB',
    sections: [
      ['Overview', `${m.title}: what ${c.facultyShort} covers in this ${m.kind.toLowerCase()} and how it fits ${c.units[unit - 1]?.title ?? 'this unit'}.`],
      ['Key ideas', `The main definitions and the worked example from class. Example: the case ${c.facultyShort} solved on the board, step by step.`],
      ['Check yourself', 'Three short questions to try before the next class.'],
    ],
  };
}

/* ───────────── Learn with KAI and course tutor knowledge ───────────── */

export type TopicKnowledge = { re: RegExp; key: string; label: string; sessions: string[]; explain: string; simple: string; example: string; example2: string; summary: string; hindi: string };

export const knowledge: TopicKnowledge[] = [
  {
    re: /avl|rotation|balance factor|rebalanc|left-right|right-left|ll |rr /i, key: 'avl', label: 'AVL trees and rotations', sessions: ['l14'],
    explain: 'An AVL tree is a BST that rebalances itself. After each insert, check balance factors from the new node upwards. The first node at +2 or −2 is fixed with one of four rotations: LL and RR need a single rotation, LR and RL need a double rotation.',
    simple: 'Think of a see-saw. If one side of a node gets two levels heavier, the tree tips over, and a rotation lifts the middle key up so both sides are level again.',
    example: 'From Lecture 14: insert 10, 20, 30. The balance factor at 10 becomes −2 (right-right case). Rotate left at 10, and 20 becomes the root with 10 on the left and 30 on the right.',
    example2: 'Another one from the walk-through: insert 30, 10, 20. The new key is in the left child’s right subtree (left-right case). Rotate left at 10, then right at 30; 20 ends up as the root.',
    summary: 'AVL trees keep every balance factor at −1, 0 or +1. Four rotations (LL, RR, LR, RL) restore balance after an insert, so search stays O(log n).',
    hindi: 'AVL tree एक BST है जो खुद को balanced रखता है। Insert के बाद ऊपर की ओर balance factor देखें; जहाँ +2 या −2 मिले, वहाँ rotation करें। LL और RR में single rotation, LR और RL में double rotation लगता है।',
  },
  {
    re: /b-tree|btree|b tree|split|order-3|order 3|order-4/i, key: 'btree', label: 'B-trees', sessions: ['l15', 'l16'],
    explain: 'A B-tree stores many keys in each node so the tree stays shallow. Insert goes into a leaf; if the leaf is full it splits and pushes its middle key up. The tree only grows taller when the root splits, so all leaves stay at the same depth.',
    simple: 'Imagine a library shelf that holds three books. When a fourth arrives, you split the shelf in two and put a label for the middle book on the shelf above.',
    example: 'From Week 7 notes, page 4: insert 8 into the full order-3 node [5, 10]. Split into [5] and [10], and push 8 up to the parent.',
    example2: 'Another one: in an order-4 B-tree a node holds at most 3 keys. Inserting a fourth key into [2, 4, 6] splits it into [2] and [6] with 4 moving up.',
    summary: 'B-trees are wide, shallow search trees. Nodes hold up to m − 1 keys, full nodes split on insert, and the tree grows only at the root.',
    hindi: 'B-tree में हर node में कई keys होती हैं, इसलिए tree कम ऊँचा रहता है। Leaf भर जाए तो वह split होता है और बीच की key parent में जाती है। Tree तभी ऊँचा होता है जब root split होता है।',
  },
  {
    re: /bst|binary search tree|delete|successor|deletion/i, key: 'bst', label: 'Binary search trees', sessions: ['l13', 'lab6'],
    explain: 'In a BST, smaller keys go left and larger keys go right, so search discards one subtree at each step. Delete has three cases; a node with two children is replaced by its in-order successor, the smallest key in its right subtree.',
    simple: 'It’s like a guessing game: “higher or lower?” Each answer throws away half of what’s left, as long as the tree stays bushy.',
    example: 'From Lecture 13, slide 18: delete 30 from 50(30(20, 40), 70). 30 has two children, so its in-order successor 40 replaces it.',
    example2: 'Another one from Week 6 notes: delete 50 from 50(30, 70(60, 80)). The successor is 60, so 60 moves up and the old 60 leaf is removed.',
    summary: 'BSTs keep keys ordered left to right. Search and insert follow one path; delete has three cases; sorted input can make the tree a line.',
    hindi: 'BST में छोटी keys बाईं ओर और बड़ी keys दाईं ओर जाती हैं। दो children वाले node को delete करने पर उसकी जगह in-order successor आता है।',
  },
  {
    re: /travers|pre-order|in-order|post-order|level-order|preorder|inorder|postorder/i, key: 'trav', label: 'Tree traversals', sessions: ['l12'],
    explain: 'A traversal visits every node once. Pre-order visits the node, then left, then right. In-order visits left, node, right. Post-order visits left, right, node. Level-order uses a queue and visits one level at a time.',
    simple: 'A traversal is just an order for visiting every node. The only difference is when you write down the parent: first, in the middle, or last.',
    example: 'From the Lab 5 sheet: for A(B(D, E), C(, F)), pre-order gives A B D E C F and post-order gives D E B F C A.',
    example2: 'Another one: in-order traversal of the BST 4(2(1, 3), 6) gives 1 2 3 4 6, which is sorted.',
    summary: 'Four traversals: pre-, in-, post- and level-order. In-order of a BST is sorted; level-order needs a queue.',
    hindi: 'Traversal में हर node को एक बार visit करते हैं। फ़र्क सिर्फ़ इतना है कि parent को पहले, बीच में या आख़िर में लिखते हैं।',
  },
  {
    re: /stack|queue|circular|bracket/i, key: 'sq', label: 'Stacks and queues', sessions: ['l11'],
    explain: 'A stack is last in, first out: push and pop at the top. A queue is first in, first out: enqueue at the rear, dequeue at the front. A circular buffer wraps the rear index with modulo so the array is reused.',
    simple: 'A stack is a pile of plates. A queue is the canteen line.',
    example: 'From Week 4 notes: for ( [ ] ) push “(”, push “[”, pop on “]”, pop on “)”. The stack ends empty, so the brackets balance.',
    example2: 'Another one: in a circular queue of capacity 5, after the rear reaches index 4 the next enqueue goes to index 0.',
    summary: 'Stacks are LIFO, queues are FIFO; both run in O(1) per operation on an array or a linked list.',
    hindi: 'Stack LIFO है, जैसे प्लेटों का ढेर। Queue FIFO है, जैसे canteen की लाइन।',
  },
  {
    re: /linked list|node pointer|tail|head/i, key: 'll', label: 'Linked lists', sessions: ['l10'],
    explain: 'A linked list is a chain of nodes, each holding a value and a pointer to the next. Insert at the head is O(1); search is O(n). Deleting at the tail means stopping at the second-last node.',
    simple: 'A chain of boxes, each with an arrow to the next box.',
    example: 'From Lecture 10: deleting the tail of a one-node list makes the head itself NULL. That’s the case that cost marks in Assignment 1.',
    example2: 'Another one: inserting 5 at the head of 7 → 9 gives 5 → 7 → 9 by pointing the new node at 7 and moving the head.',
    summary: 'Linked lists trade O(1) head inserts for O(n) search; handle the empty and one-node cases.',
    hindi: 'Linked list डिब्बों की एक चेन है, हर डिब्बे में अगले डिब्बे का तीर होता है।',
  },
];

export const findKnowledge = (text: string) => knowledge.find((k) => k.re.test(text));
export const knowledgeByKey = (key: string) => knowledge.find((k) => k.key === key);

/** Course tutor MCQs (Quiz me). Each links to the session it came from. */
export type TutorQ = { key: string; q: string; o: string[]; a: number; ex: string; session: string; hard?: boolean };
export const tutorQuestions: TutorQ[] = [
  { key: 'avl', q: 'Insert 10, 20, 30 into an empty AVL tree. Which rotation fixes it?', o: ['Right rotation at 30', 'Left rotation at 10', 'Double rotation at 20', 'No rotation needed'], a: 1, ex: 'The balance factor at 10 becomes −2 (right-right case), so a single left rotation at 10 makes 20 the root.', session: 'l14' },
  { key: 'avl', q: 'Insert 30, 10, 20. Which case is this?', o: ['Left-left', 'Right-right', 'Left-right', 'Right-left'], a: 2, ex: '20 lands in the left child’s right subtree, so it is the left-right case: rotate left at 10, then right at 30.', session: 'l14', hard: true },
  { key: 'btree', q: 'In an order-4 B-tree, how many keys can a node hold at most?', o: ['2', '3', '4', '5'], a: 1, ex: 'A node of order m holds at most m − 1 keys, so 3.', session: 'l15' },
  { key: 'btree', q: 'When does a B-tree grow in height?', o: ['When any leaf splits', 'When the root splits', 'On every insert', 'When a node has one key'], a: 1, ex: 'Only a root split adds a level, which keeps every leaf at the same depth.', session: 'l15', hard: true },
  { key: 'bst', q: 'Deleting a BST node with two children: which key replaces it?', o: ['Its left child', 'Its in-order successor', 'The root', 'Its parent'], a: 1, ex: 'The in-order successor, the smallest key in the right subtree, keeps the BST order.', session: 'l13' },
  { key: 'trav', q: 'Which traversal of a BST gives the keys in sorted order?', o: ['Pre-order', 'In-order', 'Post-order', 'Level-order'], a: 1, ex: 'In-order visits left, node, right, which follows the BST order.', session: 'l12' },
];

/* ───────────── Practice bank (self-practice, ungraded) ───────────── */

export type Difficulty = 'easy' | 'medium' | 'hard';
export type PracticeQ = { id: string; unit: number; topic: string; diff: Difficulty; q: string; o: string[]; a: number; ex: string };

export const practiceTopics: { key: string; unit: number; label: string; session: string }[] = [
  { key: 'll', unit: 1, label: 'Lecture 10 · Linked lists', session: 'l10' },
  { key: 'sq', unit: 2, label: 'Lecture 11 · Stacks and queues', session: 'l11' },
  { key: 'trav', unit: 3, label: 'Lecture 12 · Tree traversals', session: 'l12' },
  { key: 'bst', unit: 3, label: 'Lecture 13 · Binary search trees', session: 'l13' },
  { key: 'avl', unit: 4, label: 'Lecture 14 · AVL trees and rotations', session: 'l14' },
  { key: 'btree', unit: 4, label: 'Week 7 notes · B-trees', session: 'l15' },
];

export const practiceBank: PracticeQ[] = [
  { id: 'p1', unit: 1, topic: 'll', diff: 'easy', q: 'Inserting at the head of a singly linked list takes…', o: ['O(1)', 'O(log n)', 'O(n)', 'O(n²)'], a: 0, ex: 'Only the new node’s next and the head pointer change.' },
  { id: 'p2', unit: 1, topic: 'll', diff: 'medium', q: 'Deleting the tail of a one-node list should leave the head as…', o: ['The same node', 'NULL', 'A dummy node', 'Its next node'], a: 1, ex: 'With one node, the tail is the head, so the head becomes NULL.' },
  { id: 'p3', unit: 1, topic: 'll', diff: 'hard', q: 'Which needs O(n) time in a singly linked list with only a head pointer?', o: ['Insert at head', 'Delete at head', 'Insert at tail', 'Read the head value'], a: 2, ex: 'Without a tail pointer you must walk the whole list to reach the end.' },
  { id: 'p4', unit: 2, topic: 'sq', diff: 'easy', q: 'A stack removes items in which order?', o: ['First in, first out', 'Last in, first out', 'Sorted order', 'Random order'], a: 1, ex: 'Stacks are LIFO: the last item pushed is popped first.' },
  { id: 'p5', unit: 2, topic: 'sq', diff: 'medium', q: 'In a circular queue of capacity 5, after rear = 4 the next enqueue goes to index…', o: ['5', '0', '1', 'It overflows'], a: 1, ex: 'The rear wraps with (rear + 1) mod 5 = 0, if that slot is free.' },
  { id: 'p6', unit: 2, topic: 'sq', diff: 'hard', q: 'Checking balanced brackets uses…', o: ['A queue', 'A stack', 'A heap', 'A hash table'], a: 1, ex: 'Push opening brackets and pop on each closing one; the stack must end empty.' },
  { id: 'p7', unit: 3, topic: 'trav', diff: 'easy', q: 'Which traversal visits children before their parent?', o: ['Pre-order', 'In-order', 'Post-order', 'Level-order'], a: 2, ex: 'Post-order visits both subtrees first, then the node.' },
  { id: 'p8', unit: 3, topic: 'trav', diff: 'medium', q: 'Level-order traversal uses a…', o: ['Stack', 'Queue', 'Heap', 'Array of flags'], a: 1, ex: 'FIFO keeps one level before the next.' },
  { id: 'p9', unit: 3, topic: 'trav', diff: 'hard', q: 'Pre-order of A(B(D, E), C(, F)) is…', o: ['D B E A C F', 'A B D E C F', 'D E B F C A', 'A B C D E F'], a: 1, ex: 'Node, left subtree, right subtree.' },
  { id: 'p10', unit: 3, topic: 'bst', diff: 'easy', q: 'Worst-case search time in a plain BST is…', o: ['O(1)', 'O(log n)', 'O(n)', 'O(n log n)'], a: 2, ex: 'Sorted input makes the tree a line.' },
  { id: 'p11', unit: 3, topic: 'bst', diff: 'medium', q: 'Deleting a node with two children: which key replaces it?', o: ['Its left child', 'Its in-order successor', 'Its parent', 'The root'], a: 1, ex: 'The smallest key in the right subtree keeps the order.' },
  { id: 'p12', unit: 3, topic: 'bst', diff: 'medium', q: 'Inserting 40 into 50(30, 70) places 40 as…', o: ['Left child of 30', 'Right child of 30', 'Left child of 70', 'New root'], a: 1, ex: '40 < 50 goes left; 40 > 30 goes right.' },
  { id: 'p13', unit: 3, topic: 'bst', diff: 'hard', q: 'Delete 50 from 50(30, 70(60, 80)). The new root is…', o: ['30', '60', '70', '80'], a: 1, ex: 'The in-order successor of 50 is 60.' },
  { id: 'p14', unit: 4, topic: 'avl', diff: 'easy', q: 'Allowed balance factors in an AVL tree are…', o: ['0 only', '−1, 0, +1', '−2 to +2', 'Any value'], a: 1, ex: 'Anything at ±2 triggers a rotation.' },
  { id: 'p15', unit: 4, topic: 'avl', diff: 'easy', q: 'Insert 10, 20, 30. Which rotation fixes it?', o: ['Right at 30', 'Left at 10', 'Double at 20', 'None'], a: 1, ex: 'Right-right case: single left rotation at 10.' },
  { id: 'p16', unit: 4, topic: 'avl', diff: 'medium', q: 'Insert 30, 10, 20. Which case is it?', o: ['Left-left', 'Right-right', 'Left-right', 'Right-left'], a: 2, ex: 'The new key is in the left child’s right subtree.' },
  { id: 'p17', unit: 4, topic: 'avl', diff: 'medium', q: 'How many rotations can one AVL insert need at most?', o: ['One single or one double', 'One per level', 'Two doubles', 'None'], a: 0, ex: 'Fixing the first unbalanced node restores the whole path.' },
  { id: 'p18', unit: 4, topic: 'avl', diff: 'hard', q: 'After inserting 10, 20, 30, 25, 28, which key sits between 25 and 30?', o: ['20', '25', '28', '10'], a: 2, ex: 'The left-right fix at 30 moves 28 up.' },
  { id: 'p19', unit: 4, topic: 'avl', diff: 'hard', q: 'A node has left height 3 and right height 1. Its balance factor is…', o: ['−2', '+2', '+1', '4'], a: 1, ex: 'Left minus right: 3 − 1 = +2, so it is unbalanced.' },
  { id: 'p20', unit: 4, topic: 'btree', diff: 'easy', q: 'Why do databases use B-trees?', o: ['They are binary', 'Fewer disk reads: wide and shallow', 'They never split', 'They store no keys in leaves'], a: 1, ex: 'Many keys per node keep the tree shallow.' },
  { id: 'p21', unit: 4, topic: 'btree', diff: 'medium', q: 'Maximum keys in a node of an order-4 B-tree?', o: ['2', '3', '4', '5'], a: 1, ex: 'Order m holds at most m − 1 keys.' },
  { id: 'p22', unit: 4, topic: 'btree', diff: 'medium', q: 'Insert 8 into the full order-3 node [5, 10]. Which key moves up?', o: ['5', '8', '10', 'None'], a: 1, ex: 'Split into [5] and [10], push the middle key 8 up.' },
  { id: 'p23', unit: 4, topic: 'btree', diff: 'hard', q: 'A B-tree grows taller when…', o: ['Any leaf splits', 'The root splits', 'A key is deleted', 'Every insert'], a: 1, ex: 'Only a root split adds a level.' },
  { id: 'p24', unit: 4, topic: 'btree', diff: 'hard', q: 'In a B-tree, all leaves are…', o: ['At the same depth', 'Sorted by height', 'Full', 'Empty'], a: 0, ex: 'Growth only at the root keeps leaves level.' },
];

export type PracticeAnswer = { id: string; pick: number };
export type PracticeRun = { id: string; courseId: string; when: string; unit: number; topic: string; diff: string; answers: PracticeAnswer[]; score: number; n: number };

export const seedPracticeHistory: PracticeRun[] = [
  { id: 'ph1', courseId: 'cs-601', when: 'Tue 1 Dec', unit: 3, topic: 'bst', diff: 'any', n: 4, score: 2, answers: [{ id: 'p10', pick: 2 }, { id: 'p11', pick: 0 }, { id: 'p12', pick: 1 }, { id: 'p13', pick: 2 }] },
  { id: 'ph2', courseId: 'cs-601', when: 'Sun 29 Nov', unit: 4, topic: 'btree', diff: 'any', n: 3, score: 1, answers: [{ id: 'p20', pick: 1 }, { id: 'p21', pick: 2 }, { id: 'p22', pick: 0 }] },
  { id: 'ph3', courseId: 'cs-601', when: 'Thu 26 Nov', unit: 3, topic: 'trav', diff: 'any', n: 3, score: 3, answers: [{ id: 'p7', pick: 2 }, { id: 'p8', pick: 1 }, { id: 'p9', pick: 1 }] },
];

/* ───────────── Grades, topic strengths, quiz review ───────────── */

export type GradeItem = { id: string; title: string; type: 'Quiz' | 'Assignment' | 'Lab' | 'Exam'; weight: number; due: string; avg?: string; mine?: number; of: number; status: 'released' | 'open' | 'upcoming'; reviewable?: boolean };
export const dsGrades: GradeItem[] = [
  { id: 'q1', title: 'Quiz 1 · Foundations', type: 'Quiz', weight: 5, due: '20 Aug', avg: '7.2 / 10', mine: 8, of: 10, status: 'released' },
  { id: 'a1', title: 'Assignment 1 · Linked list implementation', type: 'Assignment', weight: 10, due: '2 Nov', avg: '15.8 / 20', mine: 18, of: 20, status: 'released' },
  { id: 'q2', title: 'Quiz 2 · Stacks and queues', type: 'Quiz', weight: 5, due: '9 Nov', avg: '6.9 / 10', mine: 7.5, of: 10, status: 'released' },
  { id: 'lr', title: 'Lab record · Units 1 and 2', type: 'Lab', weight: 10, due: '13 Nov', avg: '8.1 / 10', mine: 9, of: 10, status: 'released' },
  { id: 'q3', title: 'Quiz 3 · Search trees and B-tree basics', type: 'Quiz', weight: 5, due: '27 Nov', avg: '6.1 / 10', mine: 5, of: 10, status: 'released', reviewable: true },
  { id: 'a2', title: 'Assignment 2 · Trees & searching', type: 'Assignment', weight: 15, due: '6 Dec', of: 40, status: 'open' },
  { id: 'q4', title: 'Quiz 4 · Balanced trees', type: 'Quiz', weight: 5, due: '3 Dec', of: 10, status: 'upcoming' },
  { id: 'mid', title: 'Mid-semester examination', type: 'Exam', weight: 20, due: '9 Dec', of: 50, status: 'upcoming' },
  { id: 'end', title: 'End-semester examination', type: 'Exam', weight: 25, due: '2 Feb', of: 100, status: 'upcoming' },
];

export function runningTotal(items: GradeItem[]) {
  const rel = items.filter((g) => g.status === 'released' && g.mine !== undefined);
  const w = rel.reduce((n, g) => n + g.weight, 0);
  const got = rel.reduce((n, g) => n + ((g.mine ?? 0) / g.of) * g.weight, 0);
  return { pct: w ? (got / w) * 100 : 0, assessed: w };
}

/** Same rules the lecturer sees (Faculty › My Students). Own values only. */
export const standing = { missedOfLast3: 0, inactiveDays: 1, firstAttempt: 68, good4: 3, weeksActive: 4, quizTimeOk: true };

export const topicStrengths: { key: string; label: string; pct: number; unit: number }[] = [
  { key: 'btree', label: 'B-tree basics', pct: 40, unit: 4 },
  { key: 'bst', label: 'BST insert and delete', pct: 60, unit: 3 },
  { key: 'sq', label: 'Stacks and queues', pct: 75, unit: 2 },
  { key: 'trav', label: 'Tree traversals', pct: 82, unit: 3 },
  { key: 'll', label: 'Linked lists', pct: 88, unit: 1 },
];

export type ReviewQ = { no: number; q: string; mine: string; correct: string; got: number; of: number; note: string; topic: string; reviewTo: string; reviewLabel: string };
export const quizReviews: Record<string, ReviewQ[]> = {
  q3: [
    { no: 1, q: 'What is the worst-case search time in a BST with n keys?', mine: 'O(n)', correct: 'O(n)', got: 2, of: 2, note: 'Right. Sorted input makes the tree a line.', topic: 'bst', reviewTo: 'sessions/l13', reviewLabel: 'Review Lecture 13' },
    { no: 2, q: 'Deleting a node with two children: which key replaces it?', mine: 'Its left child', correct: 'Its in-order successor', got: 0, of: 2, note: 'Replacing with the left child can break the BST order. Use the smallest key in the right subtree.', topic: 'bst', reviewTo: 'sessions/l13', reviewLabel: 'Review Lecture 13' },
    { no: 3, q: 'How many keys can a node of an order-4 B-tree hold at most?', mine: '4', correct: '3', got: 0, of: 2, note: 'Order m means at most m children and m − 1 keys.', topic: 'btree', reviewTo: 'resources/wk7', reviewLabel: 'Review Week 7 notes' },
    { no: 4, q: 'When does a B-tree grow in height?', mine: 'When a leaf splits', correct: 'When the root splits', got: 1, of: 2, note: 'A leaf split pushes a key up; only a root split adds a level. Half marks for the split idea.', topic: 'btree', reviewTo: 'resources/wk7', reviewLabel: 'Review Week 7 notes' },
    { no: 5, q: 'Which traversal of a BST lists keys in sorted order?', mine: 'In-order', correct: 'In-order', got: 2, of: 2, note: 'Right.', topic: 'trav', reviewTo: 'sessions/l12', reviewLabel: 'Review Lecture 12' },
  ],
};

/* ───────────── Discussion forum ───────────── */

export type Post = { who: string; initials: string; role?: 'Faculty' | 'You'; when: string; body: string };
export type Thread = { id: string; courseId: string; title: string; tag: string; pinned?: boolean; graded?: boolean; locked?: boolean; unread?: boolean; posts: Post[] };

export const dsThreads: Thread[] = [
  {
    id: 't-avl', courseId: 'cs-601', title: 'Lecture 14 · AVL rotations: post your doubts here', tag: 'Unit 4', pinned: true, graded: true,
    posts: [
      { who: 'Dr. Meera Iyer', initials: 'MI', role: 'Faculty', when: '2 days ago', body: 'Use this thread for anything from Monday’s lecture. Paste the tree you are tracing and say where your reasoning stalls. A half-worked attempt is much easier to help with. Two marks per substantive post, up to ten.' },
      { who: 'Meera Joshi', initials: 'MJ', when: '1 day ago', body: 'For 30, 10, 20, why can’t I just rotate right at 30? My tree ends up with 10 at the root and 20 on the wrong side.' },
      { who: 'Dr. Meera Iyer', initials: 'MI', role: 'Faculty', when: '22 hours ago', body: 'Because 20 is in 10’s right subtree: that’s the left-right case. A single right rotation moves the problem instead of fixing it. Rotate left at 10 first, then right at 30.' },
      { who: 'Diya Krishnan', initials: 'DK', when: '19 hours ago', body: 'After 10, 20, 30, 25, 28 I get 20 at the root with 28 between 25 and 30. Can someone confirm?' },
      { who: 'Farhan Qureshi', initials: 'FQ', when: '17 hours ago', body: 'Diya, that matches mine. 30 goes left-right after 28, so 28 moves up.' },
      { who: 'Ishita Rao', initials: 'IR', when: '6 hours ago', body: 'Is the height of a single-node tree 0 or 1? The slides say 0 but the lab sheet uses 1.' },
    ],
  },
  { id: 't-q4', courseId: 'cs-601', title: 'Is Quiz 4 open-book?', tag: 'Quiz', unread: true, posts: [{ who: 'Arjun R', initials: 'AR', role: 'You', when: '5 hours ago', body: 'Is Quiz 4 on Thursday open-book, or do we need to know the rotations by heart?' }, { who: 'Rohan M', initials: 'RM', when: '4 hours ago', body: 'Last year it was closed-book, but I’m not sure about this year.' }] },
  { id: 't-bst', courseId: 'cs-601', title: 'BST delete: successor or predecessor?', tag: 'Unit 3', posts: [{ who: 'Priya N', initials: 'PN', when: '3 days ago', body: 'Can we use the in-order predecessor instead of the successor when deleting a node with two children?' }, { who: 'Dr. Meera Iyer', initials: 'MI', role: 'Faculty', when: '3 days ago', body: 'Yes, either keeps the order. For the assignment, use the successor so your output matches the test cases.' }] },
  { id: 't-split', courseId: 'cs-601', title: 'Sharing my B-tree split sketch', tag: 'Unit 4', posts: [{ who: 'Kabir S', initials: 'KS', when: '2 days ago', body: 'I drew the order-3 insert from Week 7 notes step by step. The trick for me was writing the middle key on a sticky note before splitting.' }] },
  { id: 't-lab', courseId: 'cs-601', title: 'Lab 1 machines missing gcc?', tag: 'Lab', locked: true, posts: [{ who: 'Farhan Qureshi', initials: 'FQ', when: '3 days ago', body: 'Machines 12 to 15 in Lab 1 don’t have gcc.' }, { who: 'Dr. Meera Iyer', initials: 'MI', role: 'Faculty', when: '3 days ago', body: 'Fixed by IT this morning. Locking this thread.' }] },
];

export const threadsFor = (courseId: string): Thread[] =>
  courseId === 'cs-601'
    ? dsThreads
    : [{ id: `${courseId}-t1`, courseId, title: 'Questions about this week’s lecture', tag: 'General', pinned: true, posts: [{ who: studentCourses.find((c) => c.id === courseId)?.faculty ?? 'Lecturer', initials: 'LC', role: 'Faculty', when: '2 days ago', body: 'Post your questions about this week here. Show what you tried.' }] }];

/** KAI summary of a thread. Built only from the posts; never lists who hasn't posted. */
export function threadSummary(t: Thread): { text: string; sources: string[]; tag?: string }[] {
  const students = t.posts.filter((p) => p.role !== 'Faculty');
  const fac = t.posts.filter((p) => p.role === 'Faculty');
  const out: { text: string; sources: string[]; tag?: string }[] = [];
  if (students.length)
    out.push({ text: `${students.length} student post${students.length === 1 ? '' : 's'} in this thread; the most recent is from ${students[students.length - 1].who}.`, sources: [...new Set(students.map((p) => p.who))] });
  if (t.id === 't-avl') {
    out.push({ text: 'Most questions are about telling the left-right case from left-left. Dr. Iyer’s answer: check which subtree of the child the new key went into.', sources: ['Meera Joshi', 'Dr. Meera Iyer'] });
    out.push({ text: 'Two students agree on the final tree for 10, 20, 30, 25, 28: 20 at the root, 28 between 25 and 30.', sources: ['Diya Krishnan', 'Farhan Qureshi'] });
  }
  const last = t.posts[t.posts.length - 1];
  if (last && last.role !== 'Faculty') out.push({ text: 'The latest post is from a student and has no faculty reply yet.', sources: [last.who], tag: 'Unanswered' });
  else if (fac.length) out.push({ text: 'The lecturer has answered the latest question.', sources: [fac[fac.length - 1].who] });
  return out;
}

/* ───────────── Study plan and goals ───────────── */

export type TaskKind = 'exam' | 'goal' | 'other';
/** `kai`: added from Study planning with KAI (shows “Planned with KAI”). `type`: what the block is (Practice, Flashcards…). */
export type PlanTask = { id: string; title: string; iso: string; time: string; mins: number; kind: TaskKind; course?: string; goalId?: string; done?: boolean; to?: string; kai?: boolean; type?: string };
export type Goal = { id: string; title: string; courseId: string; kind: string; target: string; mins: number; days: string[]; format: string; crit: string; status: 'active' | 'done' };

export const seedTasks: PlanTask[] = [
  { id: 'st1', title: 'Re-read Lecture 13 · BST delete', iso: '2026-11-30', time: '18:30', mins: 30, kind: 'other', course: 'CS-601', done: true, to: '/student/courses/cs-601/sessions/l13' },
  { id: 'st2', title: 'Read Week 7 notes · B-trees', iso: '2026-11-30', time: '19:30', mins: 30, kind: 'exam', course: 'CS-601', to: '/student/courses/cs-601/resources/wk7' },
  { id: 'st3', title: 'Practise BST deletion with KAI', iso: '2026-12-01', time: '19:00', mins: 20, kind: 'other', course: 'CS-601', to: '/student/courses/cs-601/practice?topic=bst' },
  { id: 'st4', title: 'OS deadlocks practice set', iso: '2026-12-01', time: '20:00', mins: 30, kind: 'exam', course: 'CS-602', done: true, to: '/student/courses/cs-602' },
  { id: 'st5', title: 'Watch Lecture 14 from 18:40', iso: '2026-12-02', time: '18:00', mins: 30, kind: 'other', course: 'CS-601', to: '/student/courses/cs-601/sessions/l14' },
  { id: 'st6', title: 'Computer Networks flashcards · unit 3', iso: '2026-12-03', time: '18:30', mins: 20, kind: 'exam', course: 'CS-604', to: '/student/courses/cs-604?kai=cards' },
  { id: 'st7', title: 'Add empty-tree tests · Trees & searching', iso: '2026-12-05', time: '10:00', mins: 45, kind: 'other', course: 'CS-601', to: '/student/courses/cs-601?tab=assignments' },
];

export const deadlines: { iso: string; label: string }[] = [
  { iso: '2026-12-04', label: 'CN quiz · CS-604' },
  { iso: '2026-12-06', label: 'Trees & searching · CS-601' },
  { iso: '2026-12-03', label: 'Quiz 4 · CS-601' },
  { iso: '2026-12-04', label: 'Scheduler sim · CS-602' },
  { iso: '2026-12-09', label: 'DS mid-sem · CS-601' },
];

export type GoalSuggestion = {
  id: string;
  category: string;
  icon: 'exam' | 'book' | 'task' | 'trend-up' | 'plus';
  title: string;
  why: string;
  kind: 'exam' | 'topic' | 'assignment' | 'performance' | 'custom';
  topic?: string;
  target: string; // ISO
  crit: string;
  evidence: string[];
};

export const goalSuggestions: GoalSuggestion[] = [
  { id: 'exam', category: 'Prepare for a quiz or exam', icon: 'exam', title: 'Prepare for the Data Structures mid-sem (Wed 9 Dec)', why: '14 days away, covering Units 1 to 4. Your weakest topic is B-tree basics (Quiz 3) and 3 Unit 4 sessions are left.', kind: 'exam', topic: 'btree', target: '2026-12-08', crit: 'Score 70% or more on a timed practice paper for Units 1 to 4', evidence: ['Mid-sem date: Wed 9 Dec, 10:00 (exam timetable)', 'Quiz 3 released result: 5 of 10, B-tree and BST delete answers missed', 'Lecture 14 in progress, recording stopped at 18:40', 'Your free evenings after classes, Mon to Sat'] },
  { id: 'btree', category: 'Improve understanding of a topic', icon: 'book', title: 'Understand B-tree insertion and splits', why: 'Quiz 3: 2 B-tree answers to revisit in your released results, and Quiz 4 on Thu 3 Dec covers B-trees.', kind: 'topic', topic: 'btree', target: '2026-12-02', crit: 'Answer at least 4 of 5 questions on B-tree insert correctly in a final check', evidence: ['Quiz 3: questions 3 and 4 on B-trees (1 of 4 marks)', '1 KAI practice session on B-trees: 1 of 3 correct, not counted', 'Week 7 notes published Mon 30 Nov'] },
  { id: 'avl', category: 'Improve understanding of a topic', icon: 'book', title: 'Master AVL rotations', why: 'Lecture 14 is in progress (stopped at 18:40) and Quiz 4 on Thu 3 Dec tests rotations.', kind: 'topic', topic: 'avl', target: '2026-12-02', crit: 'Answer at least 4 of 5 questions on AVL rotations correctly in a final check', evidence: ['Lecture 14 status: in progress, recording stopped at 18:40', 'Lab 7 on Mon 7 Dec uses rotations', 'No AVL practice yet'] },
  { id: 'assign', category: 'Complete an assignment on time', icon: 'task', title: 'Submit Trees & searching on time', why: 'Due Sun 6 Dec, 23:59, worth 40 marks. The checklist still misses test cases for an empty tree.', kind: 'assignment', topic: 'bst', target: '2026-12-06', crit: 'Submitted before Sun 6 Dec, 23:59 with every checklist item ticked', evidence: ['Assignment brief and rubric from Dr. Iyer', 'Your checklist: 3 of 4 items done', 'Assignment 1 feedback: one-node tail delete case missed'] },
  { id: 'perf', category: 'Maintain or improve performance', icon: 'trend-up', title: 'Keep Data Structures above 80%', why: 'Running total 80.7% across the 35% assessed so far. The assignment and Quiz 4 come next.', kind: 'performance', topic: 'avl', target: '2026-12-03', crit: 'Running total still 80% or more after Quiz 4 is released', evidence: ['5 released results from Dr. Iyer', 'Next: Trees & searching (15%), Quiz 4 (5%)'] },
  { id: 'custom', category: 'Create a custom goal', icon: 'plus', title: 'Your own goal', why: 'Write the goal, then KAI plans the tasks.', kind: 'custom', target: '2026-12-02', crit: '', evidence: ['Your timetable and free evenings', 'Your deadlines this week'] },
];

export type DraftTask = { title: string; mins: number; iso: string; alts: string[] };

/** KAI's 6-task plan for a goal (sample logic: same shape for every goal, topic-specific wording). */
export function draftTasksFor(s: GoalSuggestion, title: string): Omit<DraftTask, 'iso'>[] {
  const k = knowledgeByKey(s.topic ?? 'avl');
  const label = s.kind === 'custom' ? title : k?.label ?? title;
  const sess = k ? findSession('cs-601', k.sessions[0]) : undefined;
  if (s.kind === 'exam')
    return [
      { title: 'Finish Lecture 14 from 18:40 (AVL rotations)', mins: 30, alts: ['Read Lecture 14 slides instead', 'Read the recording summary instead'] },
      { title: 'Worked examples: B-tree insert and split', mins: 30, alts: ['Watch the B-tree part of Lecture 15 instead'] },
      { title: 'Practise Units 3 and 4 with KAI, 10 questions', mins: 20, alts: ['Make flashcards for Units 3 and 4 instead'] },
      { title: 'Revise Units 1 and 2 from your one-page summaries', mins: 30, alts: ['Practise Units 1 and 2 with KAI instead'] },
      { title: 'Practise the questions you missed', mins: 20, alts: ['Review Quiz 3 instead'] },
      { title: 'Final check: timed practice paper, Units 1 to 4', mins: 45, alts: ['Untimed practice paper instead'] },
    ];
  if (s.kind === 'assignment')
    return [
      { title: 'Re-read the rubric and your checklist', mins: 15, alts: ['Ask KAI to check your draft against the rubric instead'] },
      { title: 'Write empty-tree and one-node test cases', mins: 30, alts: ['Review Assignment 1 feedback first instead'] },
      { title: 'Explain the time complexity of each operation in your report', mins: 30, alts: ['Re-read Lecture 13 slides instead'] },
      { title: 'Run all tests and fix failures', mins: 30, alts: ['Ask in the course forum instead'] },
      { title: 'Check the report is under 4 pages', mins: 15, alts: [] },
      { title: 'Final check: submit before 23:59', mins: 10, alts: [] },
    ];
  return [
    { title: sess?.recorded ? `Watch ${sess.kind} ${sess.id.replace(/\D/g, '')} on ${label}` : `Read the notes on ${label}`, mins: 30, alts: ['Read the slides instead', 'Read the recording summary instead'] },
    { title: `Worked example: ${label}`, mins: 30, alts: ['Ask the course tutor for another example instead'] },
    { title: `Practise ${label} with KAI, 5 questions`, mins: 20, alts: ['Make flashcards instead'] },
    { title: `Checkpoint: explain ${label} in three lines`, mins: 15, alts: ['Explain it to a classmate instead'] },
    { title: 'Practise the questions you missed', mins: 20, alts: ['Review Quiz 3 instead'] },
    { title: `Final check: 5 questions on ${label}`, mins: 20, alts: [] },
  ];
}

/* ───────────── Recommended next steps (Home) ───────────── */

export type NextStep = { id: string; tag: string; title: string; why: string; action: string; to: string; primary?: boolean };
export const nextStepsAll: NextStep[] = [
  { id: 'exam', tag: 'Exam focus', title: 'Start revision for the Data Structures mid-sem', why: 'The mid-sem is Wed 9 Dec, 7 days away. Spreading Units 1 to 4 over the days left avoids a last-minute cram.', action: 'Plan my revision with KAI', to: '/student/study-plan/new?goal=midsem', primary: true },
  { id: 'weak', tag: 'Weakest topic', title: 'Revisit B-tree basics (CS-601)', why: 'Quiz 3: 2 of your B-tree answers need another look, and Quiz 4 on Thu 3 Dec covers B-trees.', action: 'Practise', to: '/student/courses/cs-601/practice?topic=btree' },
  { id: 'lab', tag: 'Next lab', title: 'Lab 7 · AVL insertion in C (CS-601)', why: 'Lab is Mon 7 Dec, 14:00 in Lab 1. Read the Lab 7 sheet first; the lab record is assessed.', action: 'Open session', to: '/student/courses/cs-601/sessions/lab7' },
];

/* ───────────── Date helpers ───────────── */

const WD = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];
const MO = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
export const toDate = (iso: string) => new Date(`${iso}T00:00:00`);
export const isoOf = (d: Date) => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
export const addDays = (iso: string, n: number) => {
  const d = toDate(iso);
  d.setDate(d.getDate() + n);
  return isoOf(d);
};
export const dayLabel = (iso: string) => {
  const d = toDate(iso);
  return `${WD[d.getDay()]} ${d.getDate()} ${MO[d.getMonth()]}`;
};
export const weekdayOf = (iso: string) => WD[toDate(iso).getDay()];
export const mondayOf = (iso: string) => {
  const d = toDate(iso);
  const back = (d.getDay() + 6) % 7;
  d.setDate(d.getDate() - back);
  return isoOf(d);
};
export const fmtClock = (sec: number) => `${Math.floor(sec / 60)}:${String(Math.floor(sec % 60)).padStart(2, '0')}`;
