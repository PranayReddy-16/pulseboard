import { render, screen, fireEvent, waitFor } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import { describe, it, expect, vi } from 'vitest';
import { LoginPage } from '../pages/LoginPage';
import * as authApiModule from '../api/auth.api';

describe('LoginPage', () => {
  it('renders email/password inputs and one-click live demo button', async () => {
    const loginSpy = vi.spyOn(authApiModule.authApi, 'login').mockResolvedValue({
      user: {
        id: '1',
        name: 'Demo User',
        email: 'demo@pulseboard.dev',
        avatarColor: '#6366f1',
      },
      accessToken: 'mock-token',
    });

    render(
      <MemoryRouter>
        <LoginPage />
      </MemoryRouter>
    );

    const demoBtn = screen.getByRole('button', { name: /Try Live Demo Account/i });
    expect(demoBtn).toBeInTheDocument();

    fireEvent.click(demoBtn);

    await waitFor(() => {
      expect(loginSpy).toHaveBeenCalledWith({
        email: 'demo@pulseboard.dev',
        password: 'DemoPass123!',
      });
    });
  });
});
