# LLM Workflow Automation Tool

Minimal Node.js + TypeScript CLI for running sequential OpenAI prompt workflows defined in JSON.

## Setup

```bash
npm install
cp .env.example .env
# Set OPENAI_API_KEY in .env
```

## Usage

Run the example workflow:

```bash
npx tsx src/index.ts workflows/summarize.json --input "We shipped v1 today. Next week we need docs, tests, and monitoring."
```

Preview rendered prompts without calling the OpenAI API:

```bash
npx tsx src/index.ts workflows/summarize.json --input "Hello world" --dry-run
```

Or pass input from a file and override the model:

```bash
npx tsx src/index.ts workflows/summarize.json --file notes.txt --model gpt-4o
```

## Workflow Format

```json
{
  "name": "Workflow Name",
  "model": "gpt-4o-mini",
  "steps": [
    {
      "id": "step_1",
      "system": "Optional system prompt",
      "prompt": "Process: {{input}}"
    },
    {
      "id": "step_2",
      "prompt": "Follow up on {{prev}} (or {{steps.step_1}})"
    }
  ]
}
```

## Scripts

- `npm run build` — compile TypeScript to `dist/`
- `npm test` — run unit tests
