import { mkdtemp, readFile, rename, writeFile } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import assert from 'node:assert/strict';
import { ada, ben } from './field-note/authors.mjs';
import {
  createNotebook, deriveNotebook, follow, openNotebook, revise
} from '../src/notebook/document.mjs';

const directory = await mkdtemp(join(tmpdir(), 'muze-notebooks-'));
const guidanceFile = join(directory, 'guidance.ttl');
const projectFile = join(directory, 'project.ttl');
const centreFile = join(directory, 'muze.ttl');

const draft = await createNotebook({
  author: ada, markdown: 'Early draft for discussion.'
});
const reviewed = await revise(draft, ada, {
  markdown: 'Check that the document opens after saving.'
});
const accepted = openNotebook(reviewed);
const latest = await revise(reviewed, ada, {
  markdown: 'Check that the last edit survives reopening.'
});

const borrowed = await deriveNotebook(latest, accepted.current.id, ben);
const project = await revise(borrowed, ben, {
  markdown: 'Close the tab and reopen the saved file offline.'
});
const temporary = join(directory, 'borrowed.ttl');
await writeFile(temporary, project);
await rename(temporary, projectFile);

// Reopen before either of the other files exists.
const local = openNotebook(await readFile(projectFile, 'utf8'));
const start = local.revisions.get(local.current.parent);
assert.equal(start.markdown, accepted.current.markdown);
assert.equal(local.revisions.size, 2);
assert.equal(start.author, ada);
assert.equal(local.current.author, ben);
assert.ok(!project.includes('Early draft'));

const guidance = {
  target: accepted.id, location: 'https://example.org/team/guidance.ttl'
};
const centre = await createNotebook({
  author: ada,
  markdown: '# Muze\n\nCompare current guidance, the reviewed text and the project.',
  links: [guidance, { ...guidance, at: accepted.current.id }, { target: local.id }]
});
await writeFile(centreFile, centre);
await writeFile(guidanceFile, latest);

const index = openNotebook(await readFile(centreFile, 'utf8'));
const source = openNotebook(await readFile(guidanceFile, 'utf8'));
assert.equal(follow(local.source, source).markdown, start.markdown);
console.log('Reopened the project without the source. Its starting text was');
console.log(start.markdown);
console.log('\nFollowing the links in Muze');
for (const link of index.current.links) {
  const isProject = link.target === local.id;
  const revision = follow(link, isProject ? local : source);
  const label = isProject ? 'Project' : link.at ? 'Reviewed' : 'Current';
  console.log('  ' + label.padEnd(10), revision.markdown);
}
console.log('\nInspect the three Turtle files in', directory);
