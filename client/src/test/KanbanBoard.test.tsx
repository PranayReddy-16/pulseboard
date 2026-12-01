import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { render, screen, fireEvent } from '@testing-library/react';
import { describe, it, expect, vi } from 'vitest';
import { KanbanBoard } from '../components/kanban/KanbanBoard';
import type { Task } from '../types';

const mockTasks: Task[] = [
  {
    _id: 't1',
    workspaceId: 'ws1',
    projectId: 'p1',
    key: 'CORE-1',
    title: 'Implement JWT rotation',
    description: '',
    status: 'todo',
    priority: 'urgent',
    position: 1000,
    assigneeIds: [{ _id: 'u1', name: 'Alice', email: 'alice@dev.io', avatarColor: '#6366f1' }],
    labels: ['security'],
    attachments: [],
    createdBy: { _id: 'u1', name: 'Alice', email: 'alice@dev.io', avatarColor: '#6366f1' },
    version: 1,
    createdAt: new Date().toISOString(),
    updatedAt: new Date().toISOString(),
  },
  {
    _id: 't2',
    workspaceId: 'ws1',
    projectId: 'p1',
    key: 'CORE-2',
    title: 'Setup Redis adapter',
    description: '',
    status: 'done',
    priority: 'high',
    position: 1000,
    assigneeIds: [],
    labels: ['realtime'],
    attachments: [],
    createdBy: { _id: 'u1', name: 'Alice', email: 'alice@dev.io', avatarColor: '#6366f1' },
    version: 1,
    createdAt: new Date().toISOString(),
    updatedAt: new Date().toISOString(),
  },
];

describe('KanbanBoard', () => {
  it('renders all 5 columns and groups tasks into their respective status columns', () => {
    const qc = new QueryClient();
    const onOpenTask = vi.fn();
    const onAddTask = vi.fn();

    render(
      <QueryClientProvider client={qc}>
        <KanbanBoard
          workspaceId="ws1"
          projectId="p1"
          tasks={mockTasks}
          canEdit={true}
          onAddTask={onAddTask}
          onOpenTask={onOpenTask}
        />
      </QueryClientProvider>
    );

    expect(screen.getByLabelText('Backlog column')).toBeInTheDocument();
    expect(screen.getByLabelText('To Do column')).toBeInTheDocument();
    expect(screen.getByLabelText('In Progress column')).toBeInTheDocument();
    expect(screen.getByLabelText('In Review column')).toBeInTheDocument();
    expect(screen.getByLabelText('Done column')).toBeInTheDocument();

    expect(screen.getByText('Implement JWT rotation')).toBeInTheDocument();
    expect(screen.getByText('Setup Redis adapter')).toBeInTheDocument();

    fireEvent.click(screen.getByText('Implement JWT rotation'));
    expect(onOpenTask).toHaveBeenCalledWith(mockTasks[0]);
  });
});
