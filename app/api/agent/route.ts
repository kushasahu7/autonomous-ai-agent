import { NextRequest } from 'next/server';
import { generatePlan } from '@/lib/agent/planner';
import { ExecutionEngine } from '@/lib/agent/executor';
import { StreamEvent } from '@/lib/types';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

export async function POST(request: NextRequest) {
  try {
    const { goal } = await request.json();

    if (!goal || typeof goal !== 'string') {
      return new Response('Invalid goal', { status: 400 });
    }

    console.log('Starting execution for goal:', goal);

    const encoder = new TextEncoder();
    const stream = new ReadableStream({
      async start(controller) {
        try {
          console.log('Generating plan...');
          const plan = await generatePlan(goal);
          console.log('Plan generated with', plan.tasks.length, 'tasks');
          
          const engine = new ExecutionEngine(plan, (event: StreamEvent) => {
            console.log('Streaming event:', event.type);
            const data = JSON.stringify(event) + '\n';
            controller.enqueue(encoder.encode(data));
          });

          console.log('Starting execution...');
          await engine.execute();
          console.log('Execution complete');
          
          controller.close();
        } catch (error) {
          console.error('Execution error:', error);
          const errorEvent: StreamEvent = {
            type: 'task_error',
            data: { error: (error as Error).message, stack: (error as Error).stack },
            timestamp: Date.now(),
          };
          controller.enqueue(encoder.encode(JSON.stringify(errorEvent) + '\n'));
          controller.close();
        }
      },
    });

    return new Response(stream, {
      headers: {
        'Content-Type': 'text/event-stream',
        'Cache-Control': 'no-cache, no-transform',
        'Connection': 'keep-alive',
        'X-Accel-Buffering': 'no',
      },
    });
  } catch (error) {
    console.error('Request error:', error);
    return new Response(JSON.stringify({ error: (error as Error).message }), {
      status: 500,
      headers: { 'Content-Type': 'application/json' },
    });
  }
}

