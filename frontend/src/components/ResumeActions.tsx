import { useEffect, useState } from 'react';
import { Download, Eye } from 'lucide-react';
import { resumeApi } from '../api';
import { Button, FormError, Modal } from './ui';
import { downloadBlob } from '../utils/format';

export function ResumeActions({ studentId }: { studentId: number }) {
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<unknown>(null);
  const [preview, setPreview] = useState<string | null>(null);
  useEffect(
    () => () => {
      if (preview) URL.revokeObjectURL(preview);
    },
    [preview],
  );
  const close = () => {
    if (preview) URL.revokeObjectURL(preview);
    setPreview(null);
  };
  const load = async (view: boolean) => {
    if (busy) return;
    setBusy(true);
    setError(null);
    try {
      const blob = await resumeApi.download(studentId);
      if (!blob.type.toLowerCase().includes('pdf'))
        throw new Error('Le document retourné n’est pas un PDF.');
      if (view) setPreview(URL.createObjectURL(blob));
      else downloadBlob(blob, 'cv.pdf');
    } catch (e) {
      setError(e);
    } finally {
      setBusy(false);
    }
  };
  return (
    <div className="resume-actions">
      <div>
        <Button variant="secondary" pending={busy} onClick={() => void load(true)}>
          <Eye size={16} />
          Consulter le CV
        </Button>
        <Button variant="secondary" disabled={busy} onClick={() => void load(false)}>
          <Download size={16} />
          Télécharger
        </Button>
      </div>
      <FormError error={error} />
      {preview && (
        <Modal title="Consultation privée du CV" onClose={close}>
          <object
            type="application/pdf"
            data={preview}
            className="pdf-preview"
            aria-label="Aperçu du CV"
          >
            <p>L’aperçu PDF n’est pas disponible dans ce navigateur.</p>
          </object>
          <p className="muted">
            Ce document est destiné uniquement à votre consultation autorisée.
          </p>
          <Button
            variant="secondary"
            onClick={() => {
              const link = document.createElement('a');
              link.href = preview;
              link.download = 'cv.pdf';
              link.click();
            }}
          >
            Télécharger le document
          </Button>
        </Modal>
      )}
    </div>
  );
}
