import { stepLabels } from './step-labels.mjs';
import { alternativeText } from './alternatives.mjs';
import { copyLimit, receive, writeCopy } from './copies.mjs';
import { draftFrom } from './field-note.mjs';

function message(error) {
  return error.message.startsWith('copies: ') ? error.message.slice(8) :
    'Could not read the file. The draft is unchanged.';
}

export const exchange = {
  data: {
    copyInfo: '', copyAlternatives: '', copyText: '', copyWarning: '', copyStatus: '', copyAction: '',
    downloadState: {}, importState: {}, importAction: {}
  },
  commands: {
    cnExchange() {
      const timeline = this.note.timeline;
      timeline.finish();
      const { entries, current } = timeline.data;
      this.data.copyInfo = 'Current · ' + stepLabels(entries)(current) + ' · ' + entries.length +
        ' retained steps, including all alternatives, revisions and deleted text. ' +
        'Private discussions stay in this browser.';
      const details = [];
      for (const step of entries) {
        if (step.alternative) {
          details.push(alternativeText(step.alternative));
        }
      }
      this.data.copyAlternatives = details.length
        ? 'Alternative details in this copy\n' + details.join('\n') : '';
      this.data.copyWarning = '';
      this.data.copyStatus = '';
      this.data.importAction = { hidden: '' };
      this.data.importState = { disabled: null };
      this.note.reading = null;
      this.note.incoming = null;
      const dialog = this.container.querySelector('#cn-exchange');
      dialog.querySelector('input').value = '';
      dialog.querySelector('details').open = false;
      try {
        this.data.copyText = writeCopy(timeline);
        this.data.downloadState = { disabled: null };
      }
      catch (error) {
        this.data.copyText = '';
        this.data.copyWarning = message(error);
        this.data.downloadState = { disabled: '' };
      }
      dialog.showModal();
    },
    cnDownload() {
      // Save the IDs of a new or legacy note before it leaves this device.
      if (!this.note.save()) {
        this.container.querySelector('#cn-paused').showModal();
        return;
      }
      const blob = new Blob([this.data.copyText], { type: 'application/json' });
      const link = this.container.querySelector('#cn-download');
      link.href = URL.createObjectURL(blob);
      link.click();
      const url = link.href;
      setTimeout(() => URL.revokeObjectURL(url), 30000);
    },
    async cnInspect(button) {
      const dialog = button.closest('dialog');
      const file = dialog.querySelector('input').files[0];
      this.note.incoming = null;
      this.data.copyWarning = '';
      this.data.copyStatus = '';
      this.data.importAction = { hidden: '' };
      if (!file || file.size > copyLimit) {
        this.data.copyWarning = 'Choose a notebook copy up to 4 MiB.';
        return;
      }
      this.data.importState = { disabled: '' };
      this.data.copyStatus = 'Reading copy…';
      const reading = {};
      this.note.reading = reading;
      try {
        const text = await file.text();
        if (!dialog.open || this.note.reading !== reading) {
          return;
        }
        const incoming = receive(this.note.timeline, text);
        if (incoming.open && this.note.threads.length) {
          this.data.copyStatus = '';
          this.data.copyWarning =
            'This example has private notes. Open the copy in a fresh browser profile.';
          return;
        }
        this.note.incoming = { ...incoming, file };
        const count = incoming.added;
        const steps = count === 1 ? ' step' : ' steps';
        this.data.copyStatus = file.name + ' · ' + count + steps +
          (incoming.open ? '. Open in place of the untouched example.' :
            ' to add. Compare with “' + stepLabels(incoming.timeline.data.entries)(incoming.reference) +
            '” and keep your draft.');
        this.data.copyAction = incoming.open ? 'Open copy' : 'Add to history & compare';
        this.data.importAction = { hidden: null };
        await this.binding.whenIdle();
        dialog.querySelector('[data-simply-command="cnImport"]').focus();
      }
      catch (error) {
        this.data.copyStatus = '';
        this.data.copyWarning = message(error);
      }
      finally {
        this.data.importState = { disabled: null };
      }
    },
    async cnImport(button) {
      const { timeline, reference, open, file } = this.note.incoming;
      const selected = button.closest('dialog').querySelector('input').files[0];
      if (selected !== file) {
        this.data.copyWarning = 'The selected file changed. Review it first.';
        this.data.importAction = { hidden: '' };
        return;
      }
      const parts = timeline.stateAt();
      if (!this.note.replace(draftFrom(parts), timeline.data)) {
        this.container.querySelector('#cn-paused').showModal();
        return;
      }
      button.closest('dialog').close();
      this.container.querySelector('#cn-history').close();
      if (open) {
        location.reload();
        return;
      }
      this.actions.cnCompareStep(reference);
      this.note.comparison.returned = true;
      await this.binding.whenIdle();
      this.container.querySelector('#cn-bring').focus({ preventScroll: true });
    }
  }
};
