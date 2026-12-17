// The one runtime global the ported modules use beyond ECMAScript's standard library. It exists in every supported
// runtime (Node.js 17 and later, and browsers); declared here because the package compiles without Node's or the
// DOM's type declarations, so that its sources cannot reach either platform's APIs.
declare function structuredClone<T>(value: T): T;
