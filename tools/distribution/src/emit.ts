import path from "node:path";
import ts from "typescript";
import { ToolFailure } from "./errors.js";

/** One compiled module, as emitted: its path relative to the output directory and its text. */
export interface EmittedModule {
  readonly path: string;
  readonly text: string;
}

/**
 * Emits the JavaScript of one workspace through the TypeScript program API (plan §4.3 step 1),
 * with the workspace's own `tsconfig.build.json`. Only the output directory, declarations,
 * incremental state and type checking are overridden. Nothing is written: the emitted text is
 * returned, so the shared `dist/` is never read or written. Declarations are not emitted.
 */
export function emitWorkspace(workspaceDirectory: string): EmittedModule[] {
  const configPath = path.join(workspaceDirectory, "tsconfig.build.json");
  const config = ts.readConfigFile(configPath, ts.sys.readFile);
  if (config.error !== undefined) throw new ToolFailure(`the build configuration of ${path.basename(workspaceDirectory)} cannot be read`);
  const parsed = ts.parseJsonConfigFileContent(config.config, ts.sys, workspaceDirectory, undefined, configPath);
  const outDir = path.join(workspaceDirectory, "__emit__");
  const options: ts.CompilerOptions = {
    ...parsed.options,
    outDir,
    declaration: false,
    declarationMap: false,
    sourceMap: false,
    noCheck: true,
    incremental: false,
    composite: false,
    noEmit: false,
  };
  delete options.tsBuildInfoFile;
  const program = ts.createProgram({ rootNames: parsed.fileNames, options });
  const emitted: EmittedModule[] = [];
  const result = program.emit(undefined, (fileName, text) => {
    if (!fileName.endsWith(".js")) return;
    emitted.push({ path: path.relative(outDir, fileName).split(path.sep).join("/"), text });
  });
  if (result.emitSkipped) throw new ToolFailure(`the sources of ${path.basename(workspaceDirectory)} could not be emitted`);
  return emitted.sort((a, b) => (a.path < b.path ? -1 : 1));
}
