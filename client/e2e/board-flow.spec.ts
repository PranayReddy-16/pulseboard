import { test, expect } from '@playwright/test';

test.describe('PulseBoard E2E Flow', () => {
  test('demo login, dashboard analytics, and creating a task on Kanban board', async ({ page }) => {
    await page.goto('/login');

    // Click one-click seeded demo login
    await page.getByRole('button', { name: /Try Live Demo Account/i }).click();
    await expect(page).toHaveURL(/\/dashboard/);
    await expect(page.getByText('Workspace Overview')).toBeVisible();

    // Navigate to first project board
    await page.getByRole('link', { name: /Open .* Board/i }).click();
    await expect(page).toHaveURL(/\/board\//);

    // Create a new task
    await page.getByRole('button', { name: /New Task/i }).click();
    const title = `Playwright E2E Task ${Date.now()}`;
    await page.getByPlaceholder(/Implement cursor pagination/i).fill(title);
    await page.getByRole('button', { name: 'Create Task' }).click();

    await expect(page.getByText(title)).toBeVisible();
  });

  test('global search modal opens with Ctrl+K and filters tasks', async ({ page }) => {
    await page.goto('/login');
    await page.getByRole('button', { name: /Try Live Demo Account/i }).click();
    await expect(page).toHaveURL(/\/dashboard/);
    await expect(page.getByText('Workspace Overview')).toBeVisible();
    await expect(page.getByRole('button', { name: /Search tasks & projects/i })).toBeVisible();

    await page.keyboard.press('Control+k');
    const searchInput = page.getByPlaceholder(/Search tasks, keys/i);
    await expect(searchInput).toBeVisible();
    await searchInput.fill('Redis');
    await expect(page.getByText(/Socket\.io Redis/i)).toBeVisible();
  });
});
