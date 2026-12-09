import "dotenv/config";
import { readFileSync } from "node:fs";
import OpenAI from "openai";
import { runWorkflow, type LLMCaller, type Workflow } from "./runner.js";

interface CliArgs {
  workflowPath?: string;
  input?: string;
  file?: string;
  model?: string;
  dryRun: boolean;
  help: boolean;
}

function parseArgs(argv: string[]): CliArgs {
  const args: CliArgs = { dryRun: false, help: false };
  for (let i = 0; i < argv.length; i++) {
    const arg = argv[i];
    if (arg === "--help" || arg === "-h") args.help = true;
    else if (arg === "--dry-run") args.dryRun = true;
    else if (arg === "--input" || arg === "-i") args.input = argv[++i];
    else if (arg === "--file" || arg === "-f") args.file = argv[++i];
    else if (arg === "--model" || arg === "-m") args.model = argv[++i];
    else if (!arg.startsWith("-") && !args.workflowPath) args.workflowPath = arg;
  }
  return args;
}

function printHelp(): void {
  console.log(`Usage: npm start -- <workflow.json> [--input "text" | --file path] [--model gpt-4o-mini] [--dry-run]`);
}

async function main(): Promise<void> {
  const args = parseArgs(process.argv.slice(2));
  if (args.help || !args.workflowPath) {
    printHelp();
    process.exit(args.help ? 0 : 1);
  }

  const workflow = JSON.parse(readFileSync(args.workflowPath, "utf8")) as Workflow;
  const input = args.file
    ? readFileSync(args.file, "utf8")
    : (args.input ?? "");
  const defaultModel = args.model ?? process.env.OPENAI_MODEL ?? "gpt-4o-mini";

  let callLLM: LLMCaller;
  if (args.dryRun) {
    callLLM = async ({ model, prompt }) => `[dry-run:${model}] ${prompt}`;
  } else {
    const apiKey = process.env.OPENAI_API_KEY;
    if (!apiKey) {
      throw new Error("Missing OPENAI_API_KEY environment variable.");
    }
    const client = new OpenAI({ apiKey });
    callLLM = async ({ model, prompt, system }) => {
      const messages: OpenAI.ChatCompletionMessageParam[] = [];
      if (system) messages.push({ role: "system", content: system });
      messages.push({ role: "user", content: prompt });

      const response = await client.chat.completions.create({ model, messages });
      return response.choices[0]?.message?.content?.trim() ?? "";
    };
  }

  console.log(`Running workflow: ${workflow.name}`);
  const { steps } = await runWorkflow(workflow, input, callLLM, defaultModel);

  for (const step of steps) {
    console.log(`\n--- [${step.id}] ---`);
    console.log(step.output);
  }
}

main().catch((err: unknown) => {
  const message = err instanceof Error ? err.message : String(err);
  console.error(`Error: ${message}`);
  process.exit(1);
});
