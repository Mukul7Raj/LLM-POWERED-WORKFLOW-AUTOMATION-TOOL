import test from "node:test";
import assert from "node:assert/strict";
import { renderTemplate, runWorkflow, type Workflow } from "./runner.js";

test("renderTemplate replaces input, prev, and named step outputs", () => {
  const rendered = renderTemplate(
    "In: {{input}} | Prev: {{prev}} | First: {{steps.first}} | Unknown: {{steps.missing}}",
    "raw text",
    "second output",
    { first: "first output" },
  );

  assert.equal(
    rendered,
    "In: raw text | Prev: second output | First: first output | Unknown: {{steps.missing}}",
  );
});

test("runWorkflow chains step outputs sequentially", async () => {
  const workflow: Workflow = {
    name: "Test Chain",
    model: "gpt-4o-mini",
    steps: [
      { id: "draft", prompt: "Draft from: {{input}}" },
      { id: "refine", prompt: "Refine: {{prev}} (orig: {{input}}, draft: {{steps.draft}})" },
    ],
  };

  const calls: Array<{ model: string; prompt: string }> = [];
  const result = await runWorkflow(workflow, "hello", async ({ model, prompt }) => {
    calls.push({ model, prompt });
    return `out(${calls.length})`;
  });

  assert.equal(calls.length, 2);
  assert.equal(calls[0].prompt, "Draft from: hello");
  assert.equal(calls[1].prompt, "Refine: out(1) (orig: hello, draft: out(1))");
  assert.equal(result.finalOutput, "out(2)");
});
