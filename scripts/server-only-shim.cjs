// Lets Node scripts (evals) import modules marked `import "server-only"` outside Next.js.
const Module = require("module");
const path = require("path");
const original = Module._resolveFilename;
Module._resolveFilename = function (request, ...rest) {
  if (request === "server-only") return path.join(__dirname, "..", "tests", "server-only-stub.ts");
  return original.call(this, request, ...rest);
};
