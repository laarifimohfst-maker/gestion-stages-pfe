import { useState } from 'react';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import { KeyRound, Save, UserRound } from 'lucide-react';
import { companyApi, studentApi, supervisorApi, userApi } from '../../api';
import { useAuth } from '../../context/AuthContext';
import { useAction } from '../../hooks/useAction';
import { Button, Field, FormError, PageHeader, StatusBadge } from '../../components/ui';
import { changePasswordSchema, profileSchema } from '../../utils/validation';
import { roleLabels } from '../../config/app';

export function ProfilePage() {
  const { user, updateUser, logout } = useAuth();
  const [passwordError, setPasswordError] = useState<unknown>(null);
  const form = useForm<z.infer<typeof profileSchema>>({
    resolver: zodResolver(profileSchema),
    defaultValues: {
      name: user?.name ?? '',
      school: user?.profile.school ?? '',
      specialization: user?.profile.specialization ?? '',
      sector: user?.profile.sector ?? '',
      website: user?.profile.website ?? '',
      address: user?.profile.address ?? '',
      department: user?.profile.department ?? '',
    },
  });
  const passwordForm = useForm<z.infer<typeof changePasswordSchema>>({
    resolver: zodResolver(changePasswordSchema),
  });
  const api =
    user?.role === 'STUDENT'
      ? studentApi
      : user?.role === 'COMPANY'
        ? companyApi
        : user?.role === 'SUPERVISOR'
          ? supervisorApi
          : userApi;
  const update = useAction(api.update, 'Votre profil a été mis à jour.', updateUser);
  if (!user) return null;
  const roleFields =
    user.role === 'STUDENT'
      ? [
          ['school', 'Établissement'],
          ['specialization', 'Spécialisation'],
        ]
      : user.role === 'COMPANY'
        ? [
            ['sector', 'Secteur d’activité'],
            ['website', 'Site web'],
            ['address', 'Adresse'],
          ]
        : user.role === 'SUPERVISOR'
          ? [['department', 'Département']]
          : [];
  return (
    <>
      <PageHeader
        eyebrow="PARAMÈTRES PERSONNELS"
        title="Mon profil"
        description="Des informations à jour, pour un parcours bien accompagné."
      />
      <div className="profile-grid">
        <section className="panel">
          <div className="panel-heading">
            <UserRound size={20} />
            <h2>Informations du compte</h2>
            <StatusBadge status={user.status} />
          </div>
          <form
            noValidate
            onSubmit={form.handleSubmit(async (data) => {
              try {
                await update.mutateAsync(data);
              } catch {
                /* Mutation error is displayed below. */
              }
            })}
          >
            <div className="form-grid">
              <Field
                label="Nom"
                required
                {...form.register('name')}
                error={form.formState.errors.name?.message}
              />
              <Field
                label="Adresse e-mail"
                type="email"
                value={user.email}
                readOnly
                hint="L’adresse de connexion ne peut pas être modifiée."
              />
              <Field label="Type de compte" value={roleLabels[user.role]} readOnly />
              {roleFields.map(([name, label]) => {
                const key = name as keyof z.infer<typeof profileSchema>;
                return (
                  <Field
                    key={key}
                    label={label}
                    {...form.register(key)}
                    error={form.formState.errors[key]?.message}
                  />
                );
              })}
            </div>
            <FormError error={update.error} />
            <div className="form-footer">
              <Button type="submit" pending={update.isPending}>
                <Save size={16} />
                Enregistrer les modifications
              </Button>
            </div>
          </form>
        </section>
        <section className="panel">
          <div className="panel-heading">
            <KeyRound size={20} />
            <h2>Changer de mot de passe</h2>
          </div>
          <p className="muted">
            Le changement de mot de passe met fin à votre session. Vous devrez vous reconnecter.
          </p>
          <form
            noValidate
            onSubmit={passwordForm.handleSubmit(
              async ({ confirmation: _confirmation, ...data }) => {
                void _confirmation;
                setPasswordError(null);
                try {
                  await userApi.password(data);
                  logout();
                } catch (e) {
                  setPasswordError(e);
                }
              },
            )}
          >
            <Field
              label="Mot de passe actuel"
              type="password"
              autoComplete="current-password"
              required
              {...passwordForm.register('currentPassword')}
              error={passwordForm.formState.errors.currentPassword?.message}
            />
            <Field
              label="Nouveau mot de passe"
              type="password"
              autoComplete="new-password"
              required
              hint="12 caractères minimum, 72 octets maximum."
              {...passwordForm.register('newPassword')}
              error={passwordForm.formState.errors.newPassword?.message}
            />
            <Field
              label="Confirmer le nouveau mot de passe"
              type="password"
              autoComplete="new-password"
              required
              {...passwordForm.register('confirmation')}
              error={passwordForm.formState.errors.confirmation?.message}
            />
            <FormError error={passwordError} />
            <Button type="submit" variant="secondary" pending={passwordForm.formState.isSubmitting}>
              Mettre à jour le mot de passe
            </Button>
          </form>
        </section>
      </div>
    </>
  );
}
