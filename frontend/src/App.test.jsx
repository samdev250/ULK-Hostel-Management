import { describe, it, expect, vi } from 'vitest';
import { fireEvent, render, screen } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import App from './App.jsx';
import { splashApi } from './services/api/splash.js';

vi.mock('./services/api/splash.js', () => ({
  splashApi: { getSplash: vi.fn() },
}));

const splashPayload = {
  success: true,
  message: 'Public splash overview',
  data: {
    status: 'ok',
    reason: null,
    health: { status: 'ok', service: 'ulk-hostel-backend', version: 'v1', database: { status: 'connected' } },
    period: {
      id: 'period-1',
      name: 'Semester 1 2026-2027',
      academicYear: '2026-2027',
      semester: 1,
      applicationStart: '2026-01-01T00:00:00Z',
      applicationEnd: '2027-01-01T00:00:00Z',
      semesterStart: '2026-09-01',
      semesterEnd: '2027-02-01',
      isActive: true,
      applicationState: 'open',
    },
    upcomingPeriods: [],
    stats: {
      hostels: 2,
      rooms: 4,
      beds: 6,
      availableBeds: 5,
      allocatedBeds: 1,
      campusZones: 2,
      genderPolicies: { male: 1, female: 1, mixed: 0 },
    },
    hostels: [
      {
        id: 'hostel-1',
        name: 'Demo Hostel A',
        genderPolicy: 'male',
        description: 'On-campus residence',
        location: 'Campus',
        campusZone: 'Zone 1',
        facilities: ['Water supply', 'Security'],
        images: [],
        roomTypes: ['double'],
        totalRooms: 2,
        totalBeds: 4,
        availability: { totalBeds: 4, availableBeds: 3, allocatedBeds: 1, unavailableBeds: 1 },
        rentRange: { minMonthlyRent: 15000, maxMonthlyRent: 25000 },
      },
    ],
    filters: { genderPolicies: ['male'], campusZones: ['Zone 1'] },
  },
};

describe('Application shell', () => {
  it('renders the full public splash page with live catalog data and backend connectivity status', async () => {
    splashApi.getSplash.mockResolvedValue(splashPayload);

    render(
      <MemoryRouter initialEntries={['/']}>
        <App />
      </MemoryRouter>,
    );

    expect(screen.getByRole('heading', { name: /Student Hostel Discovery/i })).toBeInTheDocument();
    expect(await screen.findByText(/Backend API connected/i)).toBeInTheDocument();
    expect(screen.getByRole('heading', { name: /Explore hostels and bed availability/i })).toBeInTheDocument();
    expect(screen.getByRole('heading', { name: /Demo Hostel A/i })).toBeInTheDocument();
    expect(screen.getByRole('heading', { name: /Key application dates/i })).toBeInTheDocument();
    expect(screen.getByRole('heading', { name: /Life at ULK-Kigali/i })).toBeInTheDocument();
    expect(screen.getByRole('heading', { name: /Answers before you apply/i })).toBeInTheDocument();
    expect(screen.getByText(/3 \/ 4 free/i)).toBeInTheDocument();
    expect(screen.getByAltText(/Economics & Business Studies/i)).toBeInTheDocument();
    expect(document.querySelector('[aria-label="ULK-Kigali campus"]').innerHTML).toContain('/images/campus-hero.jpg');

    fireEvent.click(screen.getByRole('button', { name: /Next campus photo/i }));
    expect(screen.getByRole('button', { name: /Show campus photo 2/i })).toHaveAttribute('aria-pressed', 'true');
    fireEvent.click(screen.getByRole('button', { name: /Previous campus photo/i }));
    expect(screen.getByRole('button', { name: /Show campus photo 1/i })).toHaveAttribute('aria-pressed', 'true');
  });

  it('renders the 404 page for unknown routes', () => {
    render(
      <MemoryRouter initialEntries={['/does-not-exist']}>
        <App />
      </MemoryRouter>,
    );

    expect(screen.getByRole('heading', { name: 'Page not found' })).toBeInTheDocument();
  });
});
