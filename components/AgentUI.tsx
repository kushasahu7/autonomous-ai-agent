'use client';

import { useEffect, useRef, useState } from 'react';
import styled, { keyframes } from 'styled-components';
import { ExecutionPlan, StreamEvent, Task } from '@/lib/types';
import { PlanView } from './PlanView';
import { Loader2 } from 'lucide-react';

type TimelineStatus = 'running' | 'succeeded' | 'failed';

interface TimelineEntry {
  id: string;
  label: string;
  status: TimelineStatus;
  detail?: any;
  timestamp: number;
}

interface ResultEntry {
  id: string;
  description: string;
  tool: Task['toolName'];
  input?: any;
  output?: any;
}

interface RunRecord {
  id: string;
  goal: string;
  startedAt: number | null;
  endedAt: number;
  plan: ExecutionPlan;
  timeline: TimelineEntry[];
  results: ResultEntry[];
  events: StreamEvent[];
}

const Container = styled.div`
  min-height: 100vh;
  padding: 2rem 1rem 4rem 1rem;
  color: var(--foreground);
  background: var(--background);
`;

const Content = styled.div`
  margin: 0 auto;
  color: var(--foreground);
  max-width: 1200px;
`;

const Header = styled.div`
  margin-bottom: 2rem;
`;

const Title = styled.h1`
  font-size: 2.5rem;
  font-weight: 700;
  margin-bottom: 0.5rem;
`;

const Subtitle = styled.p`
  color: #94a3b8;
  font-size: 1rem;
`;

const Form = styled.form`
  margin-bottom: 2rem;
  color: var(--foreground);
`;

const FormCard = styled.div`
  border-radius: 1rem;
  padding: 1.5rem;
  background: rgba(255, 255, 255, 0.02);
  border: 1px solid rgba(255, 255, 255, 0.08);
  box-shadow: 0 20px 45px rgba(15, 23, 42, 0.4);
  backdrop-filter: blur(18px);
`;

const Label = styled.label`
  display: block;
  font-size: 0.9rem;
  font-weight: 600;
  margin-bottom: 0.5rem;
`;

const Textarea = styled.textarea<{ disabled?: boolean }>`
  width: 100%;
  height: 8rem;
  padding: 0.85rem;
  border-radius: 0.75rem;
  font-size: 0.95rem;
  resize: none;
  transition: all 0.2s;
  background-color: rgba(15, 23, 42, 0.85);
  color: #f8fafc;
  border: 1px solid rgba(148, 163, 184, 0.3);
  
  &:focus {
    outline: none;
    border-color: #3b82f6;
    box-shadow: 0 0 0 2px rgba(59, 130, 246, 0.3);
  }
  
  &:disabled {
    background-color: rgba(30, 41, 59, 0.8);
    cursor: not-allowed;
    color: rgba(255, 255, 255, 0.7);
  }
  
  &::placeholder {
    color: rgba(148, 163, 184, 0.8);
  }
`;

const FormFooter = styled.div`
  margin-top: 1.5rem;
  display: flex;
  justify-content: space-between;
  align-items: center;
  gap: 1rem;
  
  @media (max-width: 640px) {
    flex-direction: column;
    align-items: flex-start;
  }
`;

const HelpText = styled.p`
  font-size: 0.85rem;
  color: #94a3b8;
  flex: 1;
`;

const SubmitButton = styled.button<{ disabled?: boolean }>`
  display: flex;
  align-items: center;
  gap: 0.5rem;
  padding: 0.65rem 1.75rem;
  background: linear-gradient(135deg,rgb(0, 0, 0),rgb(70, 70, 70));
  color: white;
  border-radius: 0.75rem;
  border: none;
  font-weight: 600;
  font-size: 0.95rem;
  cursor: ${props => props.disabled ? 'not-allowed' : 'pointer'};
  transition: transform 0.2s, opacity 0.2s;
  white-space: nowrap;
  
  opacity: ${props => props.disabled ? 0.65 : 1};
  
  &:hover {
    transform: ${props => props.disabled ? 'none' : 'translateY(-1px)'};
  }
  
  &:active {
    transform: ${props => props.disabled ? 'none' : 'scale(0.98)'};
  }
`;

const spin = keyframes`
  to {
    transform: rotate(360deg);
  }
`;

const SpinnerIcon = styled(Loader2)`
  animation: ${spin} 1s linear infinite;
`;

const Dashboard = styled.div`
  display: grid;
  grid-template-columns: minmax(0, 1.15fr) minmax(0, 0.85fr);
  gap: 1.5rem;
  margin-top: 2rem;

  @media (max-width: 1100px) {
    grid-template-columns: 1fr;
  }
`;

const Panel = styled.div`
  padding: 1.5rem;
  border-radius: 0.75rem;
  box-shadow: 0 25px 50px rgba(15, 23, 42, 0.45);
  backdrop-filter: blur(20px);
`;

const PanelTitle = styled.div`
  font-size: 0.85rem;
  text-transform: uppercase;
  letter-spacing: 0.2em;
  color: rgba(255, 255, 255, 0.6);
  margin-bottom: 1.25rem;
`;

const ActiveStatus = styled.div`
  font-size: 1rem;
  font-weight: 600;
  margin-bottom: 0.5rem;
  min-height: 2rem;
`;

const TimelineList = styled.ul`
  display: flex;
  flex-direction: column;
  gap: 0.5rem;
  list-style: none;
  padding: 0;
  margin: 0;
`;

const TimelineItem = styled.li<{ $status: TimelineStatus }>`
  display: flex;
  align-items: flex-start;
  gap: 0.6rem;
`;

const Bullet = styled.span<{ $status: TimelineStatus }>`
  display: inline-block;
  width: 8px;
  height: 8px;
  margin-top: 8px;
  border-radius: 50%;
  background: ${props => {
    switch (props.$status) {
      case 'succeeded':
        return '#22c55e';
      case 'failed':
        return '#ef4444';
      default:
        return '#3b82f6';
    }
  }};
`;

const TimelineText = styled.div`
  flex: 1;
`;

const TimelineLabel = styled.div`
  font-weight: 400;
  font-size: 0.9rem;
`;

const TimelineDetail = styled.div`
  font-size: 0.85rem;
  color: rgba(255, 255, 255, 0.75);
  white-space: pre-wrap;
`;

const PlaceholderText = styled.div`
  font-size: 0.9rem;
  color: rgba(255, 255, 255, 0.5);
`;

const ResultPanel = styled(Panel)`
  margin-top: 2rem;
`;

const ResultList = styled.div`
  display: flex;
  flex-direction: column;
  gap: 1rem;
`;

const ResultItem = styled.div`
  padding: 1rem;
  border-radius: 0.9rem;
  border: 1px solid rgba(255, 255, 255, 0.08);
  background: rgba(255, 255, 255, 0.02);
`;

const ResultTitle = styled.div`
  font-weight: 600;
  margin-bottom: 0.35rem;
  color: #f8fafc;
`;

const ResultOutput = styled.pre`
  font-size: 1.0rem;
  white-space: pre-wrap;
  color: rgba(255, 255, 255, 0.8);
  margin: 0;
`;

const ResultSubtle = styled.div`
  font-size: 0.85rem;
  color: rgba(255, 255, 255, 0.6);
`;

const Link = styled.a`
  color: #93c5fd;
  text-decoration: none;
  &:hover { text-decoration: underline; }
`;

const GraphPanel = styled(Panel)`
  min-height: 420px;
`;

const HistoryPanel = styled(Panel)`
  margin-top: 1.5rem;
`;

const HistoryList = styled.div`
  display: flex;
  flex-direction: column;
  gap: 0.5rem;
`;

const HistoryItem = styled.button`
  background: transparent;
  border: 1px solid rgba(255, 255, 255, 0.08);
  color: var(--foreground);
  text-align: left;
  padding: 0.6rem 0.8rem;
  border-radius: 0.6rem;
  cursor: pointer;
  transition: background 0.15s ease;
  &:hover { background: rgba(255, 255, 255, 0.04); }
`;

const SmallRow = styled.div`
  display: flex;
  justify-content: space-between;
  gap: 0.75rem;
  font-size: 0.8rem;
  color: rgba(255, 255, 255, 0.7);
`;

export function AgentUI() {
  const [goal, setGoal] = useState('');
  const [isExecuting, setIsExecuting] = useState(false);
  const [isPaused, setIsPaused] = useState(false);
  const [controller, setController] = useState<AbortController | null>(null);
  const [plan, setPlan] = useState<ExecutionPlan | null>(null);
  const [timeline, setTimeline] = useState<TimelineEntry[]>([]);
  const [activeMessage, setActiveMessage] = useState('Waiting for a goal...');
  const [resultEntries, setResultEntries] = useState<ResultEntry[]>([]);
  const [eventsLog, setEventsLog] = useState<StreamEvent[]>([]);
  const runStartRef = useRef<number | null>(null);
  const [history, setHistory] = useState<RunRecord[]>([]);
  const activeGoalRef = useRef<string>('');

  const resetRunState = () => {
    setPlan(null);
    setTimeline([]);
    setResultEntries([]);
    setEventsLog([]);
    setActiveMessage('Planning will begin shortly...');
  };

  const loadHistory = () => {
    try {
      const historyKey = 'agent_runs_v1';
      const existingRaw = typeof window !== 'undefined' ? window.localStorage.getItem(historyKey) : null;
      const data = existingRaw ? JSON.parse(existingRaw) : (globalThis as any).__AGENT_RUNS__ || [];
      setHistory(data);
    } catch (e) {
      console.warn('Failed to load history', e);
      setHistory([]);
    }
  };

  useEffect(() => {
    loadHistory();
  }, []);

  const formatOutput = (output: any): string => {
    if (output === undefined || output === null) return '';
    if (typeof output === 'string') return output;
    if (typeof output === 'number' || typeof output === 'boolean') return String(output);
    try {
      return JSON.stringify(output, null, 2);
    } catch {
      return String(output);
    }
  };

  const formatOutputPreview = (output: any) => {
    const text = formatOutput(output);
    if (!text) return '';
    return text.length > 180 ? `${text.slice(0, 180)}…` : text;
  };

  const appendTimelineEntry = (entry: TimelineEntry) => {
    setTimeline(prev => [...prev, entry]);
  };

  const updateTimelineEntry = (id: string, updates: Partial<TimelineEntry>) => {
    setTimeline(prev => {
      const idx = prev.findIndex(item => item.id === id);
      if (idx === -1) {
        return [...prev, {
          id,
          label: updates.label || id,
          status: updates.status || 'running',
          detail: updates.detail,
          timestamp: Date.now(),
        }];
      }
      const clone = [...prev];
      clone[idx] = { ...clone[idx], ...updates };
      return clone;
    });
  };

  const collectResultEntries = (planSnapshot?: ExecutionPlan | null) => {
    if (!planSnapshot) {
      setResultEntries([]);
      return;
    }

    const entries: ResultEntry[] = planSnapshot.tasks
      .filter(task => task.status === 'succeeded')
      .map(task => ({
        id: task.id,
        description: task.description,
        tool: task.toolName as Task['toolName'],
        input: task.input,
        output: task.output,
      }))
      .filter(entry => entry.output !== undefined);
    console.log('Result entries:', entries);
    setResultEntries(entries);
  };

  const renderResult = (entry: ResultEntry) => {
    console.log('entry:', entry);
    const tool = entry.tool;
    if (tool === 'web_search') {
      const data = entry.output || {};
      return (
        <>
          <ResultOutput>{data.answer || ''}</ResultOutput>
        </>
      );
    }

    if (tool === 'calculator') {
      const out = entry.output || {};
      return (
        <>
          <ResultTitle>{entry.description}</ResultTitle>
          {out.expression && (
            <ResultSubtle>Expression: {out.expression}</ResultSubtle>
          )}
          <ResultOutput>{out.result !== undefined ? String(out.result) : ''}</ResultOutput>
        </>
      );
    }

    if (tool === 'api_fetch') {
      const jsonText = formatOutput(entry.output);
      return (
        <>
          <ResultTitle>{entry.description}</ResultTitle>
          {entry.input?.url && (
            <ResultSubtle>URL: {entry.input.url}{entry.input?.method ? ` • ${entry.input.method}` : ''}</ResultSubtle>
          )}
          <ResultOutput>{jsonText}</ResultOutput>
        </>
      );
    }

    // other
    const text = typeof entry.output === 'object' && 'value' in (entry.output || {})
      ? (entry.output as any).value
      : formatOutput(entry.output);
    return (
      <>
        <ResultTitle>{entry.description}</ResultTitle>
        <ResultOutput>{text}</ResultOutput>
      </>
    );
  };

  const handleSubmit = async (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    const formData = new FormData(e.currentTarget);
    const currentGoal = (formData.get('goal') as string | null)?.trim() ?? '';
    if (!currentGoal || isExecuting) return;

    activeGoalRef.current = currentGoal;
    setGoal('');

    setIsExecuting(true);
    setIsPaused(false);
    resetRunState();
    runStartRef.current = Date.now();

    try {
      const ctrl = new AbortController();
      setController(ctrl);
      const response = await fetch('/api/agent', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ goal: currentGoal }),
        signal: ctrl.signal,
      });

      if (!response.ok) {
        const errorText = await response.text();
        throw new Error(`Failed to start agent: ${response.status} - ${errorText}`);
      }

      const reader = response.body?.getReader();
      if (!reader) throw new Error('No reader available');

      const decoder = new TextDecoder();
      let buffer = '';

      while (true) {
        const { done, value } = await reader.read();
        if (done) {
          break;
        }

        buffer += decoder.decode(value, { stream: true });
        const lines = buffer.split('\n');
        buffer = lines.pop() || '';

        for (const line of lines) {
          if (line.trim()) {
            try {
              const event: StreamEvent = JSON.parse(line);
              handleEvent(event);
            } catch (error) {
              console.error('Failed to parse event:', line, error);
            }
          }
        }
      }

      if (buffer.trim()) {
        try {
          const event: StreamEvent = JSON.parse(buffer);
          handleEvent(event);
        } catch (error) {
          console.error('Failed to parse final event:', buffer, error);
        }
      }
    } catch (error) {
      const message = (error as Error)?.message || String(error);
      if (message?.toLowerCase().includes('aborted')) {
        // Treat as pause; no alert
        console.log('Execution paused by user');
        setActiveMessage('Execution paused');
        setIsPaused(true);
      } else {
        console.error('Execution error:', error);
        alert(`Failed to execute goal: ${message}`);
      }
    } finally {
      setIsExecuting(false);
      setController(null);
    }
  };

  const handlePause = () => {
    if (controller) {
      try { controller.abort(); } catch {}
    }
  };

  const handleEvent = (event: StreamEvent) => {
    // keep raw events for history
    setEventsLog(prev => [...prev, event]);
    console.log('event data type:', typeof event.data);
    const eventData = event.data;
    switch (event.type) {
      case 'plan': {
        setPlan(eventData.plan);
        setActiveMessage('Planning execution plan...');
        appendTimelineEntry({
          id: 'plan',
          label: 'Planning execution plan',
          status: 'succeeded',
          detail: `${eventData.plan.tasks.length} tasks identified`,
          timestamp: Date.now(),
        });
        break;
      }
      case 'task_start':
      case 'task_progress':
      case 'task_complete':
      case 'task_error': {
        setPlan(prev => {
          if (!prev) return prev;
          const updatedTasks = prev.tasks.map(task => {
            if (task.id === eventData.taskId) {
              return {
                ...task,
                ...(event.type === 'task_start' && { status: 'running' as const }),
                ...(event.type === 'task_complete' && {
                  status: 'succeeded' as const,
                  output: eventData.output,
                }),
                ...(event.type === 'task_error' && {
                  status: 'failed' as const,
                  error: eventData.error,
                }),
              };
            }
            return task;
          });
          return { ...prev, tasks: updatedTasks };
        });

        const taskDescription =
          plan?.tasks.find(task => task.id === event.data.taskId)?.description ||
          event.data.description ||
          event.data.taskId;

        if (event.type === 'task_start') {
          setActiveMessage(taskDescription);
          appendTimelineEntry({
            id: event.data.taskId,
            label: taskDescription,
            status: 'running',
            timestamp: Date.now(),
          });
        }

        if (event.type === 'task_complete') {
          setActiveMessage(`Completed: ${taskDescription}`);
          updateTimelineEntry(event.data.taskId, {
            label: taskDescription,
            status: 'succeeded',
            detail: formatOutputPreview(event.data.output),
          });
        }

        if (event.type === 'task_error') {
          setActiveMessage(`Error: ${taskDescription}`);
          updateTimelineEntry(event.data.taskId, {
            label: taskDescription,
            status: 'failed',
            detail: event.data.error,
          });
        }
        break;
      }
      case 'complete': {
        setPlan(event.data.plan);
        setActiveMessage('Execution complete');
        appendTimelineEntry({
          id: 'complete',
          label: 'Execution finished',
          status: 'succeeded',
          timestamp: Date.now(),
        });
        collectResultEntries(event.data.plan);
        // Persist this run to localStorage (or a global fallback)
        try {
          const historyKey = 'agent_runs_v1';
          const existingRaw = typeof window !== 'undefined' ? window.localStorage.getItem(historyKey) : null;
          const existing = existingRaw ? JSON.parse(existingRaw) : (globalThis as any).__AGENT_RUNS__ || [];
          const record = {
            id: `run_${Date.now()}`,
            goal: event.data?.plan?.goal ?? activeGoalRef.current ?? goal,
            startedAt: runStartRef.current,
            endedAt: Date.now(),
            plan: event.data.plan as ExecutionPlan,
            timeline: [...timeline],
            results: [...resultEntries],
            events: [...eventsLog],
          };
          const next = [...existing, record].slice(-20);
          if (typeof window !== 'undefined') {
            window.localStorage.setItem(historyKey, JSON.stringify(next));
          } else {
            (globalThis as any).__AGENT_RUNS__ = next;
          }
          loadHistory();
        } catch (e) {
          console.warn('Failed to persist run history', e);
        }
        break;
      }
    }
  };

  const hasTimeline = timeline.length > 0;
  const hasPlan = Boolean(plan);
  const hasResults = resultEntries.length > 0;

  return (
    <Container>
      <Content>
        <Header>
          <Title>Autonomous AI Agent</Title>
          <Subtitle>Enter a complex goal and watch the AI break it down, execute it, and stream progress live.</Subtitle>
        </Header>

        <Form onSubmit={handleSubmit}>
          <FormCard>
            <Label htmlFor="goal">What would you like me to do?</Label>
            <Textarea
              id="goal"
              name="goal"
              value={goal}
              onChange={(e) => setGoal(e.target.value)}
              placeholder="Example: Research the top 5 AI startups funded in 2024, compare their funding amounts, and create a summary with key insights"
              disabled={isExecuting}
            />
            <FormFooter>
              <HelpText>
                The agent will create a plan and execute it using web search, calculations, API calls, or conversational responses.
              </HelpText>
              <div style={{ display: 'flex', gap: '0.5rem' }}>
                {isExecuting && !isPaused && (
                  <SubmitButton type="button" onClick={handlePause}>
                    Pause
                  </SubmitButton>
                )}
                <SubmitButton type="submit" disabled={isExecuting || !goal.trim()}>
                  {isExecuting && <SpinnerIcon size={16} />}
                  {isExecuting ? 'Executing...' : 'Execute Goal'}
                </SubmitButton>
              </div>
            </FormFooter>
          </FormCard>
        </Form>
        {hasResults && (
          <ResultPanel>
            <PanelTitle>Final Result</PanelTitle>
            <ResultList>
              {[resultEntries[resultEntries.length - 1] ].map(entry => (
                <ResultItem key={entry.id}>
                  {renderResult(entry)}
                </ResultItem>
              ))}
            </ResultList>
          </ResultPanel>
        )}

          <Panel>
            <ActiveStatus>{activeMessage}</ActiveStatus>
            <TimelineList>
              {hasTimeline ? (
                timeline.map(entry => (
                  <TimelineItem key={entry.id} $status={entry.status}>
                    <Bullet $status={entry.status} />
                    <TimelineText>
                      <TimelineLabel>{entry.label}: {entry.detail}</TimelineLabel>
                    </TimelineText>
                  </TimelineItem>
                ))
              ) : (
                <PlaceholderText>No activity yet. Submit a goal to begin.</PlaceholderText>
              )}
            </TimelineList>
          </Panel>

          <GraphPanel>
            <PanelTitle>Task Graph</PanelTitle>
            {hasPlan ? <PlanView plan={plan} /> : <PlaceholderText>The execution plan will appear here.</PlaceholderText>}
          </GraphPanel>

        <HistoryPanel>
          <SmallRow>
            <PanelTitle style={{ margin: 0 }}>History</PanelTitle>
            <button
              onClick={() => { if (typeof window !== 'undefined') { window.localStorage.removeItem('agent_runs_v1'); } (globalThis as any).__AGENT_RUNS__ = []; loadHistory(); }}
              style={{ background: 'transparent', color: '#94a3b8', border: '1px solid rgba(255,255,255,0.1)', borderRadius: 6, padding: '4px 8px', cursor: 'pointer' }}
            >
              Clear
            </button>
          </SmallRow>
          {history.length === 0 ? (
            <PlaceholderText>No history yet.</PlaceholderText>
          ) : (
            <HistoryList>
              {history.slice().reverse().map((h) => (
                <HistoryItem key={h.id} onClick={() => { setPlan(h.plan); setTimeline(h.timeline); setResultEntries(h.results); setActiveMessage('Viewing past run'); }}>
                  <div style={{ fontWeight: 600, fontSize: '0.9rem', marginBottom: 4, color: '#e5e7eb' }}>{h.goal}</div>
                  <SmallRow>
                    <span>{h.startedAt ? new Date(h.startedAt).toLocaleString() : ''}</span>
                    <span>{h.endedAt && h.startedAt ? `${Math.round((h.endedAt - h.startedAt)/1000)}s` : ''}</span>
                  </SmallRow>
                </HistoryItem>
              ))}
            </HistoryList>
          )}
        </HistoryPanel>

      </Content>
    </Container>
  );
}
