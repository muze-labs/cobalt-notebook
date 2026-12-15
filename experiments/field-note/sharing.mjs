import { stepLabel, stepLabels } from './step-labels.mjs';
import { alternativeText } from './alternatives.mjs';
import { effect } from '@muze-labs/simplyflow/state';
import { authorName } from './authors.mjs';
import {
  changedParts, offer, other, responseOptions, responseTo, reviewOffer,
  reviewUpdate, separateWork, shareRevision, workingCopy
} from './contributions.mjs';
import { deliver, deliveries, delivery, notebooks, storeBook, switchTo } from './local-writers.mjs';
import { draftFrom, names } from './field-note.mjs';

function visible(show) {
  return { hidden: show ? null : '' };
}

function label(part) {
  return names[part] ?? 'Cell ' + part;
}

function text(value) {
  return (value.text ?? value) || '(empty)';
}

function documentText(history) {
  const { author, document } = history.entries[0];
  const credit = 'Step by ' + authorName(author) +
    ' · Notebook by ' + authorName(history.founder);
  const source = history.source ? '\nDerived from ' +
    history.source.notebook.slice(0, 8) + ' · ' + authorName(history.source.founder) : '';
  return credit + source + '\n' + Object.entries(document)
    .map(([part, value]) => label(part) + ' · ' + text(value)).join('\n');
}

function resolutionLabel(options) {
  return options.step ? 'Resolution · ' + stepLabel(options.step) : 'Resolution · step unavailable';
}

function describe(item, note, copies, sentCount, match) {
  const { writer, timeline, threads } = note;
  const incoming = item.to === writer;
  const direction = incoming ? 'From ' + authorName(item.from) : 'To ' + authorName(item.to);
  const title = direction + ' · ' + new Date(item.created).toLocaleString(undefined,
    { dateStyle: 'short', timeStyle: 'short' });
  const result = {
    id: item.id, title, action: '', reply: visible(false), responseLabel: 'Respond…',
    localStatus: '', update: visible(false), updateLabel: '',
    snapshot: visible(item.kind === 'revision'), snapshotText: ''
  };
  if (item.kind === 'revision') {
    const opened = copies.some(copy => copy.invitation === item.id);
    const entry = item.history.entries[0];
    result.summary = 'Shared revision · ' + authorName(entry.author);
    result.snapshotText = documentText(item.history);
    result.detail = incoming ? '' : result.snapshotText;
    if (incoming) {
      result.action = opened ? 'Open working copy' : 'Continue in my copy';
      if (match) {
        result.update = visible(!match.superseded && (match.parent || match.known));
        if (!match.superseded && match.parent && !match.known) {
          result.update['data-pending'] = '';
        }
        result.updateLabel = match.known ? 'Compare update · ' + stepLabel(match.known) :
          'Review update';
        if (match.superseded) {
          result.localStatus = 'Your copy includes a later snapshot.';
        }
        else if (match.known) {
          result.localStatus = 'Already in this copy’s history.';
        }
        else {
          result.localStatus = match.parent ?
            'Add to history and compare. Your draft stays in place.' :
            'Shared base unavailable in this copy.';
        }
        if (!opened) {
          result.action = 'Start another copy';
        }
      }
    }
  }
  else if (item.kind === 'offer') {
    const before = item.target.quote;
    const change = item.value !== undefined;
    result.summary = label(item.part) + ' · ' + before +
      (change ? ' → ' + text(item.value) : '');
    result.detail = item.text;
    if (incoming && item.notebook === timeline.data.notebook) {
      result.action = change ? 'Review & compare' : 'Open question';
      result.reply = visible(true);
      const options = responseOptions(timeline, threads, item);
      const count = options.replies.length;
      const status = [];
      if (count) {
        status.push(count === 1 ? '1 saved reply' : count + ' saved replies');
        result.responseLabel = 'Share reply…';
      }
      if (options.resolved) {
        status.push(resolutionLabel(options));
        result.responseLabel = count ? 'Share reply or resolution…' : 'Share resolution…';
      }
      if (sentCount) {
        status.push(sentCount === 1 ? '1 response sent' : sentCount + ' responses sent');
      }
      result.localStatus = status.join(' · ');
    }
    else if (incoming) {
      result.detail += '\nOpen notebook ' + item.notebook.slice(0, 8) + ' to review.';
    }
  }
  else {
    const request = delivery(item.offer);
    result.summary = (item.resolved ? 'Resolved' : 'Response') + ' · ' +
      label(request.part);
    if (item.result !== undefined) {
      result.summary += ' · ' + text(item.result);
    }
    const step = item.step ? 'Linked to the sender’s step' : '';
    result.detail = [request.text, item.text, step]
      .filter(Boolean).join('\n');
  }
  const alternative = sharedAlternative(item)?.alternative;
  if (alternative) {
    result.summary += ' · ' + alternativeText(alternative);
  }
  result.available = visible(result.action);
  result.available.class = result.update.hidden === null ? null : 'cn-primary';
  return result;
}

function errorMessage(error) {
  if (/^(contributions|local-writers|copies): /.test(error.message)) {
    return error.message.split(': ').slice(1).join(': ');
  }
  return 'Could not read or save this exchange. Check browser storage.';
}

function shareDialog(app) {
  return app.container.querySelector('#cn-sharing');
}

function offerExcerpt(item) {
  const change = item.value === undefined ? '' : '→ ' + text(item.value);
  return [item.target.quote, change, item.text].filter(Boolean).join('\n');
}

// Keep the preview and the actual delivery on one object. Turning off
// disclosure affects this exchange only, never the saved notebook.
function sharedAlternative(item) {
  if (item?.kind === 'revision') {
    return item.history.entries[0];
  }
  if (item?.kind === 'offer') {
    return item;
  }
}

function preview(app, item, title, scope, excerpt, action) {
  const alternative = sharedAlternative(item)?.alternative;
  app.note.sendAlternative = alternative;
  app.note.outgoing = item;
  Object.assign(app.data, {
    includeAlternative: true, alternativeOption: visible(alternative),
    sendAlternativeText: alternativeText(alternative),
    sendTitle: title, sendScope: scope, sendExcerpt: excerpt, sendAction: action,
    sendError: '', payload: JSON.stringify(item, null, 2),
    notePicker: visible(false), savedMessages: [],
    responseField: visible(item.kind === 'response'), responseText: '',
    includeResolution: false, includeResult: false, savedReplies: [],
    sendState: { disabled: item.kind === 'response' ? '' : null }
  });
  const dialog = app.container.querySelector('#cn-send');
  dialog.querySelectorAll('details').forEach(section => { section.open = false; });
  dialog.showModal();
  dialog.scrollTop = 0;
}

function showError(app, error) {
  app.data.shareError = errorMessage(error);
  shareDialog(app).scrollTop = 0;
}

export function connectSharing(app) {
  app.data.shareLabel = 'Share · ' + authorName(app.note.writer);
  effect(() => {
    const include = app.data.includeAlternative;
    const { outgoing, sendAlternative } = app.note;
    const target = sharedAlternative(outgoing);
    if (!target || !sendAlternative) {
      return;
    }
    if (include) {
      target.alternative = sendAlternative;
    }
    else {
      delete target.alternative;
    }
    app.data.payload = JSON.stringify(outgoing, null, 2);
  });
  effect(() => {
    const { responseText, includeResult, includeResolution } = app.data;
    if (app.note.outgoing?.kind === 'response') {
      app.actions.cnResponsePreview(responseText, includeResult, includeResolution);
    }
  });
}

export const sharing = {
  data: {
    shareLabel: '', switchLabel: '', writerLabel: '', identity: '', origin: '', writerId: '',
    shareError: '', shareStatus: '', snapshotLabel: '', offerLabel: '',
    updateJump: visible(false), updatesLabel: '',
    offerOptions: {}, changesToOffer: [], questionsToOffer: [], shareBooks: [],
    incomingMail: [], sentMail: [], inboxEmpty: '', sendTitle: '', sendScope: '',
    includeAlternative: true, alternativeOption: visible(false), sendAlternativeText: '',
    sendExcerpt: '', sendAction: '', sendError: '', payload: '',
    notePicker: {}, savedMessages: [], questionText: '', olderSteps: [],
    responseField: {}, responseText: '', savedReplies: [], replyChoices: {},
    resolutionChoice: {}, resolutionLabel: '', includeResolution: false,
    resultChoice: {}, resultLabel: '', includeResult: false, sendState: {}
  },
  actions: {
    cnMoveTo(writer, slot) {
      try {
        if (this.note.save()) {
          switchTo(writer, slot);
        }
        else {
          this.data.shareError = this.note.warning;
        }
      }
      catch (error) {
        showError(this, error);
      }
    },
    cnResponsePreview(message, includeResult, includeResolution) {
      const { timeline, responding } = this.note;
      const { request, options, id, created } = responding;
      const step = includeResolution ? options.step : timeline.current();
      // A checked value must never silently change to another step.
      if (includeResult && responding.valueAt !== step?.uid) {
        this.data.includeResult = false;
        includeResult = false;
      }
      responding.valueAt = step?.uid;
      const item = responseTo(timeline, request, options, {
        text: message, includeResolution, includeResult, created
      }, id);
      this.note.outgoing = item;
      this.data.resultChoice = visible(step);
      this.data.resultLabel = step ? 'Include ' + label(request.part) + ' · ' +
        text(timeline.valueAt(step.id, request.part)) : '';
      this.data.payload = JSON.stringify(item, null, 2);
      this.data.sendState = {
        disabled: item.text || item.resolved || item.result !== undefined ? null : ''
      };
    },
    cnMail() {
      const { writer, slot } = this.note;
      const books = notebooks(writer);
      this.data.shareBooks = books.map(book => ({
        ...book, state: { disabled: slot === book.slot ? '' : null }
      }));
      const incoming = [];
      const sent = [];
      const mail = deliveries();
      const original = mail.find(item => item.id === this.note.received);
      const copy = workingCopy(this.note.timeline, original, mail);
      const counts = new Map();
      for (const item of mail) {
        if (item.kind === 'response' && item.from === writer) {
          counts.set(item.offer, (counts.get(item.offer) ?? 0) + 1);
        }
      }
      for (const item of mail) {
        const row = describe(item, this.note, books, counts.get(item.id),
          copy.updates.get(item.id));
        if (item.to === writer) {
          incoming.push(row);
        }
        else {
          sent.push(row);
        }
      }
      const pending = incoming.filter(row => row.update['data-pending'] === '').length;
      this.data.updateJump = visible(pending);
      this.data.updatesLabel = 'Updates from ' + authorName(other(writer)) + ' · ' + pending;
      this.data.incomingMail = incoming;
      this.data.sentMail = sent;
      this.data.inboxEmpty = incoming.length ? '' : 'Nothing received yet.';
      return copy;
    },
    cnOfferChoices(copy) {
      const { received, timeline, threads, writer } = this.note;
      this.data.offerOptions = visible(received);
      this.data.changesToOffer = [];
      this.data.questionsToOffer = [];
      this.data.questionText = '';
      if (!received) {
        return;
      }
      const invitation = copy.base;
      this.note.offerSources = copy.sources;
      this.note.offerInvitation = invitation.id;
      const base = invitation.history.entries[0];
      const changes = changedParts(timeline, invitation);
      this.data.offerLabel = 'Offer to ' + authorName(invitation.from);
      this.data.changesToOffer = changes.map(part => ({
        part, label: label(part), before: text(base.document[part]),
        after: text(timeline.valueAt(timeline.data.current, part))
      }));
      // A root message can travel alone or with its part. Replies and
      // private resolution state never come along implicitly.
      this.data.questionsToOffer = threads.filter(thread =>
        thread.author === writer && Object.hasOwn(base.document, thread.target.part) &&
        (copy.sources.has(thread.step) || changes.includes(thread.target.part))
      ).map(thread => ({
        id: thread.body.id, label: label(thread.target.part),
        text: thread.body.fragment.text,
        question: visible(copy.sources.has(thread.step)),
        change: visible(changes.includes(thread.target.part))
      }));
    }
  },
  commands: {
    async cnShare() {
      const { writer, timeline, composer } = this.note;
      if (composer) {
        composer.focus(composer.getLength());
        return;
      }
      timeline.finish();
      const { founder, notebook, source, entries, current } = timeline.data;
      const peer = authorName(other(writer));
      this.data.switchLabel = 'Switch to ' + peer;
      this.data.writerLabel = 'Writing as ' + authorName(writer);
      this.data.writerId = writer;
      const ownWork = source && this.note.slot === notebook;
      const book = ownWork ? 'Separate work' : this.note.received ? 'Working copy' : 'Notebook';
      this.data.identity = book + ' · ' + notebook.slice(0, 8) +
        ' · Started by ' + authorName(founder);
      this.data.origin = source ? 'From ' + authorName(source.founder) +
        ' · ' + source.notebook.slice(0, 8) : '';
      const labelFor = stepLabels(entries);
      this.data.snapshotLabel = 'Share draft with ' + peer + '…';
      this.data.olderSteps = entries.toReversed().filter(step => step.id !== current)
        .map(step => ({ id: step.id, label: 'Share ' + labelFor(step.id) +
          ' · ' + authorName(step.author) }));
      this.data.shareError = this.note.warning || '';
      this.data.shareStatus = '';
      try {
        const copy = this.actions.cnMail();
        this.actions.cnOfferChoices(copy);
      }
      catch (error) {
        showError(this, error);
      }
      await this.binding.whenIdle();
      const dialog = shareDialog(this);
      dialog.querySelectorAll('details').forEach(item => { item.open = false; });
      dialog.showModal();
      dialog.scrollTop = 0;
    },
    cnFindUpdate() {
      const first = shareDialog(this).querySelector('button[data-update][data-pending]');
      first?.focus({ preventScroll: true });
      first?.scrollIntoView({ block: 'center' });
    },
    cnSwitchWriter() {
      this.actions.cnMoveTo(other(this.note.writer));
    },
    cnOpenBook(button, slot) {
      this.actions.cnMoveTo(this.note.writer, slot);
    },
    cnShareStep(button, id) {
      try {
        const { timeline } = this.note;
        const step = id ? Number(id) : timeline.data.current;
        const item = shareRevision(timeline, step, deliveries());
        const links = item.previous ? ' Includes links to earlier snapshots shared with ' +
          authorName(item.to) + '.' : '';
        preview(this, item, 'Share snapshot with ' +
          authorName(item.to), 'One complete snapshot, including formatting and author. ' +
          'No revision names, other step contents or notes.' + links +
          ' Recipient · ' + item.to,
          documentText(item.history), 'Share snapshot');
      }
      catch (error) {
        showError(this, error);
      }
    },
    cnSeparate() {
      const history = separateWork(this.note.timeline);
      preview(this, { kind: 'fork', history }, 'Start a separate notebook?',
        'Keep this copy intact. The new notebook inherits its history and paragraph ' +
        'identities. Private discussions stay here. Nothing is sent.',
        'New author · ' + authorName(history.founder) + '\nBased on ' +
        history.source.notebook.slice(0, 8), 'Create notebook');
    },
    async cnPrepareOffer(button, value) {
      await this.binding.whenIdle();
      try {
        const { timeline, offerSources, offerInvitation, threads } = this.note;
        const thread = threads.find(t => t.body.id === value && t.author === timeline.writer);
        const part = thread?.target.part ?? value;
        const noteOnly = button.dataset.noteOnly !== undefined;
        const invitation = delivery(noteOnly ? offerSources.get(thread.step).id : offerInvitation);
        const original = thread?.step === invitation.history.entries[0].uid;
        const message = thread ? thread.body.fragment.text : this.data.questionText;
        const item = offer(timeline, invitation, part, message,
          original ? thread : undefined, noteOnly);
        const changed = item.value !== undefined;
        const title = changed ? 'Offer ' + label(part) : 'Send question';
        const scope = (changed ? 'This entire part and the message.' :
          'Only this question and its original target.') +
          ' No other edits, replies or private history. Recipient · ' + item.to;
        const copied = thread && !original ? ' Your later note is copied as text.' : '';
        preview(this, item, title + ' to ' + authorName(item.to), scope + copied,
          offerExcerpt(item), changed ? 'Send offer' : 'Send question');
        if (!thread && changed) {
          this.data.savedMessages = threads.filter(t => t.author === timeline.writer)
            .map(t => ({ id: t.body.id, label: t.target.label, text: t.body.fragment.text }));
          this.data.notePicker = visible(this.data.savedMessages.length > 0);
        }
      }
      catch (error) {
        showError(this, error);
      }
    },
    cnUseMessage(button, id) {
      const item = this.note.outgoing;
      const selected = this.data.savedMessages.find(message => message.id === id);
      // The selected part owns the target. Copy only the explicitly chosen
      // words, never the private quote, replies or step identity.
      item.text = (selected?.text ?? this.data.questionText).trim();
      this.data.sendExcerpt = offerExcerpt(item);
      this.data.payload = JSON.stringify(item, null, 2);
      const picker = button.closest('details');
      picker.open = false;
      picker.querySelector('summary').focus();
    },
    cnRespond(button, id) {
      try {
        const request = delivery(id);
        const { timeline, writer, threads } = this.note;
        if (request.to !== writer || request.notebook !== timeline.data.notebook) {
          this.data.shareError = 'Open the original notebook to respond.';
          return;
        }
        const options = responseOptions(timeline, threads, request);
        this.note.responding = {
          request, options, id: crypto.randomUUID(), created: new Date().toISOString()
        };
        preview(this, { kind: 'response' }, 'Respond to ' + authorName(request.from),
          'Only your message and checked items will go to ' + request.from +
          '. A resolution or value includes a reference to its step.',
          label(request.part) + ' · ' + (request.text || request.target.quote),
          'Send response');
        this.data.savedReplies = options.replies.map(reply => ({
          id: reply.body.id, text: reply.body.fragment.text
        }));
        this.data.replyChoices = visible(options.replies.length);
        this.data.resolutionChoice = visible(options.resolved);
        this.data.resolutionLabel = resolutionLabel(options);
        this.actions.cnResponsePreview('', false, false);
      }
      catch (error) {
        showError(this, error);
      }
    },
    cnUseReply(button, id) {
      const selected = this.data.savedReplies.find(item => item.id === id);
      this.data.responseText = selected.text;
      button.closest('dialog').querySelector('[data-simply-edit="responseText"]').focus();
    },
    async cnDeliver(button) {
      await this.binding.whenIdle();
      const { outgoing, writer } = this.note;
      if (!outgoing || !this.note.save()) {
        this.data.sendError = this.note.warning || 'Review this item again.';
        return;
      }
      try {
        if (outgoing.kind === 'fork') {
          const slot = outgoing.history.notebook;
          const invitation = this.note.received;
          const continues = invitation &&
            delivery(invitation).history.notebook === outgoing.history.source.notebook;
          storeBook(writer, slot, outgoing.history, continues ? invitation : undefined);
          switchTo(writer, slot);
          return;
        }
        if (outgoing.kind === 'response' && this.data.sendState.disabled === '') {
          return;
        }
        deliver(outgoing);
        this.note.outgoing = null;
        button.closest('dialog').close();
        this.data.shareStatus = 'Delivered to ' + authorName(outgoing.to) + ' on this device.';
        this.data.questionText = '';
        this.actions.cnMail();
        shareDialog(this).scrollTop = 0;
        shareDialog(this).querySelector('[data-simply-command="cnSwitchWriter"]').focus();
      }
      catch (error) {
        this.data.sendError = errorMessage(error);
      }
    },
    async cnReceive(button, id) {
      try {
        const item = delivery(id);
        const { writer, timeline, threads } = this.note;
        if (item.to !== writer) {
          return;
        }
        const update = button.dataset.update !== undefined;
        if (item.kind === 'revision' && !update) {
          if (!this.note.save()) {
            this.data.shareError = this.note.warning;
            return;
          }
          const existing = notebooks(writer).find(book => book.invitation === id);
          const slot = existing?.slot ?? crypto.randomUUID();
          if (!existing) {
            storeBook(writer, slot, item.history, id);
          }
          switchTo(writer, slot);
          return;
        }
        const result = update
          ? reviewUpdate(timeline, delivery(this.note.received), id, deliveries())
          : reviewOffer(timeline, threads, item, delivery(item.invitation));
        if (!this.note.replace(draftFrom(timeline.stateAt()), result.timeline.data,
            result.threads)) {
          this.data.shareError = this.note.warning;
          return;
        }
        shareDialog(this).close();
        this.container.querySelector('#cn-history').close();
        if (result.reference) {
          this.actions.cnCompareStep(result.reference);
          this.note.comparison.returned = true;
        }
        if (item.text) {
          await this.commands.call('cnNotes', button);
          await this.actions.cnLocate(id, true);
        }
        else {
          await this.binding.whenIdle();
          this.container.querySelector('#cn-bring').focus();
        }
      }
      catch (error) {
        showError(this, error);
      }
    }
  }
};
