/** A request or environment problem (an unreadable file, an invalid contract), not a verification verdict. */
export class ToolFailure extends Error {
  constructor(message: string) {
    super(message);
    this.name = "ToolFailure";
  }
}

/** The command line is wrong. */
export class UsageFailure extends ToolFailure {
  constructor(message: string) {
    super(message);
    this.name = "UsageFailure";
  }
}
