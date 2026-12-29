import { http } from './http';
import type {
  AccountStatus,
  Application,
  ApplicationParams,
  ApplicationStatus,
  FollowUp,
  Internship,
  InternshipParams,
  InternshipStatus,
  Offer,
  OfferInput,
  OfferParams,
  OfferStatus,
  Page,
  PageParams,
  ProfileInput,
  RegisterInput,
  Resume,
  Statistics,
  TokenResponse,
  User,
  UserParams,
} from '../types/domain';

export const authApi = {
  login: async (data: { email: string; password: string }) =>
    (await http.post<TokenResponse>('/auth/login', data)).data,
  register: async (data: RegisterInput) => (await http.post<User>('/auth/register', data)).data,
};
export const userApi = {
  me: async () => (await http.get<User>('/users/me')).data,
  update: async (data: ProfileInput) => (await http.put<User>('/users/me', data)).data,
  password: async (data: { currentPassword: string; newPassword: string }) => {
    await http.put('/users/me/password', data);
  },
};
export const studentApi = {
  me: async () => (await http.get<User>('/students/me')).data,
  update: async (data: ProfileInput) => (await http.put<User>('/students/me', data)).data,
};
export const companyApi = {
  me: async () => (await http.get<User>('/companies/me')).data,
  update: async (data: ProfileInput) => (await http.put<User>('/companies/me', data)).data,
};
export const supervisorApi = {
  me: async () => (await http.get<User>('/supervisors/me')).data,
  update: async (data: ProfileInput) => (await http.put<User>('/supervisors/me', data)).data,
  students: async (params: PageParams = {}) =>
    (await http.get<Page<User>>('/supervisors/me/students', { params })).data,
};
export const offerApi = {
  list: async (params: OfferParams = {}) =>
    (await http.get<Page<Offer>>('/offers', { params })).data,
  get: async (id: number) => (await http.get<Offer>(`/offers/${id}`)).data,
  create: async (data: OfferInput) => (await http.post<Offer>('/offers', data)).data,
  update: async (id: number, data: OfferInput) =>
    (await http.put<Offer>(`/offers/${id}`, data)).data,
  submit: async (id: number) => (await http.post<Offer>(`/offers/${id}/submit`)).data,
  status: async (id: number, status: OfferStatus) =>
    (await http.patch<Offer>(`/offers/${id}/status`, { status })).data,
  delete: async (id: number) => {
    await http.delete(`/offers/${id}`);
  },
};
export const applicationApi = {
  list: async (params: ApplicationParams = {}) =>
    (await http.get<Page<Application>>('/applications', { params })).data,
  get: async (id: number) => (await http.get<Application>(`/applications/${id}`)).data,
  apply: async (offerId: number, motivation: string) =>
    (await http.post<Application>('/applications', { offerId, motivation })).data,
  status: async (id: number, status: ApplicationStatus) =>
    (await http.patch<Application>(`/applications/${id}/status`, { status })).data,
};
export const internshipApi = {
  list: async (params: InternshipParams = {}) =>
    (await http.get<Page<Internship>>('/internships', { params })).data,
  get: async (id: number) => (await http.get<Internship>(`/internships/${id}`)).data,
  status: async (id: number, status: InternshipStatus) =>
    (await http.patch<Internship>(`/internships/${id}/status`, { status })).data,
  followUps: async (id: number, params: PageParams = {}) =>
    (await http.get<Page<FollowUp>>(`/internships/${id}/follow-ups`, { params })).data,
  observe: async (id: number, observation: string) =>
    (await http.post<FollowUp>(`/internships/${id}/follow-ups`, { observation })).data,
};
export const resumeApi = {
  metadata: async (studentId: number) =>
    (await http.get<Resume>(`/resumes/students/${studentId}`)).data,
  upload: async (file: File) => {
    const data = new FormData();
    data.append('file', file);
    return (await http.put<Resume>('/resumes/me', data)).data;
  },
  delete: async () => {
    await http.delete('/resumes/me');
  },
  download: async (studentId: number) =>
    (await http.get<Blob>(`/resumes/students/${studentId}/download`, { responseType: 'blob' }))
      .data,
};
export const adminApi = {
  users: async (params: UserParams = {}) =>
    (await http.get<Page<User>>('/admin/users', { params })).data,
  accountStatus: async (id: number, status: AccountStatus) =>
    (await http.patch<User>(`/admin/users/${id}/status`, { status })).data,
  createSupervisor: async (data: Omit<RegisterInput, 'role'>) =>
    (await http.post<User>('/admin/supervisors', { ...data, role: 'SUPERVISOR' })).data,
  offers: async (params: PageParams & { status?: OfferStatus } = {}) =>
    (await http.get<Page<Offer>>('/admin/offers', { params })).data,
  offerStatus: async (id: number, status: OfferStatus) =>
    (await http.patch<Offer>(`/admin/offers/${id}/status`, { status })).data,
  applications: async (params: PageParams & { status?: ApplicationStatus } = {}) =>
    (await http.get<Page<Application>>('/admin/applications', { params })).data,
  assign: async (id: number, supervisorId: number) =>
    (await http.patch<Internship>(`/admin/internships/${id}/supervisor`, { supervisorId })).data,
  statistics: async () => (await http.get<Statistics>('/admin/statistics')).data,
};
/** Used only for authorized local searches where the backend has no search parameter. */
export async function allPages<T>(
  fetchPage: (params: PageParams) => Promise<Page<T>>,
): Promise<T[]> {
  const first = await fetchPage({ page: 0, size: 100 });
  const items = [...first.content];
  for (let page = 1; page < first.totalPages; page++)
    items.push(...(await fetchPage({ page, size: 100 })).content);
  return items;
}
