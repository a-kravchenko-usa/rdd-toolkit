// `ws` loads two optional native add-ons, `bufferutil` and `utf-8-validate`, when it can resolve them from
// the environment around the package. Studio ships neither and must never run native code that it did not
// ship, so `ws` is told, before it is loaded, not to look for them (its own switches, read once when its
// modules load). The switches are set only while `ws` loads and are removed again, so that the process
// environment, which the browser opener inherits, is left as it was found. A switch that the user already
// set is the user's and is never touched. (On every supported Node, `ws` uses Node's own `isUtf8` and never
// looks for `utf-8-validate`; the second switch is kept for the older Node that `ws` itself still supports.)

const SWITCHES = ["WS_NO_BUFFER_UTIL", "WS_NO_UTF_8_VALIDATE"] as const;

/** Runs `load`, which loads `ws`, with the switches set, and removes the ones this call set, whatever happens. */
export async function withoutOptionalAddOns<T>(load: () => Promise<T>): Promise<T> {
  const set: string[] = [];
  for (const name of SWITCHES) {
    if (process.env[name] === undefined) {
      process.env[name] = "1";
      set.push(name);
    }
  }
  try {
    return await load();
  } finally {
    for (const name of set) delete process.env[name];
  }
}
