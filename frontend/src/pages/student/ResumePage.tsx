import { useRef, useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import { FileCheck2, FileText, UploadCloud } from 'lucide-react';
import { resumeApi } from '../../api';
import { ApiError } from '../../api/http';
import { useAuth } from '../../context/AuthContext';
import { useAction } from '../../hooks/useAction';
import {
  Button,
  ConfirmAction,
  ErrorState,
  FormError,
  LoadingState,
  PageHeader,
} from '../../components/ui';
import { ResumeActions } from '../../components/ResumeActions';
import { formatDate } from '../../utils/format';
import { validatePdf } from '../../utils/validation';

export function ResumePage() {
  const { user } = useAuth();
  const fileInput = useRef<HTMLInputElement>(null);
  const [file, setFile] = useState<File | null>(null);
  const [error, setError] = useState<unknown>(null);
  const [checking, setChecking] = useState(false);
  const lock = useRef(false);
  const query = useQuery({
    queryKey: ['resume', user!.id],
    queryFn: () => resumeApi.metadata(user!.id),
    retry: false,
  });
  const missing = query.error instanceof ApiError && query.error.status === 404;
  const upload = useAction(resumeApi.upload, 'Votre CV a été enregistré.', () => {
    setFile(null);
    if (fileInput.current) fileInput.current.value = '';
  });
  const remove = useAction(resumeApi.delete, 'Votre CV a été supprimé.');
  const submit = async () => {
    if (!file || lock.current) return;
    lock.current = true;
    setChecking(true);
    setError(null);
    try {
      const invalid = await validatePdf(file);
      if (invalid) {
        setError(new Error(invalid));
        return;
      }
      await upload.mutateAsync(file);
    } catch (e) {
      setError(e);
    } finally {
      setChecking(false);
      lock.current = false;
    }
  };
  return (
    <>
      <PageHeader
        eyebrow="VOTRE PARCOURS SUR UNE PAGE"
        title="Mon CV"
        description="Présentez vos compétences et donnez aux entreprises l’envie de vous rencontrer."
      />
      <div className="resume-grid">
        <section className="panel">
          <div className="panel-heading">
            <FileText size={21} />
            <h2>Votre document</h2>
          </div>
          {query.isPending ? (
            <LoadingState />
          ) : query.isError && !missing ? (
            <ErrorState error={query.error} retry={() => void query.refetch()} />
          ) : query.data ? (
            <>
              <div className="resume-file">
                <span className="resume-file-icon">
                  <FileCheck2 size={32} />
                </span>
                <div>
                  <strong>{query.data.originalName}</strong>
                  <p>
                    {(query.data.size / 1024).toFixed(0)} Ko · Mis à jour le{' '}
                    {formatDate(query.data.updatedAt)}
                  </p>
                </div>
              </div>
              <ResumeActions studentId={user!.id} />
              <div className="form-footer">
                <ConfirmAction
                  title="Supprimer votre CV ?"
                  description="Les entreprises ne pourront plus consulter ce document et vous devrez déposer un nouveau CV pour postuler."
                  label="Supprimer mon CV"
                  variant="danger"
                  onConfirm={() => remove.mutateAsync()}
                />
              </div>
            </>
          ) : (
            <div className="empty-state">
              <FileText size={32} />
              <h3>Votre parcours mérite d’être découvert.</h3>
              <p>Déposez votre CV pour pouvoir candidater aux offres.</p>
            </div>
          )}
        </section>
        <section className="panel">
          <h2>{query.data ? 'Mettre mon CV à jour' : 'Déposer mon CV'}</h2>
          <p className="muted">
            Un seul fichier PDF, jusqu’à 5 Mo. Le nouveau fichier remplacera votre CV actuel après
            validation.
          </p>
          <form
            onSubmit={(e) => {
              e.preventDefault();
              void submit();
            }}
          >
            <label className="upload-zone" htmlFor="resume-file">
              <UploadCloud size={33} strokeWidth={1.3} />
              <strong>{file ? file.name : 'Choisir mon fichier PDF'}</strong>
              <span>PDF uniquement · 5 Mo maximum</span>
            </label>
            <input
              ref={fileInput}
              id="resume-file"
              className="file-input"
              type="file"
              accept="application/pdf,.pdf"
              aria-label="Choisir un CV PDF"
              disabled={checking || upload.isPending}
              onChange={(e) => {
                setFile(e.target.files?.[0] ?? null);
                setError(null);
              }}
            />
            <FormError error={error} />
            <Button
              type="submit"
              className="full-width"
              disabled={!file}
              pending={checking || upload.isPending}
            >
              {query.data ? 'Remplacer mon CV' : 'Enregistrer mon CV'}
            </Button>
          </form>
          <p className="document-policy">
            Votre CV reste privé. Il est accessible à votre administration, à votre encadrant
            affecté et aux entreprises auxquelles vous avez postulé. Les liens Web, e-mail et
            téléphone sont acceptés. Les PDF protégés, scripts, pièces jointes, formulaires et
            commentaires interactifs sont refusés. En cas de refus, exportez une version PDF simple
            de votre CV.
          </p>
        </section>
      </div>
    </>
  );
}
