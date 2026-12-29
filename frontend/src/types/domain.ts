export type Role = 'STUDENT' | 'COMPANY' | 'SUPERVISOR' | 'ADMIN';
export type AccountStatus = 'PENDING' | 'ACTIVE' | 'REJECTED' | 'DISABLED';
export type OfferStatus = 'PENDING' | 'PUBLISHED' | 'REJECTED' | 'CLOSED';
export type ApplicationStatus = 'PENDING' | 'ACCEPTED' | 'REJECTED' | 'WITHDRAWN';
export type InternshipStatus = 'NOT_STARTED' | 'IN_PROGRESS' | 'COMPLETED';
export interface User {
  id: number;
  email: string;
  name: string;
  role: Role;
  status: AccountStatus;
  profile: Record<string, string>;
}
export interface TokenResponse {
  accessToken: string;
  tokenType: string;
  expiresIn: number;
  user: User;
}
export interface Offer {
  id: number;
  companyId: number;
  companyName: string;
  title: string;
  description: string;
  location: string;
  specialization: string;
  deadline: string;
  status: OfferStatus;
}
export type OfferInput = Pick<
  Offer,
  'title' | 'description' | 'location' | 'specialization' | 'deadline'
>;
export interface Application {
  id: number;
  studentId: number;
  offerId: number;
  motivation: string | null;
  status: ApplicationStatus;
  createdAt: string;
}
export interface Internship {
  id: number;
  studentId: number;
  applicationId: number;
  supervisorId: number | null;
  status: InternshipStatus;
}
export interface FollowUp {
  id: number;
  internshipId: number;
  authorId: number;
  observation: string;
  createdAt: string;
}
export interface Resume {
  id: number;
  studentId: number;
  originalName: string;
  size: number;
  updatedAt: string;
}
export interface Page<T> {
  content: T[];
  page: number;
  size: number;
  totalElements: number;
  totalPages: number;
}
export interface PageParams {
  page?: number;
  size?: number;
  sort?: 'id' | 'createdAt' | 'updatedAt';
  direction?: 'ASC' | 'DESC';
}
export interface OfferParams extends PageParams {
  q?: string;
  location?: string;
  specialization?: string;
  status?: OfferStatus;
  mine?: boolean;
}
export interface ApplicationParams extends PageParams {
  status?: ApplicationStatus;
  offerId?: number;
}
export interface UserParams extends PageParams {
  q?: string;
  role?: Role;
  status?: AccountStatus;
}
export interface InternshipParams extends PageParams {
  status?: InternshipStatus;
}
export interface RegisterInput {
  name: string;
  email: string;
  password: string;
  role: Role;
}
export interface ProfileInput {
  name: string;
  school?: string;
  specialization?: string;
  sector?: string;
  website?: string;
  address?: string;
  department?: string;
}
export interface Statistics {
  students: number;
  companies: number;
  supervisors: number;
  publishedOffers: number;
  applications: number;
  acceptedApplications: number;
  rejectedApplications: number;
  ongoingInternships: number;
  completedInternships: number;
}
