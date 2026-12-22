import variant from '@jitl/quickjs-wasmfile-release-sync';
import { newVariant, newQuickJSWASMModuleFromVariant } from 'quickjs-emscripten-core';
import { calculations } from './engine.mjs';

const runtime = typeof COBALT_WASM === 'undefined' ? variant : newVariant(variant, {
  wasmBinary: Uint8Array.from(atob(COBALT_WASM), ch => ch.charCodeAt(0)).buffer
});
const engine = await newQuickJSWASMModuleFromVariant(runtime);
const calculate = calculations({
  newContext: () => engine.newContext(),
  querySource: JAQT_SOURCE
});
self.onmessage = ({ data }) => {
  if (data.trialId) {
    const { trialId, version } = data;
    try {
      const result = calculate(data.plan);
      self.postMessage({ trialId, version, result });
    }
    catch (error) {
      self.postMessage({ trialId, version, result: { error: error.message.slice(0, 300) } });
    }
    return;
  }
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
