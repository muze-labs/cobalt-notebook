import { alternativeOwners } from './alternatives.mjs';
import { sameValue } from './history.mjs';
import { names } from './field-note.mjs';

// Early copies used the local step number as a default revision name.
// Leave the saved wording intact and avoid presenting it as a shared ID.
export function revisionNames(step) {
  return [step.revision, ...(step.names ?? [])].filter(name =>
    name && !/^Revision #\d+$/.test(name) && name !== 'Saved revision').join(' · ');
}

export function editTitle(step) {
  if (step.merged) {
    return 'Merged changes';
  }
  if (step.snapshot) {
    return 'Shared update';
  }
  if (step.reopened) {
    return 'Restored note';
  }
  if (step.document) {
    return step.id === 1 ? 'Starting note' : 'Retained note';
  }
  const action = step.reversed ? 'Undid edit · ' : '';
  return action + (names[step.part] || (step.part ? 'Cell ' + step.part : 'Edit'));
}

function brief(text) {
  const words = text.trim().replace(/\s+/g, ' ');
  return words.length > 32 ? Array.from(words.slice(0, 61)).slice(0, 30).join('') + '…' : words;
}

export function stepLabel(step, alternative = step.alternative) {
  const revision = revisionNames(step);
  if (revision) {
    return brief(revision);
  }
  const name = brief(alternative?.name || alternative?.description || '');
  const title = editTitle(step);
  if (!step.part) {
    return name || title;
  }
  const value = step.value.text ?? step.value;
  // Show the words around the edit, even at the end of a long paragraph.
  const caret = Math.min(step.caret?.after ?? 0, value.length);
  const start = Math.max(0, caret - 20);
  const excerpt = (start ? '…' : '') + value.slice(start);
  return [name, title, brief(excerpt) || 'Cleared'].filter(Boolean).join(' · ');
}

// Labels can repeat. Navigation and exchange still use the original links.
export function stepLabels(entries, owners = alternativeOwners(entries)) {
  const steps = new Map(entries.map(step => [step.id, step]));
  const roots = entries.filter(step => step.parent === null);
  return id => {
    const step = steps.get(id);
    // Compaction can remove the open comparison during a refresh.
    if (!step) {
      return 'Step unavailable';
    }
    const alternative = owners.get(id)?.alternative;
    const label = stepLabel(step, alternative);
    if (step.parent !== null || roots.length < 2 || alternative || revisionNames(step)) {
      return label;
    }
    // A compacted version has no edit left. Describe a value that
    // distinguishes it from another retained copy without inferring order.
    const other = step === roots[0] ? roots[1] : roots[0];
    const part = Object.keys(step.document ?? {}).find(key =>
      !sameValue(step.document[key], other.document[key]));
    if (!part) {
      return label;
    }
    const value = step.document[part];
    return label + ' · ' + stepLabel({ part, value });
  };
}
