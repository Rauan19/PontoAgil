import { useEffect, useState, type FormEvent } from 'react';
import { Button } from '@/components/Button';
import { Card } from '@/components/Card';
import styles from './CancelarAgendamentoDialog.module.css';

type Props = {
  open: boolean;
  clienteNome: string;
  dataHoraLabel?: string;
  busy: boolean;
  onClose: () => void;
  onConfirm: (motivo: string) => void | Promise<void>;
  /** Textos voltados ao próprio cliente (área /cliente), não à equipe. */
  modoCliente?: boolean;
};

export function CancelarAgendamentoDialog({
  open,
  clienteNome,
  dataHoraLabel,
  busy,
  onClose,
  onConfirm,
  modoCliente = false,
}: Props) {
  const [motivo, setMotivo] = useState('');

  useEffect(() => {
    if (open) setMotivo('');
  }, [open]);

  if (!open) return null;

  async function onSubmit(e: FormEvent) {
    e.preventDefault();
    await onConfirm(motivo.trim());
  }

  return (
    <div className={styles.overlay}>
      <div className={styles.backdrop} onClick={() => !busy && onClose()} aria-hidden />
      <Card className={styles.modal} elevated>
        <h2 className="h2" style={{ marginTop: 0 }}>
          Cancelar agendamento
        </h2>
        <p className="body-md">
          <strong>{clienteNome}</strong>
          {dataHoraLabel ? (
            <>
              {' '}
              · {dataHoraLabel}
            </>
          ) : null}
        </p>
        <p className="caption">
          {modoCliente
            ? 'O motivo é opcional. Se quiser, descreva para a barbearia — a equipe vê ao gerenciar o agendamento.'
            : 'O motivo é opcional. Se você preencher, o cliente verá na página "Meus agendamentos".'}
        </p>
        <form onSubmit={(e) => void onSubmit(e)}>
          <div className={styles.field}>
            <label className={styles.label} htmlFor="motivoCancel">
              Motivo do cancelamento (opcional)
            </label>
            <textarea
              id="motivoCancel"
              name="motivoCancel"
              className={styles.textarea}
              rows={3}
              value={motivo}
              onChange={(e) => setMotivo(e.target.value)}
              disabled={busy}
              maxLength={2000}
              placeholder="Ex.: imprevisto, horário em duplicidade…"
            />
            <p className={styles.hint}>
              {modoCliente
                ? 'Até 2000 caracteres.'
                : 'Até 2000 caracteres. O cliente vê na área dele.'}
            </p>
          </div>
          <div className={styles.actions}>
            <Button type="button" variant="secondary" onClick={onClose} disabled={busy}>
              Voltar
            </Button>
            <Button type="submit" variant="danger" disabled={busy}>
              {busy ? 'Cancelando…' : 'Confirmar cancelamento'}
            </Button>
          </div>
        </form>
      </Card>
    </div>
  );
}
