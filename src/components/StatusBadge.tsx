import type { OrdemStatus } from '../types';

const config: Record<OrdemStatus, { label: string; className: string }> = {
  DIAGNOSTICO:          { label: 'Diagnóstico',         className: 'badge-blue' },
  AGUARDANDO_APROVACAO: { label: 'Aguard. Aprovação',   className: 'badge-purple' },
  APROVADO:             { label: 'Aprovado',             className: 'badge-orange' },
  EXECUCAO:             { label: 'Em Execução',          className: 'badge-amber' },
  CONCLUIDO:            { label: 'Concluído',            className: 'badge-green' },
  CANCELADO:            { label: 'Cancelado',            className: 'badge-red' },
};

export default function StatusBadge({ status }: { status: OrdemStatus }) {
  const { label, className } = config[status] ?? { label: status, className: 'badge-blue' };
  return <span className={className}>{label}</span>;
}

export function ClienteStatusBadge({ status }: { status: string }) {
  return status === 'ATIVO'
    ? <span className="badge-green">Ativo</span>
    : <span className="badge-red">Inativo</span>;
}
