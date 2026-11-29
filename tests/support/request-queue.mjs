import {loadMod} from '../../tools/plugin-harness.mjs';
export const {requestQueue,executionCapacityRefusal}=await loadMod({host:{},modules:{'settings-requests.js':'src/shared/settings-requests.js'},entry:'export * from "./settings-requests.js";'});
