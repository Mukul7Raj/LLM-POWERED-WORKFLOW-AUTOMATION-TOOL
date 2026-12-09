export interface WorkflowStep {
  id: string;
  prompt: string;
  system?: string;
  model?: string;
}

export interface Workflow {
  name: string;
  model?: string;
  steps: WorkflowStep[];
}

export interface StepResult {
  id: string;
  prompt: string;
  output: string;
}

export type LLMCaller = (params: {
  model: string;
  prompt: string;
  system?: string;
}) => Promise<string>;

/** Replace {{input}}, {{prev}}, and {{steps.<id>}} placeholders in a prompt. */
export function renderTemplate(
  template: string,
  input: string,
  prev: string,
  outputs: Record<string, string>,
): string {
  return template.replace(/\{\{\s*([a-zA-Z0-9_.-]+)\s*\}\}/g, (match, key: string) => {
    if (key === "input") return input;
    if (key === "prev") return prev;
    if (key.startsWith("steps.")) {
      const stepId = key.slice("steps.".length);
      return stepId in outputs ? outputs[stepId] : match;
    }
    return match;
  });
}

/** Execute a workflow sequentially, feeding each step's output to subsequent steps. */
export async function runWorkflow(
  workflow: Workflow,
  input: string,
  callLLM: LLMCaller,
  defaultModel = "gpt-4o-mini",
): Promise<{ steps: StepResult[]; finalOutput: string }> {
  if (!workflow.steps?.length) {
    throw new Error("Workflow must define at least one step.");
  }

  const outputs: Record<string, string> = {};
  const results: StepResult[] = [];
  let prev = input;

  for (const step of workflow.steps) {
    if (!step.id || !step.prompt) {
      throw new Error("Each step must include non-empty 'id' and 'prompt' fields.");
    }

    const prompt = renderTemplate(step.prompt, input, prev, outputs);
    const model = step.model ?? workflow.model ?? defaultModel;
    const output = await callLLM({ model, prompt, system: step.system });

    outputs[step.id] = output;
    prev = output;
    results.push({ id: step.id, prompt, output });
  }

  return { steps: results, finalOutput: prev };
}
