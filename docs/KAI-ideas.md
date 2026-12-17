# KAI: ideas to make it more useful

A plan for growing KAI in the Vedhra faculty and student portals. It follows the five AI layers and guardrails in DESIGN.md §2: KAI drafts and the person decides, every answer shows its source, students only get coaching (never graded work), and nothing is sent without a confirm.

Status: **Built** = in the prototype now · **Next** = small, high value · **Later** = needs product or integration work.

---

## 1. Principles that make AI usable

1. **Ask before generating, but only what matters.** Guided builders ask 4–6 tap-to-answer questions, each with a suggested default ("Use KAI's pick"), so the fastest path is a few taps. *Built: KAI guided builder.*
2. **Show the plan before doing the work.** "Here's what I'll make", with every choice changeable. *Built.*
3. **Show the work while it runs.** Visible steps ("Read Lecture 14 · Checked the timetable"). *Built in task panels and builders.*
4. **Edit, don't accept or reject.** Keep, remove or regenerate one item; undo after confirm. *Built for quiz questions and task panels; extend everywhere.*
5. **Everything has a source.** Page-level citations, "What KAI used", and "I won't guess" when the material doesn't cover it. *Built.*
6. **KAI meets you where you are.** Floating chat above the Ask KAI button, scoped to the page; raise requests in place. *Built.*
7. **Remember preferences, not people.** KAI remembers settings ("my quizzes are usually 10 MCQs, medium") and can forget them in one click; it never builds profiles from wellbeing data. *Next.*

## 2. Faculty

| Idea | What KAI does | Status |
|---|---|---|
| Quiz generator | Lessons, question types, difficulty, count, thinking level, extras → editable questions with sources | Building now |
| Session plan from material | Session, materials, duration, style, activities, level → timed agenda | Building now |
| Assignment and rubric | Lessons, type, difficulty, effort, outcomes → brief + rubric | Building now |
| Question paper builder | Blueprint by unit × marks × Bloom level, checks the outcome coverage the university needs, flags repeats from past papers | Next |
| Difficulty calibration | After a quiz: "Q4 was missed by 70%, too hard or badly worded?" with the rewrite drafted | Next |
| Misconception radar | Clusters wrong answers and discussion questions into 2–3 misconceptions, then drafts a 5-minute fix for the next class | Next |
| Personalised practice (class) | One click: each student gets 3 practice questions on their own weak topic; faculty approve the set | Next |
| Lesson recap for absentees | After a session: drafted recap with slides and the board summary for students who missed it | Next |
| Accessibility pass | Checks slides and handouts for alt text, reading level and contrast; offers simplified versions | Later |
| Rubric-based feedback drafts | Drafts comments per criterion for each submission; faculty edit and release | Built (Evaluate) · extend |
| Teaching-time saver report | Weekly: "KAI saved you ~3 h: 2 quizzes, 18 feedback drafts" | Later |
| Co-teaching sync | Merges plans across faculty teaching the same course and flags gaps or overlaps | Later |

## 3. Students

| Idea | What KAI does | Status |
|---|---|---|
| Practice quiz | Units, types, difficulty or adaptive, count, feedback mode → take it in place | Building now |
| Flashcards | Units, count, style → flip and spaced review | Building now |
| One-page summary | Units, length, style, focus → summary with page sources | Building now |
| Practice paper | Matches the real paper's format and timing | Building now |
| Spaced repetition | Brings back cards and questions you missed, a little each day, inside the Day brief | Next |
| Explain it another way | Same idea as an analogy, a diagram description, a worked example or a simpler version | Next |
| Doubt to lecturer | When KAI can't answer from the material, drafts a short, specific question for office hours | Next |
| Rubric self-check | Paste a draft and KAI marks the rubric items present or missing, without rewriting it | Built (checklist) · extend |
| Exam-week autopilot | Rebuilds the study plan daily from what you actually finished | Next |
| Career fit from coursework | Links verified projects and grades to roles, and says what's missing | Built (Job match) · extend |
| Group work helper | Splits tasks fairly, finds a common free slot, keeps meeting notes | Later |
| Wellbeing-aware pacing | If you choose to share "rough week", KAI lightens the plan and suggests support | Later, opt-in only |
| Voice and mobile | Ask by voice on the go; offline flashcards | Later |

## 4. Across both portals

- **Universal "/" commands**: /quiz, /plan, /summary, /request, /remind in any KAI box. *Next.*
- **Draft inbox**: one place for every KAI draft waiting for your OK, across pages. *Next.*
- **Undo history**: everything KAI did for you in the last 24 hours, undoable. *Next.*
- **Quality feedback**: thumbs up or down plus "what was wrong" on every answer, which tunes the prompts. *Next.*
- **Confidence labels**: "From the syllabus" vs "Inferred from 2 sources". *Next.*
- **Admin view**: how much KAI is used per course and where answers failed, so material gaps get fixed. *Later.*
- **Language**: answers in English, Hindi or Kannada, with technical terms kept. *Later.*

## 5. Guardrails to keep (non-negotiable)

- KAI never writes graded student work, never changes marks, never reveals question papers.
- Student answers come only from published material and the student's own records.
- Wellbeing data is never used for academics unless the student turns it on.
- Nothing is sent, booked, paid or published without a confirm; payments happen on the bank's page.
- Data is never used to train models; memory can be cleared.

## 6. Suggested order

1. Finish the guided builders (in progress) and apply the same pattern to the question paper builder.
2. Draft inbox + undo history (trust and control).
3. Misconception radar + difficulty calibration (closes the loop between student answers and teaching).
4. Spaced repetition + exam-week autopilot (daily student value).
5. Quality feedback + confidence labels (measure and improve).
