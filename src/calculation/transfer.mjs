// The worker runs each calculation in its own QuickJS context. Copy data
// between those contexts without exposing guest objects to the host.
// QuickJS's binary format stays in memory in this worker, never in RDF.
function snapshot(vm, handle) {
  const encoded = vm.encodeBinaryJSON(handle);
  try {
    if (vm.typeof(encoded) === 'object') {
      return vm.getArrayBuffer(encoded).consume(bytes => bytes.value.slice().buffer);
    }
  }
  finally {
    encoded.dispose();
  }
}

// Preserve ordinary snapshots, including identity and cycles. Only try
// materializing an array when the original object cannot be transferred.
function transferable(vm, handle, copyRows) {
  const bytes = snapshot(vm, handle);
  if (bytes || !copyRows) {
    return bytes;
  }
  const rows = vm.callFunction(copyRows, vm.undefined, handle);
  if (rows.error) {
    rows.error.dispose();
    return;
  }
  return rows.value.consume(value => {
    if (vm.typeof(value) === 'object') {
      return snapshot(vm, value);
    }
  });
}

export function fromGuest(vm, handle, stringify, copyRows) {
  const type = vm.typeof(handle);
  if (type === 'undefined') {
    return;
  }
  if (type === 'number') {
    return vm.getNumber(handle);
  }
  if (type === 'string') {
    return vm.getString(handle);
  }
  if (type === 'boolean') {
    return vm.eq(handle, vm.true);
  }
  if (type === 'bigint') {
    return vm.getBigInt(handle);
  }
  if (vm.eq(handle, vm.null)) {
    return null;
  }

  // String conversion can invoke user code. Keep it inside the same
  // time and memory limits as the calculation.
  const converted = vm.callFunction(stringify, vm.undefined, handle);
  if (converted.error) {
    converted.error.dispose();
    // A perfectly valid column called toString shadows the method
    // used by Array.join. Keep the value available to other views.
    if (type === 'object') {
      const bytes = transferable(vm, handle, copyRows);
      if (bytes) {
        return { bytes, text: 'Structured result' };
      }
    }
    throw new Error('engine: Cannot display this value as text.');
  }
  const text = converted.value.consume(value => vm.getString(value));
  if (type === 'object') {
    const bytes = transferable(vm, handle, copyRows);
    if (bytes) {
      return { bytes, text };
    }
  }
  return text;
}

// Only data travels between workers and calculations. Restore the methods
// inside QuickJS, including after a filter or a call to another rule.
function revive(value) {
  const seen = new Set();
  const prototype = Object.create(String.prototype, {
    toHTML: { value() { return this.cobaltHTML; } },
    toString: { value() { return this.cobaltText; } },
    valueOf: { value() { return this.cobaltText; } },
    toJSON: { value() { return this.cobaltText; } },
    length: { get() { return this.cobaltText.length; } }
  });
  function visit(item) {
    if (!item || typeof item !== 'object' || seen.has(item)) {
      return;
    }
    seen.add(item);
    if (typeof item.cobaltText === 'string' && typeof item.cobaltHTML === 'string' &&
        Object.keys(item).length === 2) {
      Object.setPrototypeOf(item, prototype);
      return;
    }
    for (const key of Object.keys(item)) {
      visit(item[key]);
    }
  }
  visit(value);
  return value;
}

function restoreText(vm, data) {
  return data.consume(value => vm.unwrapResult(vm.evalCode('(' + revive.toString() + ')'))
    .consume(fn => vm.unwrapResult(vm.callFunction(fn, vm.undefined, value))));
}

export function toGuest(vm, value) {
  if (value === undefined) {
    return vm.undefined;
  }
  if (value === null) {
    return vm.null;
  }
  switch (typeof value) {
    case 'boolean':
      return value ? vm.true : vm.false;
    case 'string':
      return vm.newString(value);
    case 'number':
      return vm.newNumber(value);
    case 'bigint':
      return vm.newBigInt(value);
    case 'symbol':
      return vm.newSymbolFor(value.description);
    default: {
      if (value.records) {
        // Transfer data separately from code. JSON.parse preserves own
        // properties such as __proto__ and creates a fresh mutable copy.
        const data = vm.newString(JSON.stringify(value.records));
        const json = vm.getProp(vm.global, 'JSON');
        try {
          return restoreText(vm, vm.unwrapResult(vm.callMethod(json, 'parse', [data])));
        }
        finally {
          json.dispose();
          data.dispose();
        }
      }
      const copy = vm.newArrayBuffer(value.bytes).consume(buffer =>
        vm.decodeBinaryJSON(buffer));
      if (vm.typeof(copy) === 'object') {
        return restoreText(vm, copy);
      }
      copy.dispose();
      return vm.newString(value.text);
    }
  }
}

export function displayText(value) {
  return value !== null && typeof value === 'object' ? value.text : String(value);
}
