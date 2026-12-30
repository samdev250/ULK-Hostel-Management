import { describe, it, expect, vi } from 'vitest';
import { render, screen } from '@testing-library/react';
import { MemoryRouter, Route, Routes } from 'react-router-dom';
import ProtectedRoute from './ProtectedRoute.jsx';
import { useAuth } from '../hooks/useAuth.js';

vi.mock('../hooks/useAuth.js', () => ({ useAuth: vi.fn() }));

function renderProtected(allowedRoles) {
  return render(
    <MemoryRouter initialEntries={['/student']}>
      <Routes>
        <Route path="/login" element={<p>Login page</p>} />
        <Route path="/" element={<p>Home page</p>} />
        <Route path="/student" element={
          <ProtectedRoute allowedRoles={allowedRoles}>
            <p>Protected content</p>
          </ProtectedRoute>
        } />
      </Routes>
    </MemoryRouter>,
  );
}

describe('ProtectedRoute', () => {
  it('redirects unauthenticated users to /login', () => {
    useAuth.mockReturnValue({ isAuthenticated: false, loading: false, profile: null });
    renderProtected(['student']);
    expect(screen.getByText('Login page')).toBeInTheDocument();
  });

  it('blocks authenticated users without the required role', () => {
    useAuth.mockReturnValue({ isAuthenticated: true, loading: false, profile: { role: 'student' } });
    renderProtected(['admin']);
    expect(screen.getByText('Home page')).toBeInTheDocument();
  });

  it('renders protected content for an authorized role', () => {
    useAuth.mockReturnValue({ isAuthenticated: true, loading: false, profile: { role: 'admin' } });
    renderProtected(['admin']);
    expect(screen.getByText('Protected content')).toBeInTheDocument();
  });
});
