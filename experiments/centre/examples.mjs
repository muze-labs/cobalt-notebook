import { saveArticle } from './library.mjs';

// Dates are relative to the trial's first December. A blank date means
// nobody has checked this revision yet.
const samples = [
  ['Engineering', 'Ada', '12-15', '12-15', 'When is a file really saved?',
    'Tell a successful save from a tab that still remembers your last edit.',
    'Give a colleague the file and nothing else. Close every tab that had it open. Ask your colleague to read back the detail you changed, offline.\n\nIf it is missing, keep both files. Write down which one they opened and what they saw.',
    'Move the museum visit from Tuesday to Wednesday. Which day should we book the bus?'],
  ['Design', 'Ben', '12-14', '', 'A better first question for a prototype',
    'Watch where someone starts before you show them the controls.',
    'Describe the situation in a sentence. Put the prototype in front of someone, then wait. Record their first question in their own words.\n\nIf they look to you for instructions, ask what they expected to find.'],
  ['Team', 'Liv', '12-12', '12-13', 'Handing over a project on Friday',
    'Give the next person a small piece of work they can finish independently.',
    'Leave the last decision, the smallest next task and a way to check the outcome. Link to the exact version you tried.\n\nAsk your colleague to pick up the task while you are still available. Keep the question they ask first.'],
  ['Engineering', 'Ben', '12-10', '', 'A save test for slow connections', '',
    'Try saving a change on the train. Disconnect before the confirmation arrives. Can you tell whether it is safe to close the tab?'],
  ['Design', 'Liv', '12-08', '12-09', 'Writing an error people can act on',
    'Name what survived and give the reader a useful next action.',
    'When something goes wrong, start with the consequence for the person doing the work. Offer a way to recover in the same place.',
    'Your text is still in this tab. Download a copy before closing.'],
  ['Engineering', 'Ada', '11-20', '', 'Keyboard checks before release',
    'Try the whole task with the mouse out of reach.',
    'Start at the address bar. Follow focus through the page, open a dialog and cancel it. Can you resume at the same place? Repeat at twice your usual zoom.'],
  ['Team', 'Liv', '11-12', '', 'What belongs in a decision note?', '',
    'Record the problem, the choice and the evidence that would make you reconsider. Add a link from the next place where someone will face that choice.'],
  ['Design', 'Ben', '10-06', '10-08', 'Test a long name on a small screen',
    'Check wrapping, disambiguation and keyboard focus.',
    'Use two long titles that start the same way. On a phone, open the second one. If you have to guess, make room for more of the title.',
    'Try two versions of the same lesson with different dates at the end.'],
  ['Engineering', 'Liv', '09-12', '09-13', 'What to save in a bug report', '',
    'Keep the smallest input that reproduces the problem. Remove names and working data. Check the example again before sending it.',
    'A blank timetable and the one cell that goes missing are often enough.'],
  ['Design', 'Ben', '08-15', '08-16', 'Plan a five-minute reading test', '',
    'Give a colleague one decision to make using the page. Ask which sentence helped and which left them uncertain.'],
  ['Team', 'Ada', '08-03', '', 'Invite a second pair of eyes',
    'Make it easy for a colleague to disagree.',
    'Share a small change and the competing idea you rejected. Ask which one the reader would try first and why.'],
  ['Team', 'Liv', '06-17', '06-20', 'Starting a new repository',
    'Keep the first useful task close to the instructions for running it.',
    'Start from a clean checkout. Ask a teammate to follow only the README. Fold the first missing step back into the instructions.'],
  ['Engineering', 'Ada', '05-22', '05-23', 'Reopen a file without a network',
    'Check which parts of a document are really available offline.',
    'Disconnect the device before opening the file. Try looking up a linked reference. Unavailable material should still have a recognisable name.',
    'A review note can keep the title of a missing lesson and the revision it cites.'],
  ['Engineering', 'Ada', '04-15', '04-22', 'Review a dependency update',
    'Find the behaviour our project relies on before accepting an upgrade.',
    'List the public calls we make. Run a small example with both versions and compare the saved output as well as the visible result.',
    'Write a note containing an unfamiliar RDF property. Does it survive a round trip?'],
  ['Design', 'Liv', '04-08', '04-12', 'Choose a label for a shared action',
    'Test a label by asking what will happen next.',
    'Show the button in context. Ask who will see the result and whether the action can be undone. Change the wording if answers differ.'],
  ['Engineering', 'Ben', '03-01', '03-02', 'Keep drafts through a reload',
    'Protect unfinished work when a tab closes early.',
    'Make a change without leaving the field. Refresh the page. Check for both the new text and the last confirmed version.'],
  ['Team', 'Liv', '02-18', '', 'End a meeting with a question', '',
    'Write down what would change your mind. Agree who has the next opportunity to observe it. Start the next discussion with what they saw.'],
  ['Design', 'Ben', '01-19', '01-20', 'Sketch two routes through a task',
    'Try starting with the desired result.',
    'Sketch one route from the current screen and another backwards from the last thing the reader needs to see. Compare where they meet.']
];

export async function examples() {
  const files = [];
  for (const [topic, by, added, checked, title, summary, body, example = ''] of samples) {
    const item = await saveArticle(null, { topic, title, summary, body, example },
      by, '2026-' + added);
    if (checked) {
      const colleague = by === 'Ada' ? 'Ben' : 'Ada';
      files.push(await saveArticle(item, item, colleague, '2026-' + checked, true));
    }
    else {
      files.push(item);
    }
  }
  return files;
}
