import { ExecutionPlan, Task, StreamEvent } from '@/lib/types';
import { tools } from './tools';
import { retryWithBackoff } from '../utils/retry';

export class ExecutionEngine {
  private plan: ExecutionPlan;
  private onEvent: (event: StreamEvent) => void;

  constructor(plan: ExecutionPlan, onEvent: (event: StreamEvent) => void) {
    this.plan = plan;
    this.onEvent = onEvent;
  }

  private emitEvent(type: StreamEvent['type'], data: any) {
    this.onEvent({
      type,
      data,
      timestamp: Date.now(),
    });
  }

  private getExecutableTasks(): Task[] {
    return this.plan.tasks.filter(task => {
      if (task.status !== 'queued') return false;
      
      return task.dependencies.every(depId => {
        const depTask = this.plan.tasks.find(t => t.id === depId);
        return depTask?.status === 'succeeded';
      });
    });
  }

  private async executeTask(task: Task): Promise<void> {
    task.status = 'running';
    task.startTime = Date.now();
    task.retryCount = 0;
    
    this.emitEvent('task_start', { taskId: task.id, description: task.description });

    const tool = tools[task.toolName];
    if (!tool) {
      task.status = 'failed';
      task.error = `Tool ${task.toolName} not found`;
      this.emitEvent('task_error', { taskId: task.id, error: task.error });
      return;
    }

    try {
      const input = this.prepareTaskInput(task);
      const result = await retryWithBackoff(
        () => tool.execute(input),
        3,
        1000
      );

      if (result.success) {
        task.status = 'succeeded';
        task.output = result.data;
        task.endTime = Date.now();
        this.emitEvent('task_complete', { 
          taskId: task.id, 
          output: result.data,
          duration: task.endTime - task.startTime!
        });
      } else {
        throw new Error(result.error || 'Task failed');
      }
    } catch (error) {
      console.error('Error executing task:', task.id, error);
      task.status = 'failed';
      task.error = (error as Error).message;
      task.endTime = Date.now();
      this.emitEvent('task_error', { 
        taskId: task.id, 
        error: task.error 
      });
    }
  }

  private extractScalarFromOutput(output: any): string | undefined {
    const toNumString = (n: any) => {
      if (typeof n === 'number') return String(n);
      if (typeof n === 'string') {
        const maybe = n.replace(/,/g, '').trim();
        if (/^-?\d+(?:\.\d+)?$/.test(maybe)) return maybe;
      }
      return undefined;
    };

    if (output == null) return undefined;
    if (typeof output === 'number') return String(output);
    if (typeof output === 'string') {
      const m = output.match(/-?\d{1,3}(?:,\d{3})*(?:\.\d+)?|-?\d+(?:\.\d+)?/);
      return m ? m[0].replace(/,/g, '') : undefined;
    }
    if (typeof output === 'object') {
      const direct = toNumString(output.result) || toNumString(output.value) || toNumString(output.price) || toNumString(output.close) || toNumString(output.closing_price) || toNumString(output.index);
      if (direct) return direct;
      if (typeof output.answer === 'string') {
        const m = output.answer.match(/-?\d{1,3}(?:,\d{3})*(?:\.\d+)?|-?\d+(?:\.\d+)?/);
        if (m) return m[0].replace(/,/g, '');
      }
    }
    return undefined;
  }

  private prepareTaskInput(task: Task): any {
    console.log('Preparing task input for:', task.id);
    const input = {... task.input};
    if (!input.value) {
      input.value = task.description;
    }
    
    task.dependencies.forEach(depId => {
      const depTask = this.plan.tasks.find(t => t.id === depId);
      if (depTask?.output) {
        input[`${depId}_output`] = depTask.output;
        const placeholder = `${depId}`;
        const scalar = this.extractScalarFromOutput(depTask.output);
        if (typeof input.value === 'string' && input.value.includes(placeholder) && scalar !== undefined) {
          input.value = input.value.split(placeholder).join(scalar);
        } else if (depTask.toolName === 'web_search') {
          if (task.toolName !== 'calculator') {
            const query = depTask.output.query || '';
            const answer = depTask.output.answer || '';
            input.value += ` ${query}:${answer}`.trim();
          }
        } else if (task.toolName !== 'calculator') {
          input.value += ` ${typeof depTask.output === 'string' ? depTask.output : JSON.stringify(depTask.output)}`;
        }
      }
      console.log('Input: for task', task.id, task.toolName, input);
    });
    if (Object.keys(input).length === 0) {
      input.value = task.description;
    }
    return input;
  }

  async execute(): Promise<ExecutionPlan> {
    this.emitEvent('plan', { plan: this.plan });

    while (true) {
      const executableTasks = this.getExecutableTasks();
      
      if (executableTasks.length === 0) {
        const hasQueued = this.plan.tasks.some(t => t.status === 'queued');
        const hasRunning = this.plan.tasks.some(t => t.status === 'running');

        if (!hasRunning && hasQueued) {
          const now = Date.now();
          for (const t of this.plan.tasks) {
            if (t.status === 'queued') {
              t.status = 'failed';
              t.error = 'Task could not be executed due to unmet or failed dependencies';
              t.endTime = now;
              this.emitEvent('task_error', { taskId: t.id, error: t.error });
            }
          }
          break;
        }

        if (!hasQueued && !hasRunning) {
          break;
        }

        await new Promise(resolve => setTimeout(resolve, 100));
        continue;
      }

      await Promise.allSettled(
        executableTasks.map(task => this.executeTask(task))
      );
    }

    this.emitEvent('complete', { plan: this.plan });
    return this.plan;
  }
}
