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

export function fromGuest(vm, handle, stringify) {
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
    throw new Error('engine: Cannot display this value as text.');
  }
  const text = converted.value.consume(value => vm.getString(value));
  if (type === 'object') {
    const bytes = snapshot(vm, handle);
    if (bytes) {
      return { bytes, text };
    }
  }
  return text;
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
      const copy = vm.newArrayBuffer(value.bytes).consume(buffer =>
        vm.decodeBinaryJSON(buffer));
      if (vm.typeof(copy) === 'object') {
        return copy;
      }
      copy.dispose();
      return vm.newString(value.text);
    }
  }
}

export function displayText(value) {
  return value !== null && typeof value === 'object' ? value.text : String(value);
}
