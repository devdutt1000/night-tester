import {
  AgentWorkflowRunner, OmegaRuntime, ProviderRegistry, ToolRegistry,
  defineWorkflow, inputStep, outputStep, tool, toolStep,
} from "@future-agi/omega-core";
import { clearCheckpoint, loadCheckpoint, saveCheckpoint, update } from "../state/db.js";
import { log } from "../state/log.js";
import { scout, scoutRound2 } from "./scout.js";
import { writeTests } from "./writer.js";
import { check } from "./checker.js";
import { maybeScan, morningReport, openPullRequest } from "./reporter.js";

// The 4 agents as Omega tools. Each is plain code (Writer shells out to Tirion), so no model is needed here.
const agents = [
  tool({
    name: "scout", description: "Queue source files by coverage, lowest first.", inputSchema: {},
    execute: async () => { await scout(); return { ok: true }; },
  }),
  tool({
    name: "scout_round2", description: "Queue done files under the branch coverage target.", inputSchema: {},
    execute: async () => ({ queued: await scoutRound2() }),
  }),
  tool({
    name: "write_tests", description: "Writer: Tirion writes a Vitest file for one source file.",
    inputSchema: { src: "string", testPath: "string", feedback: "string", round: "number" },
    execute: async ({ src, testPath, feedback, round }: any) => writeTests(src, testPath, feedback || null, round),
  }),
  tool({
    name: "check_tests", description: "Checker: typecheck, whole suite, coverage must rise.",
    inputSchema: { src: "string", testPath: "string", before: "number", round: "number", writeOk: "boolean", writeReason: "string" },
    execute: async ({ src, testPath, before, round, writeOk, writeReason }: any) => {
      update(src, { status: "checking" });
      return writeOk ? check(src, testPath, before, round) : { pass: false, after: null, reason: writeReason };
    },
  }),
  tool({
    name: "sonar_scan", description: "Reporter: SonarQube Cloud scan if the last one was 2h+ ago.", inputSchema: {},
    execute: async () => { await maybeScan(); return { ok: true }; },
  }),
  tool({
    name: "morning", description: "Reporter: morning report and one PR.", inputSchema: {},
    execute: async () => { await openPullRequest(morningReport()); return { ok: true }; },
  }),
];

const registry = new ToolRegistry();
for (const a of agents) registry.register(a as any);
const runtime = new OmegaRuntime({ tools: registry, providers: new ProviderRegistry() } as any);

const step = (id: string, name: string, args: Record<string, string> = {}) => toolStep(id, name, { arguments: args } as any);
const workflow = (id: string, steps: any[], outputFrom = steps.at(-1).id) =>
  defineWorkflow({ id, name: id, steps: [inputStep(), ...steps, outputStep("final", { inputFrom: `nodes.${outputFrom}.content` } as any)] } as any).workflow;

/** Per file: Writer hands its test file to Checker, then Reporter scans if due. */
const fileFlow = workflow("night-tester-file", [
  step("write", "write_tests", { src: "{{input.src}}", testPath: "{{input.testPath}}", feedback: "{{input.feedback}}", round: "{{input.round}}" }),
  step("check", "check_tests", {
    src: "{{input.src}}", testPath: "{{input.testPath}}", before: "{{input.before}}", round: "{{input.round}}",
    writeOk: "{{nodes.write.content.ok}}", writeReason: "{{nodes.write.content.reason}}",
  }),
  step("scan", "sonar_scan"),
], "check");
const scoutFlow = workflow("night-tester-scout", [step("scout", "scout")]);
const round2Flow = workflow("night-tester-round2", [step("scout_round2", "scout_round2")]);
const morningFlow = workflow("night-tester-morning", [step("scan", "sonar_scan"), step("morning", "morning")]);

export interface FileInput { src: string; testPath: string; feedback: string; round: number; before: number }

/**
 * Runs one file through Omega. Omega's checkpoint is saved to SQLite after every step, so after a
 * crash the file resumes at the step that was cut off (e.g. a finished Writer is not re-run).
 */
export async function runFileFlow(input: FileInput): Promise<{ pass: boolean; after: number | null; reason: string }> {
  const runner = new AgentWorkflowRunner({
    runtime, agents: [],
    onEvent: (e: any) => { if (e.kind === "workflow.checkpointed") saveCheckpoint(input.src, e.checkpoint); },
  } as any);
  const saved = loadCheckpoint(input.src);
  let result: any;
  if (saved && saved.phase !== "finished") {
    log("omega", `${input.src}: resuming workflow after [${saved.completedNodeIds.join(", ")}]`);
    result = await runner.resume(fileFlow, { input: saved.state.input }, { checkpoint: saved } as any);
  } else {
    result = await runner.run(fileFlow, { input } as any);
  }
  clearCheckpoint(input.src);
  if (result.status !== "succeeded" || !result.output) return { pass: false, after: null, reason: `omega workflow ${result.status}` };
  return result.output;
}

async function runSimple(flow: any) {
  const r: any = await new AgentWorkflowRunner({ runtime, agents: [] } as any).run(flow, { input: {} } as any);
  if (r.status !== "succeeded") throw new Error(`omega workflow ${flow.id} ${r.status}`);
  return r.output;
}
export const runScout = () => runSimple(scoutFlow);
export const runRound2 = async () => Number((await runSimple(round2Flow))?.queued ?? 0);
export const runMorning = () => runSimple(morningFlow);
