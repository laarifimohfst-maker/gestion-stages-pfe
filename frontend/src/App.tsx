import { Suspense, lazy } from 'react';
import { Route, Routes } from 'react-router-dom';
import { PublicLayout } from './layouts/PublicLayout';
import { WorkspaceLayout } from './layouts/WorkspaceLayout';
import { HomePage } from './pages/public/HomePage';
import { StatusPage } from './pages/public/StatusPages';
import { ProtectedRoute } from './routes/ProtectedRoute';
import { LoadingState } from './components/ui';
import { rolePaths } from './config/app';
import type { Role } from './types/domain';

const AccountChoicePage = lazy(() =>
  import('./pages/auth/AuthPages').then((m) => ({ default: m.AccountChoicePage })),
);
const LoginPage = lazy(() =>
  import('./pages/auth/AuthPages').then((m) => ({ default: m.LoginPage })),
);
const RegisterPage = lazy(() =>
  import('./pages/auth/AuthPages').then((m) => ({ default: m.RegisterPage })),
);

const DashboardPage = lazy(() =>
  import('./pages/shared/DashboardPage').then((m) => ({ default: m.DashboardPage })),
);
const ProfilePage = lazy(() =>
  import('./pages/shared/ProfilePage').then((m) => ({ default: m.ProfilePage })),
);
const OffersPage = lazy(() =>
  import('./pages/shared/OffersPage').then((m) => ({ default: m.OffersPage })),
);
const OfferDetailPage = lazy(() =>
  import('./pages/shared/OffersPage').then((m) => ({ default: m.OfferDetailPage })),
);
const OfferEditorPage = lazy(() =>
  import('./pages/shared/OffersPage').then((m) => ({ default: m.OfferEditorPage })),
);
const ApplicationsPage = lazy(() =>
  import('./pages/shared/ApplicationsPage').then((m) => ({ default: m.ApplicationsPage })),
);
const ApplicationDetailPage = lazy(() =>
  import('./pages/shared/ApplicationsPage').then((m) => ({ default: m.ApplicationDetailPage })),
);
const InternshipsPage = lazy(() =>
  import('./pages/shared/InternshipsPage').then((m) => ({ default: m.InternshipsPage })),
);
const InternshipDetailPage = lazy(() =>
  import('./pages/shared/InternshipsPage').then((m) => ({ default: m.InternshipDetailPage })),
);
const ResumePage = lazy(() =>
  import('./pages/student/ResumePage').then((m) => ({ default: m.ResumePage })),
);
const StudentsPage = lazy(() =>
  import('./pages/supervisor/StudentsPage').then((m) => ({ default: m.StudentsPage })),
);
const StudentDetailPage = lazy(() =>
  import('./pages/supervisor/StudentsPage').then((m) => ({ default: m.StudentDetailPage })),
);
const UsersPage = lazy(() =>
  import('./pages/admin/UsersPage').then((m) => ({ default: m.UsersPage })),
);
const UserDetailPage = lazy(() =>
  import('./pages/admin/UsersPage').then((m) => ({ default: m.UserDetailPage })),
);
const CreateSupervisorPage = lazy(() =>
  import('./pages/admin/UsersPage').then((m) => ({ default: m.CreateSupervisorPage })),
);

export function App() {
  return (
    <Suspense
      fallback={
        <div className="route-loading">
          <LoadingState label="Chargement de la page…" />
        </div>
      }
    >
      <Routes>
        <Route element={<PublicLayout />}>
          <Route index element={<HomePage />} />
          <Route path="connexion" element={<LoginPage />} />
          <Route path="inscription" element={<AccountChoicePage />} />
          <Route path="inscription/:type" element={<RegisterPage />} />
          <Route path="compte-en-attente" element={<StatusPage kind="pending" />} />
          <Route path="compte-indisponible" element={<StatusPage kind="unavailable" />} />
          <Route path="acces-refuse" element={<StatusPage kind="forbidden" />} />
          <Route path="*" element={<StatusPage kind="notfound" />} />
        </Route>
        {(Object.keys(rolePaths) as Role[]).map((role) => (
          <Route key={role} element={<ProtectedRoute roles={[role]} />}>
            <Route path={rolePaths[role]} element={<WorkspaceLayout />}>
              <Route index element={<DashboardPage />} />
              <Route path="profil" element={<ProfilePage />} />
              {role !== 'SUPERVISOR' && (
                <>
                  <Route path="offres" element={<OffersPage />} />
                  <Route path="offres/:id" element={<OfferDetailPage />} />
                  <Route path="candidatures" element={<ApplicationsPage />} />
                  <Route path="candidatures/:id" element={<ApplicationDetailPage />} />
                </>
              )}
              {role === 'COMPANY' && (
                <>
                  <Route path="offres/nouvelle" element={<OfferEditorPage />} />
                  <Route path="offres/:id/modifier" element={<OfferEditorPage />} />
                </>
              )}
              {role !== 'COMPANY' && (
                <>
                  <Route path="stages" element={<InternshipsPage />} />
                  <Route path="stages/:id" element={<InternshipDetailPage />} />
                </>
              )}
              {role === 'STUDENT' && <Route path="cv" element={<ResumePage />} />}
              {role === 'SUPERVISOR' && (
                <>
                  <Route path="etudiants" element={<StudentsPage />} />
                  <Route path="etudiants/:id" element={<StudentDetailPage />} />
                </>
              )}
              {role === 'ADMIN' && (
                <>
                  <Route path="utilisateurs" element={<UsersPage />} />
                  <Route path="utilisateurs/:id" element={<UserDetailPage />} />
                  <Route path="encadrants" element={<UsersPage supervisorsOnly />} />
                  <Route path="encadrants/nouveau" element={<CreateSupervisorPage />} />
                </>
              )}
              <Route path="*" element={<StatusPage kind="notfound" />} />
            </Route>
          </Route>
        ))}
      </Routes>
    </Suspense>
  );
}
