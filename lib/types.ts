export type TaskStatus = 'queued' | 'running' | 'succeeded' | 'failed' | 'skipped';

export interface Task {
  id: string;
  description: string;
  toolName: string;
  status: TaskStatus;
  dependencies: string[];
  input?: any;
  output?: any;
  error?: string;
  retryCount?: number;
  startTime?: number;
  endTime?: number;
}

export interface ExecutionPlan {
  id: string;
  goal: string;
  tasks: Task[];
  createdAt: number;
}

export interface StreamEvent {
  type: 'plan' | 'task_start' | 'task_progress' | 'task_complete' | 'task_error' | 'complete';
  data: any;
  timestamp: number;
}

export interface ToolResult {
  success: boolean;
  data?: any;
  error?: string;
}
