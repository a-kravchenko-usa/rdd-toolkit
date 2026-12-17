// The ONE bridge between the Sandbox and the visual foundation (Story v2/007), which since Story v3/005 is the presentation package's internal `./foundation` entry
// (`packages/presentation/src/foundation/`). Every Sandbox experiment imports the foundation through this file and nowhere else; nothing in production references the Sandbox.
export * from "@rdd-toolkit/presentation/foundation";
