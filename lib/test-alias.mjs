// lib/test-alias.mjs
// Used only by the tests (`npm test`, node --import ./lib/test-alias.mjs): teaches Node's own test runner the "@/" import alias of the project (jsconfig.json), so that the real modules can be tested without a bundler and without a new package.
import { register } from "node:module";
register("./test-alias-hooks.mjs", import.meta.url);
