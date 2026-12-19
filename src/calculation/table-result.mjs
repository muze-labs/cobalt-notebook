// Run only on a copy in a fresh QuickJS context. A calculation can change
// its own globals and prototypes. Never use them to inspect its result.
function project(rows) {
  if (!Array.isArray(rows) || rows.length > 500) {
    return;
  }
  const keys = new Set();
  for (const row of rows) {
    if (!row || typeof row !== 'object' ||
        ![null, Object.prototype].includes(Object.getPrototypeOf(row))) {
      return;
    }
    for (const key of Object.keys(row)) {
      keys.add(key);
      if (keys.size > 64 || keys.size * rows.length > 4000) {
        return;
      }
    }
  }
  const columns = [...keys];
  // Preserve native scalar types for alignment and checkbox semantics.
  const cells = rows.map(row => columns.map(key => {
    if (!Object.hasOwn(row, key)) {
      return '—';
    }
    let value = row[key];
    if (typeof value?.cobaltText === 'string' && typeof value.cobaltHTML === 'string' &&
        Object.keys(value).length === 2) {
      value = value.cobaltText;
    }
    if (value === null || Number.isFinite(value) || typeof value === 'boolean') {
      return value;
    }
    if (value !== null && typeof value === 'object') {
      return Array.isArray(value) ? '[Array]' : '[Object]';
    }
    return value === '' ? '""' : String(value);
  }));
  return JSON.stringify({ columns, cells });
}

export function tableResult(engine, bytes) {
  const vm = engine.newContext();
  try {
    vm.runtime.setMemoryLimit(4 * 1024 * 1024);
    vm.runtime.setMaxStackSize(256 * 1024);
    const deadline = performance.now() + 75;
    vm.runtime.setInterruptHandler(() => performance.now() > deadline);
    const copy = vm.newArrayBuffer(bytes).consume(buffer => vm.decodeBinaryJSON(buffer));
    copy.consume(value => vm.setProp(vm.global, 'rows', value));
    const result = vm.evalCode('(' + project.toString() + ')(rows)');
    if (result.error) {
      result.error.dispose();
      return;
    }
    return result.value.consume(handle => {
      if (vm.typeof(handle) === 'string') {
        return JSON.parse(vm.getString(handle));
      }
    });
  }
  finally {
    vm.dispose();
  }
}
