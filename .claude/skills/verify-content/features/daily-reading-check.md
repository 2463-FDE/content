# Daily reading and its check

A day page such as Week 1 Day 1 holds the reading, a sticky diagram that follows the scroll, and activity cards. The "Comprehension check" card opens a dialog of questions that grade as the learner answers, and the result is saved for the progress views.

## Sub-features

- `day-read` shows the day's reading and diagram once signed in.
- `check-open` opens the check from its activity card.
- `check-grade` marks the chosen option right or wrong and shows the explanation.
- `check-save` stores the result under `fde_results` for that page.
- `check-count` shows "n/total answered" as the learner goes.

## How to get to it (user POV)

- Open `weeks/w01/d1.html` (from the hub, choose Week 1 Day 1).
- Choose the "Comprehension check" card near the end of the day.

## Driving it with control.mjs

Preconditions:

- `doctor` passes. Use `--sign-in`, because the card hides the page.

- **Open the check.** `drive --path weeks/w01/d1.html --sign-in --step 'click css="[data-modal=quiz-modal]"' --step 'expect role=heading name="Check your understanding"' --step 'aria name=check-open'`.
- **Answer right.** Add `--step 'click role=button name="Conversation history filled the window and pushed the early system instructions out"' --step 'expect text="1/6 answered"' --step 'shot name=graded'`. The chosen option shows as correct and its explanation appears.
- **Saved result.** Add `--step 'storage key=fde_results'`. `run.json` shows a record for this page.
- **Answer wrong.** In a new drive, choose another option for the first question and check that the right option is still marked.

## Gotchas

- The first question's text comes from the page's `window.QUIZ`. If a lesson edit changes it, update this file in the same PR.
- Questions grade on click and lock. A second answer in the same drive does nothing, so start a new drive for the wrong-answer case.
- "1/6 answered" counts only this page's questions. Some day pages have more than one check.
