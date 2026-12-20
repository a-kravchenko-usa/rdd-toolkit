import type { CommandId } from "@rdd-toolkit/agents/invocation";
import type { TargetKind } from "../../../core/src/shared/targets.js";

// The data the board and the letter are given (Story v2/010 and v3/002; here since Story v3/005, Slice 13): which agents there are and what each offers, earlier conversations as data, the
// exact command text as composed, and the answer to a send. Shapes only: how any of them travels, and to whom, is the application's.

export interface Target {
  readonly kind: TargetKind;
  readonly path: string | null;
}

export type Destination =
  | { readonly kind: "new"; readonly model: string | null; readonly effort: string | null; readonly modelId?: string }
  | { readonly kind: "continue" | "running"; readonly conversation: string };

export type ConversationState = "running" | "reserved" | "ended-normally" | "ended-forcibly";
export interface Conversation {
  readonly id: string;
  /** The integration whose agent the conversation is with. */
  readonly agent: string;
  readonly label: string;
  readonly started: CommandId;
  readonly state: ConversationState;
  /** The name given through the rename (Story v3/007), shown in place of the command and terminal when there is one. */
  readonly name?: string;
  readonly exit?: { readonly code: number } | { readonly signal: string };
}

export interface Choice {
  readonly id: string;
  readonly label: string;
}

export interface CommandState {
  readonly id: CommandId;
  readonly available: boolean;
  /** Why not, when the server said so. */
  readonly reason?: string;
  /** For `limited`: the agent integration's own words about why it cannot be sent this command here (Story v3/002). */
  readonly explanation?: string;
}

/** One agent the project offers, with what its adapter declares. A control exists only for what is declared here. */
export interface Agent {
  readonly id: string;
  readonly displayName: string;
  readonly commands: readonly CommandState[];
  readonly choices: { readonly models: readonly Choice[]; readonly efforts: readonly Choice[] };
  /** The agent takes a model id that the user types. */
  readonly modelInput?: true;
  /** How a running session's effort is changed: what may be put at its prompt, and what the user then does. */
  readonly effortChange?: { readonly prompt: string; readonly hint: string };
  /** What is said in place of a continuation. */
  readonly continuationHint?: string;
  /** The agent's adapter declares a rename of its own sessions (Story v3/007). */
  readonly canRename?: true;
  /** A line shown wherever a command is about to be sent to this agent. */
  readonly notice?: string;
}

export type Commands =
  | {
      readonly type: "commands";
      readonly status: "available";
      readonly agents: readonly Agent[];
      /** The agent a command was last sent to from this instance, or `null`. */
      readonly lastAgent: string | null;
      readonly conversations: readonly Conversation[];
    }
  | { readonly type: "commands"; readonly status: "unavailable"; readonly reason: string };

export type PreviewResult = { readonly type: "preview-result"; readonly request: string; readonly revision: number } & ({ readonly outcome: "composed"; readonly prompt: string; readonly notice?: string } | { readonly outcome: "refused"; readonly reason: string });

export type DispatchResult = { readonly type: "dispatch-result"; readonly request: string } & (
  | { readonly outcome: "started"; readonly session: string; readonly label: string; readonly agent: string; readonly command: CommandId; readonly model?: string; readonly modelId?: string; readonly effort?: string; readonly continued: boolean }
  | { readonly outcome: "delivered"; readonly session: string; readonly label: string; readonly agent: string; readonly command: CommandId }
  | { readonly outcome: "refused"; readonly reason: string }
);

