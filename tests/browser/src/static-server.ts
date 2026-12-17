import { readFile } from "node:fs/promises";
import http from "node:http";
import path from "node:path";

// A static file server for consumer and fixture pages: loopback only, an ephemeral port, the files of one directory and nothing else,
// every response under the strict policy a consumer of the presentation package is expected to be able to keep.

export const STRICT_POLICY = "default-src 'none'; script-src 'self'; style-src 'self'; img-src 'self'";

const TYPES: Readonly<Record<string, string>> = {
  ".html": "text/html; charset=utf-8",
  ".js": "text/javascript; charset=utf-8",
  ".css": "text/css; charset=utf-8",
  ".json": "application/json; charset=utf-8",
  ".svg": "image/svg+xml",
  ".png": "image/png",
};

export interface StaticServer {
  /** `http://127.0.0.1:<port>`. */
  readonly origin: string;
  close(): Promise<void>;
}

export async function serveDirectory(directory: string): Promise<StaticServer> {
  const root = path.resolve(directory);
  const server = http.createServer((request, response) => {
    const headers = { "Content-Security-Policy": STRICT_POLICY, "X-Content-Type-Options": "nosniff", "Cache-Control": "no-store" };
    const refuse = (): void => {
      response.writeHead(404, headers).end();
    };
    // Browsers ask for one unbidden: there is none, and its absence is not an error of the page under test.
    if (request.url === "/favicon.ico") {
      response.writeHead(204, headers).end();
      return;
    }
    let file: string;
    try {
      const pathname = decodeURIComponent(new URL(request.url ?? "/", "http://127.0.0.1").pathname);
      file = path.join(root, pathname === "/" ? "index.html" : pathname);
    } catch {
      refuse();
      return;
    }
    if (request.method !== "GET" || !file.startsWith(root + path.sep)) {
      refuse();
      return;
    }
    readFile(file).then((body) => {
      response.writeHead(200, { ...headers, "Content-Type": TYPES[path.extname(file)] ?? "application/octet-stream" }).end(body);
    }, refuse);
  });
  await new Promise<void>((resolve, reject) => {
    server.once("error", reject);
    server.listen(0, "127.0.0.1", () => resolve());
  });
  const address = server.address();
  if (address === null || typeof address === "string") throw new Error("the static server has no port");
  return {
    origin: `http://127.0.0.1:${String(address.port)}`,
    close: () =>
      new Promise<void>((resolve, reject) => {
        server.close((error) => (error === undefined ? resolve() : reject(error)));
        server.closeAllConnections();
      }),
  };
}
