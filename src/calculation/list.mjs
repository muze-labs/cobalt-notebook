import { definitions, readers, forget, restore, synchronize, retainMissing, referenceCount } from './catalogue.mjs';
import { linkLabel } from './plan.mjs';
import { binding } from './values.mjs';

function definitionRows(items, outcomes) {
  return definitions(items).filter(entry => entry.kind !== 'import').map(({ id, kind, value }) => {
    const hidden = items[0].retained?.some(entry => entry.id === id);
    const rule = kind === 'calculation';
    const reference = kind === 'reference';
    const origin = items[0].retained?.find(item => item.id === value.origin);
    const type = reference ? 'Linked function'
      : value.isFunction ? 'Function' : rule ? 'JavaScript' : 'Number';
    return {
      id, name: value.name,
      code: reference ? origin?.value.name || 'Missing source' : value.text || '(empty)',
      show: { hidden: reference ? '' : null },
      description: type + (hidden ? ' · Not in text' : ' · In text'),
      request: linkLabel(value.link),
      outcome: outcomes?.get(id) || '',
      repeat: { hidden: hidden ? '' : null },
      action: hidden ? 'Put back in notebook' : 'Go to block',
      remove: value.isFunction ? 'Remove function'
        : rule ? 'Remove calculation' : 'Remove named value'
    };
  });
}

function occurrence(items, id) {
  for (const item of items) {
    if (item.kind === 'calculation' && (item.definition ?? item.id) === id) {
      return { id: item.id, offset: 0 };
    }
    if (item.kind === 'prose') {
      const mark = item.value.annotations.find(a => binding(a.tag)?.id === id.slice(9));
      if (mark) {
        return { id: item.id, offset: mark.range[0] };
      }
    }
  }
}

export const solidCobaltValueList = {
  api: {
    definitions, readers, forget, restore, synchronize, retainMissing, referenceCount,
    definitionRows, occurrence
  },
  commands: {
    async solidCobaltListValues() {
      const { items, calculations } = this.runtime;
      const rows = this.api.definitionRows(items, calculations?.outcomes);
      this.data.solidCobaltValues = rows;
      this.data.solidCobaltValuesHelp = rows.length
        ? 'Hidden items stay in the notebook and travel with it. Enabling runs all rules.'
        : 'Select a number in prose and choose Name value, or insert a Calculation block.';
      await this.binding.whenIdle();
      return this.actions.solidOpenDialog(this.container.querySelector('.solid-cobalt-values'));
    },
    solidCobaltRepeat(element, id) {
      return this.actions.solidCobaltShowEntry(element, id, true);
    },
    solidCobaltShowDefinition(element, id) {
      return this.actions.solidCobaltShowEntry(element, id, false);
    },
    solidCobaltForget(element, id) {
      return this.actions.solidCobaltRemoveEntry(element, id);
    }
  },
  actions: {
    async solidCobaltShowEntry(element, id, repeat) {
      const { items } = this.runtime;
      const entry = this.api.definitions(items).find(item => item.id === id);
      const target = this.api.occurrence(items, id);
      await this.actions.solidCloseDialog(element.closest('dialog'));
      if (items !== this.runtime.items || !entry) {
        return;
      }
      if (target && !repeat) {
        if (entry.kind === 'calculation') {
          this.runtime.modes.set(target.id, 'edit');
          this.actions.solidCobaltDisclosure();
          await this.binding.whenIdle();
        }
        this.actions.solidCobaltPlace(target.id, target.offset);
        return;
      }
      if (!this.runtime.modules.get('prose') ||
          (entry.kind === 'calculation' && !this.runtime.modules.get('calculation'))) {
        this.runtime.host.notify('Loading block editor…', { progress: true });
        try {
          await this.actions.solidCobaltPrepare([entry, items[0]]);
        }
        finally {
          this.runtime.host.clearProgress();
        }
      }
      if (items === this.runtime.items) {
        const next = this.api.restore(items, entry, this.api.block);
        if (entry.kind === 'calculation') {
          this.runtime.modes.set(next.at(-1).id, 'edit');
        }
        this.actions.solidCobaltStructure(next, next.at(-1).id);
      }
    },
    async solidCobaltRemoveEntry(element, id) {
      const { items, calculations, documents } = this.runtime;
      const entry = this.api.definitions(items).find(item => item.id === id);
      if (!entry) {
        return;
      }
      const name = entry.value.name;
      const uses = this.api.readers(items, name, calculations?.observed);
      const label = entry.value.isFunction ? 'Remove function'
        : entry.kind === 'import' ? 'Remove link'
        : entry.kind === 'calculation' ? 'Remove calculation' : 'Remove named value';
      const count = this.api.referenceCount(items, id);
      const inline = count ? 'Inline results (' + count + ') will become [' + name + ']. ' : '';
      const warning = uses.length
        ? 'These calculations may stop working: ' + uses.join(', ') + '.'
        : 'No direct reads found in this notebook.';
      const accepted = await this.actions.solidConfirm({
        title: label + '?',
        message: 'Remove “' + name + '” from this notebook? ' + warning,
        detail: inline + 'Dynamic reads and other notebooks may also use this name. ' +
          (entry.kind === 'number' ? 'Visible numbers stay as plain text. ' : '') +
          'You can undo this edit.',
        confirmLabel: label, danger: true
      });
      if (!accepted || !element.isConnected || documents !== this.runtime.documents ||
          items !== this.runtime.items) {
        return;
      }
      await this.actions.solidCloseDialog(element.closest('dialog'));
      if (items === this.runtime.items) {
        const next = this.api.forget(items, id);
        const focus = next.find(item => item.id === this.runtime.active) ?? next.at(-1);
        this.actions.solidCobaltStructure(next, focus.id);
      }
    }
  }
};
