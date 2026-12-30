export const APP_NAME = 'ULK-KIGALI Hostel Management';

export const API_CONFIG = Object.freeze({
  baseURL: import.meta.env.VITE_API_BASE_URL ?? '/api/v1',
  timeout: 15000,
});

export const SUPABASE_CONFIG = Object.freeze({
  url: import.meta.env.VITE_SUPABASE_URL ?? '',
  anonKey: import.meta.env.VITE_SUPABASE_ANON_KEY ?? '',
});

export const ROUTES = Object.freeze({
  HOME: '/',
  LOGIN: '/login',
  REGISTER: '/register',
  STUDENT_DASHBOARD: '/student',
  ADMIN_DASHBOARD: '/admin',
});
