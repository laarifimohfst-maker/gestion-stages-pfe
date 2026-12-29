import { render } from '@testing-library/react';
import { QueryClientProvider } from '@tanstack/react-query';
import { MemoryRouter } from 'react-router-dom';
import { vi } from 'vitest';
import { App } from '../App';
import { AuthProvider } from '../context/AuthContext';
import { NotificationProvider } from '../context/NotificationContext';
import { queryClient } from '../config/query';
import {
  adminApi,
  applicationApi,
  authApi,
  internshipApi,
  offerApi,
  resumeApi,
  supervisorApi,
  userApi,
} from '../api';
import type { Page, Role, User } from '../types/domain';

export const userFixture = (role: Role = 'STUDENT'): User => ({
  id: role === 'ADMIN' ? 4 : role === 'COMPANY' ? 2 : role === 'SUPERVISOR' ? 3 : 1,
  email: `${role.toLowerCase()}@example.invalid`,
  name: `Profil ${role}`,
  role,
  status: 'ACTIVE',
  profile: { school: 'École fictive', specialization: 'Java' },
});
export const pageFixture = <T,>(content: T[] = [], totalElements = content.length): Page<T> => ({
  content,
  page: 0,
  size: 12,
  totalElements,
  totalPages: Math.ceil(totalElements / 12),
});
export const offerFixture = {
  id: 11,
  companyId: 2,
  companyName: 'Entreprise fictive',
  title: 'Projet Java de test',
  description: 'Un projet pédagogique fictif.',
  location: 'Ville fictive',
  specialization: 'Java',
  deadline: '2099-12-31',
  status: 'PUBLISHED' as const,
};
export const applicationFixture = {
  id: 21,
  studentId: 1,
  offerId: 11,
  motivation: 'Motivation de test',
  status: 'PENDING' as const,
  createdAt: '2026-12-28T10:00:00Z',
};
export function tokenFixture(seconds = 3600) {
  return `${btoa(JSON.stringify({ alg: 'HS256' }))}.${btoa(JSON.stringify({ sub: '1', exp: Math.floor(Date.now() / 1000) + seconds }))}.test-signature`;
}
export function mockSession(role: Role = 'STUDENT') {
  const user = userFixture(role);
  vi.spyOn(authApi, 'login').mockResolvedValue({
    accessToken: tokenFixture(),
    expiresIn: 3600,
    tokenType: 'Bearer',
    user,
  });
  vi.spyOn(userApi, 'me').mockResolvedValue(user);
  vi.spyOn(applicationApi, 'list').mockResolvedValue(pageFixture());
  vi.spyOn(internshipApi, 'list').mockResolvedValue(pageFixture());
  vi.spyOn(offerApi, 'list').mockResolvedValue(pageFixture());
  vi.spyOn(supervisorApi, 'students').mockResolvedValue(pageFixture());
  vi.spyOn(adminApi, 'users').mockResolvedValue(pageFixture());
  vi.spyOn(adminApi, 'offers').mockResolvedValue(pageFixture());
  vi.spyOn(adminApi, 'applications').mockResolvedValue(pageFixture());
  vi.spyOn(adminApi, 'statistics').mockResolvedValue({
    students: 0,
    companies: 0,
    supervisors: 0,
    publishedOffers: 0,
    applications: 0,
    acceptedApplications: 0,
    rejectedApplications: 0,
    ongoingInternships: 0,
    completedInternships: 0,
  });
  vi.spyOn(resumeApi, 'metadata').mockResolvedValue({
    id: 8,
    studentId: 1,
    originalName: 'cv.pdf',
    size: 2000,
    updatedAt: '2026-12-28T10:00:00Z',
  });
  queryClient.setDefaultOptions({
    queries: { retry: false, gcTime: 0 },
    mutations: { retry: false },
  });
  return user;
}
export function renderApplication(path = '/') {
  return render(
    <QueryClientProvider client={queryClient}>
      <NotificationProvider>
        <MemoryRouter initialEntries={[path]}>
          <AuthProvider>
            <App />
          </AuthProvider>
        </MemoryRouter>
      </NotificationProvider>
    </QueryClientProvider>,
  );
}
