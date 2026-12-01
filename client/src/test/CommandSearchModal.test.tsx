import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { render, screen, waitFor } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import { describe, it, expect, vi } from 'vitest';
import { CommandSearchModal } from '../components/layout/CommandSearchModal';
import { useUIStore } from '../store/ui.store';
import { useWorkspaceStore } from '../store/workspace.store';
import * as analyticsApiModule from '../api/analytics.api';

describe('CommandSearchModal', () => {
  it('renders search results when opened for active workspace', async () => {
    useWorkspaceStore.setState({ activeWorkspaceId: 'ws1', activeRole: 'owner' });
    useUIStore.setState({ isCommandOpen: true });

    vi.spyOn(analyticsApiModule.analyticsApi, 'search').mockResolvedValue({
      projects: [{ _id: 'p1', workspaceId: 'ws1', name: 'Core API', key: 'CORE', description: '', color: '#6366f1', taskSequence: 1, archived: false }],
      tasks: [],
    });

    const qc = new QueryClient();
    render(
      <QueryClientProvider client={qc}>
        <MemoryRouter>
          <CommandSearchModal />
        </MemoryRouter>
      </QueryClientProvider>
    );

    expect(screen.getByRole('dialog', { name: 'Global search' })).toBeInTheDocument();
    await waitFor(() => {
      expect(screen.getByText('Core API')).toBeInTheDocument();
    });

    useUIStore.setState({ isCommandOpen: false });
  });
});
