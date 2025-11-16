import { google } from '@ai-sdk/google';
import { generateObject } from 'ai';
import { z } from 'zod';
import { ExecutionPlan, Task } from '@/lib/types';

const TaskSchema = z.object({
  id: z.string(),
  description: z.string(),
  toolName: z.enum(['web_search', 'calculator', 'api_fetch', 'other']),
  dependencies: z.array(z.string()),
  input: z.any().optional(),
});

const PlanSchema = z.object({
  tasks: z.array(TaskSchema),
});

export async function generatePlan(goal: string): Promise<ExecutionPlan> {
  console.log('Generating plan for goal:', goal);
  const { object } = await generateObject({
    model: google('gemini-2.5-flash'),
    schema: PlanSchema,
    prompt: `You are an AI task planner. Your job is to convert a user goal into a structured, step-by-step execution plan.

---

### User Goal
"${goal}"

---

### Instructions

Break down the goal into the minimum number of clear, logically ordered tasks.

Each task must:
- Have a unique ID ("task_1", "task_2", …).
- Contain a precise and concise description of what to do.
- Specify the correct tool to use:
  - "web_search" → Search the web for factual or up-to-date information.
  - "calculator" → Perform numeric computation or analysis.
  - "api_fetch" → Retrieve or send data via an API (specify endpoint and HTTP method).
  - "other" → For conversational, reasoning, or summarization tasks (e.g., greetings, acknowledgements, text drafting, or date manipulations).

Each task may optionally list dependencies (IDs of tasks whose output it relies on).

---

### Additional Rules

1. Use the simplest tool that satisfies the task’s need.
2. Parallelizable tasks (no dependencies) should have empty "dependencies".
3. For dependent tasks, reference prior task IDs directly (e.g., "dependencies": ["task_1"]).
4. If a "calculator" tool is used:
   - Include only the expression in "input".
   - Use task IDs to reference dependent results (e.g., "input": "task_2 + task_3").
5. If an "api_fetch" tool is used:
   - Include both "url" and "method" in the "input" field.
6. If the task involves date or text reasoning (not a factual lookup), use "toolName": "other".
7. Never explain or comment in the JSON output — only return the structured object.

---

### Output Format

Return a valid JSON object with the following structure (no Markdown formatting, no extra text):

{
  "tasks": [
    {
      "id": "task_1",
      "description": "Describe what this task does",
      "toolName": "web_search" | "calculator" | "api_fetch" | "other",
      "dependencies": [],
      "input": null
    }
  ]
}

---

### Notes
- Keep descriptions action-focused ("Fetch", "Calculate", "Summarize", etc.).
- Do not merge logically distinct steps.
- Avoid generic terms like "analyze data" unless you specify what data and why.`
  });

  const tasks: Task[] = object.tasks.map(task => ({
    ...task,
    input: typeof task.input === 'string' ? {value: task.input} : {... task.input},
    status: 'queued' as const,
  }));
  console.log('Plan in planner:', JSON.stringify(tasks, null, 2));

  return {
    id: `plan_${Date.now()}`,
    goal,
    tasks,
    createdAt: Date.now(),
  };
}

