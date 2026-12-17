// Use symbols for the two internal markers so ordinary strings, including
// "function" and "notebook", remain ordinary values inside QuickJS.
function notebook(access) {
  const functions = new WeakMap();
  const notebooks = new Map();
  function receiver(prefix) {
    if (!notebooks.has(prefix)) {
      const object = new Proxy(Object.create(null), {
        get(target, name) {
          const path = prefix + name;
          const value = access('get', path);
          if (value === Symbol.for('notebook')) {
            return receiver(path + '.');
          }
          if (value === Symbol.for('function')) {
            const call = (...args) => access('call', path, ...args);
            functions.set(call, path);
            return call;
          }
          return value;
        },
        set(target, name, value) {
          if (functions.has(value)) {
            access('link', prefix + name, functions.get(value));
          }
          else {
            access('set', prefix + name, value);
          }
          return true;
        }
      });
      notebooks.set(prefix, object);
    }
    return notebooks.get(prefix);
  }
  return receiver('');
}

export function installNotebook(vm, access) {
  const factory = vm.unwrapResult(vm.evalCode('(' + notebook.toString() + ')'));
  try {
    const object = vm.unwrapResult(vm.callFunction(factory, vm.undefined, access));
    vm.setProp(vm.global, '$', object);
    object.dispose();
  }
  finally {
    factory.dispose();
  }
}
