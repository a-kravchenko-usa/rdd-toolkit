/** The request was refused. Nothing was changed. The command exits with 1. */
export class Rejection extends Error {
  constructor(message: string) {
    super(message);
    this.name = "Rejection";
  }
}

/** The command could not run: a malformed command line (`usage`) or an unreadable or unwritable file (`operational`). It exits with 2. */
export class ToolFailure extends Error {
  readonly category: "usage" | "operational";

  constructor(category: "usage" | "operational", message: string) {
    super(message);
    this.name = "ToolFailure";
    this.category = category;
  }
}
