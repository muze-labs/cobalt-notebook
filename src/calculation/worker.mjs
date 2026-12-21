import variant from '@jitl/quickjs-wasmfile-release-sync';
import { newQuickJSWASMModuleFromVariant } from 'quickjs-emscripten-core';
import { calculations } from './engine.mjs';

const engine = await newQuickJSWASMModuleFromVariant(variant);
const calculate = calculations({
  newContext: () => engine.newContext(),
  querySource: JAQT_SOURCE
});
self.onmessage = ({ data }) => {
  try {
    const outputs = calculate(data.plan);
    self.postMessage({ version: data.version, batch: data.batch, outputs });
  }
  catch {
    self.postMessage({
      version: data.version, batch: data.batch,
      error: 'Check the number of rules and circular references.'
    });
  }
};
self.postMessage({ ready: true });
