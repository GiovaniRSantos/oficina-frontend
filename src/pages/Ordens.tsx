import { useEffect, useState, useCallback } from 'react';
import { useForm, useFieldArray } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import {
  Plus,
  ClipboardList,
  Trash2,
  ChevronDown,
  CheckCircle,
  XCircle,
  Eye,
} from 'lucide-react';
import toast from 'react-hot-toast';
import { ordensApi } from '../api/ordens';
import { clientesApi } from '../api/clientes';
import { veiculosApi } from '../api/veiculos';
import { servicosApi } from '../api/servicos';
import { pecasApi } from '../api/pecas';
import { getApiError } from '../api/client';
import { formatCurrency, formatDate } from '../utils/formatters';
import Modal from '../components/Modal';
import ConfirmDialog from '../components/ConfirmDialog';
import Pagination from '../components/Pagination';
import EmptyState from '../components/EmptyState';
import StatusBadge from '../components/StatusBadge';
import type { OrdemServico, OrdemStatus, Cliente, Veiculo, Servico, Peca } from '../types';

const STATUS_OPTIONS: Array<{ value: OrdemStatus; label: string }> = [
  { value: 'DIAGNOSTICO', label: 'Diagnóstico' },
  { value: 'AGUARDANDO_APROVACAO', label: 'Aguardando Aprovação' },
  { value: 'APROVADO', label: 'Aprovado' },
  { value: 'EXECUCAO', label: 'Em Execução' },
  { value: 'CONCLUIDO', label: 'Concluído' },
  { value: 'CANCELADO', label: 'Cancelado' },
];

const schema = z.object({
  clienteId: z.string().min(1, 'Cliente é obrigatório'),
  veiculoId: z.string().min(1, 'Veículo é obrigatório'),
  servicos: z.array(z.string()).min(0),
  pecas: z.array(
    z.object({
      pecaId: z.string().min(1, 'Peça é obrigatória'),
      quantidade: z.number({ invalid_type_error: 'Qtde inválida' }).int().min(1, 'Mínimo 1'),
    }),
  ),
});
type FormData = z.infer<typeof schema>;

export default function OrdensPage() {
  const [ordens, setOrdens] = useState<OrdemServico[]>([]);
  const [total, setTotal] = useState(0);
  const [page, setPage] = useState(1);
  const [loading, setLoading] = useState(true);
  const [modalOpen, setModalOpen] = useState(false);
  const [detailOrdem, setDetailOrdem] = useState<OrdemServico | null>(null);
  const [deleteTarget, setDeleteTarget] = useState<OrdemServico | null>(null);
  const [deleting, setDeleting] = useState(false);
  const [saving, setSaving] = useState(false);
  const [statusTarget, setStatusTarget] = useState<OrdemServico | null>(null);
  const [newStatus, setNewStatus] = useState<OrdemStatus>('DIAGNOSTICO');
  const [updatingStatus, setUpdatingStatus] = useState(false);

  const [clientes, setClientes] = useState<Cliente[]>([]);
  const [veiculos, setVeiculos] = useState<Veiculo[]>([]);
  const [servicos, setServicos] = useState<Servico[]>([]);
  const [pecas, setPecas] = useState<Peca[]>([]);
  const [filteredVeiculos, setFilteredVeiculos] = useState<Veiculo[]>([]);
  const PAGE_SIZE = 10;

  const { register, handleSubmit, reset, watch, control, formState: { errors } } = useForm<FormData>({
    resolver: zodResolver(schema),
    defaultValues: { clienteId: '', veiculoId: '', servicos: [], pecas: [] },
  });

  const { fields: pecaFields, append: appendPeca, remove: removePeca } = useFieldArray({ control, name: 'pecas' });

  const selectedClienteId = watch('clienteId');

  useEffect(() => {
    setFilteredVeiculos(veiculos.filter((v) => v.clienteId === selectedClienteId));
  }, [selectedClienteId, veiculos]);

  const load = useCallback(async () => {
    setLoading(true);
    try {
      const [oRes, cRes, vRes, sRes, pRes] = await Promise.all([
        ordensApi.list(page, PAGE_SIZE),
        clientesApi.list(1, 100),
        veiculosApi.list(1, 200),
        servicosApi.list(1, 100),
        pecasApi.list(1, 100),
      ]);
      setOrdens(oRes.data);
      setTotal(oRes.total);
      setClientes(cRes.data);
      setVeiculos(vRes.data);
      setServicos(sRes.data);
      setPecas(pRes.data);
    } finally {
      setLoading(false);
    }
  }, [page]);

  useEffect(() => { load(); }, [load]);

  function openCreate() {
    reset({ clienteId: '', veiculoId: '', servicos: [], pecas: [] });
    setModalOpen(true);
  }

  async function onSubmit(data: FormData) {
    setSaving(true);
    try {
      await ordensApi.create({
        clienteId: data.clienteId,
        veiculoId: data.veiculoId,
        servicos: data.servicos,
        pecas: data.pecas,
      });
      toast.success('Ordem de serviço criada!');
      setModalOpen(false);
      load();
    } catch (err) {
      toast.error(getApiError(err));
    } finally {
      setSaving(false);
    }
  }

  async function handleDelete() {
    if (!deleteTarget) return;
    setDeleting(true);
    try {
      await ordensApi.delete(deleteTarget.id);
      toast.success('Ordem removida.');
      setDeleteTarget(null);
      load();
    } catch (err) {
      toast.error(getApiError(err));
    } finally {
      setDeleting(false);
    }
  }

  async function handleUpdateStatus() {
    if (!statusTarget) return;
    setUpdatingStatus(true);
    try {
      await ordensApi.updateStatus(statusTarget.id, newStatus);
      toast.success('Status atualizado!');
      setStatusTarget(null);
      load();
    } catch (err) {
      toast.error(getApiError(err));
    } finally {
      setUpdatingStatus(false);
    }
  }

  async function handleApprove(ordem: OrdemServico) {
    try {
      await ordensApi.approve(ordem.id);
      toast.success('Ordem aprovada e em execução!');
      load();
    } catch (err) {
      toast.error(getApiError(err));
    }
  }

  return (
    <div className="space-y-4 animate-fade-in">
      <div className="flex items-center justify-between">
        <p className="text-xs text-text-muted">{total} ordens cadastradas</p>
        <button onClick={openCreate} className="btn-primary">
          <Plus className="w-4 h-4" />
          Nova Ordem
        </button>
      </div>

      <div className="card overflow-hidden">
        {loading ? (
          <div className="flex justify-center py-16">
            <span className="w-6 h-6 border-2 border-bg-border border-t-brand rounded-full animate-spin" />
          </div>
        ) : ordens.length === 0 ? (
          <EmptyState
            icon={ClipboardList}
            title="Nenhuma ordem de serviço"
            description="Crie a primeira ordem de serviço para um cliente."
            action={<button onClick={openCreate} className="btn-primary btn-sm">Nova ordem</button>}
          />
        ) : (
          <>
            <div className="overflow-x-auto">
              <table className="w-full text-sm">
                <thead>
                  <tr className="border-b border-bg-border">
                    <th className="th">Cliente</th>
                    <th className="th">Veículo</th>
                    <th className="th">Status</th>
                    <th className="th">Total</th>
                    <th className="th">Data</th>
                    <th className="th w-32" />
                  </tr>
                </thead>
                <tbody>
                  {ordens.map((o) => (
                    <tr key={o.id} className="table-row">
                      <td className="td font-medium">{o.cliente?.nome ?? '—'}</td>
                      <td className="td">
                        {o.veiculo ? (
                          <div>
                            <span className="font-mono text-xs bg-bg-elevated px-1.5 py-0.5 rounded tracking-widest">
                              {o.veiculo.placa}
                            </span>
                            <p className="text-xs text-text-muted mt-0.5">{o.veiculo.marca} {o.veiculo.modelo}</p>
                          </div>
                        ) : '—'}
                      </td>
                      <td className="td"><StatusBadge status={o.status} /></td>
                      <td className="td font-semibold text-brand">{formatCurrency(o.total)}</td>
                      <td className="td text-text-secondary text-xs">{formatDate(o.createdAt)}</td>
                      <td className="td">
                        <div className="flex gap-1">
                          <button
                            onClick={() => setDetailOrdem(o)}
                            className="btn-ghost btn-sm p-1.5"
                            title="Ver detalhes"
                          >
                            <Eye className="w-3.5 h-3.5" />
                          </button>
                          <button
                            onClick={() => { setStatusTarget(o); setNewStatus(o.status); }}
                            className="btn-ghost btn-sm p-1.5"
                            title="Alterar status"
                          >
                            <ChevronDown className="w-3.5 h-3.5" />
                          </button>
                          {o.status === 'AGUARDANDO_APROVACAO' && (
                            <button
                              onClick={() => handleApprove(o)}
                              className="btn-ghost btn-sm p-1.5 hover:text-green-400"
                              title="Aprovar ordem"
                            >
                              <CheckCircle className="w-3.5 h-3.5" />
                            </button>
                          )}
                          <button
                            onClick={() => setDeleteTarget(o)}
                            className="btn-ghost btn-sm p-1.5 hover:text-red-400"
                            title="Remover"
                          >
                            <XCircle className="w-3.5 h-3.5" />
                          </button>
                        </div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
            <Pagination page={page} pageSize={PAGE_SIZE} total={total} onPageChange={setPage} />
          </>
        )}
      </div>

      {/* Create Modal */}
      <Modal open={modalOpen} onClose={() => setModalOpen(false)} title="Nova Ordem de Serviço" size="xl">
        <form onSubmit={handleSubmit(onSubmit)} className="space-y-5">
          <div className="grid grid-cols-2 gap-4">
            <div>
              <label className="label">Cliente *</label>
              <select {...register('clienteId')} className={`input ${errors.clienteId ? 'input-error' : ''}`}>
                <option value="">Selecione...</option>
                {clientes.map((c) => <option key={c.id} value={c.id}>{c.nome}</option>)}
              </select>
              {errors.clienteId && <p className="error-msg">{errors.clienteId.message}</p>}
            </div>
            <div>
              <label className="label">Veículo *</label>
              <select
                {...register('veiculoId')}
                className={`input ${errors.veiculoId ? 'input-error' : ''}`}
                disabled={!selectedClienteId}
              >
                <option value="">
                  {selectedClienteId ? 'Selecione...' : 'Escolha o cliente primeiro'}
                </option>
                {filteredVeiculos.map((v) => (
                  <option key={v.id} value={v.id}>{v.placa} — {v.marca} {v.modelo}</option>
                ))}
              </select>
              {errors.veiculoId && <p className="error-msg">{errors.veiculoId.message}</p>}
            </div>
          </div>

          {/* Serviços */}
          <div>
            <label className="label">Serviços</label>
            <div className="bg-bg-elevated border border-bg-border rounded p-3 max-h-36 overflow-y-auto space-y-1">
              {servicos.length === 0 ? (
                <p className="text-xs text-text-muted">Nenhum serviço cadastrado</p>
              ) : (
                servicos.map((s) => (
                  <label key={s.id} className="flex items-center gap-2 cursor-pointer hover:bg-bg-hover px-2 py-1 rounded text-sm">
                    <input
                      type="checkbox"
                      value={s.id}
                      {...register('servicos')}
                      className="accent-brand"
                    />
                    <span className="flex-1 text-text-primary">{s.nome}</span>
                    <span className="text-text-muted text-xs">{formatCurrency(s.preco)}</span>
                  </label>
                ))
              )}
            </div>
          </div>

          {/* Peças */}
          <div>
            <div className="flex items-center justify-between mb-2">
              <label className="label mb-0">Peças</label>
              <button
                type="button"
                onClick={() => appendPeca({ pecaId: '', quantidade: 1 })}
                className="btn-ghost btn-sm text-brand"
              >
                <Plus className="w-3.5 h-3.5" />
                Adicionar peça
              </button>
            </div>
            <div className="space-y-2">
              {pecaFields.map((field, index) => (
                <div key={field.id} className="flex gap-2 items-start">
                  <div className="flex-1">
                    <select
                      {...register(`pecas.${index}.pecaId`)}
                      className={`input ${errors.pecas?.[index]?.pecaId ? 'input-error' : ''}`}
                    >
                      <option value="">Selecione a peça...</option>
                      {pecas.map((p) => (
                        <option key={p.id} value={p.id}>
                          {p.nome} — {formatCurrency(p.preco)} (estoque: {p.estoque})
                        </option>
                      ))}
                    </select>
                    {errors.pecas?.[index]?.pecaId && (
                      <p className="error-msg">{errors.pecas[index]?.pecaId?.message}</p>
                    )}
                  </div>
                  <div className="w-24">
                    <input
                      {...register(`pecas.${index}.quantidade`, { valueAsNumber: true })}
                      type="number"
                      min="1"
                      className={`input ${errors.pecas?.[index]?.quantidade ? 'input-error' : ''}`}
                      placeholder="Qtde"
                    />
                    {errors.pecas?.[index]?.quantidade && (
                      <p className="error-msg">{errors.pecas[index]?.quantidade?.message}</p>
                    )}
                  </div>
                  <button
                    type="button"
                    onClick={() => removePeca(index)}
                    className="btn-ghost p-2 mt-0 hover:text-red-400 flex-shrink-0"
                  >
                    <Trash2 className="w-4 h-4" />
                  </button>
                </div>
              ))}
              {pecaFields.length === 0 && (
                <p className="text-xs text-text-muted py-2">Nenhuma peça adicionada</p>
              )}
            </div>
          </div>

          <div className="flex gap-3 pt-2 border-t border-bg-border">
            <button type="button" onClick={() => setModalOpen(false)} className="btn-secondary flex-1" disabled={saving}>
              Cancelar
            </button>
            <button type="submit" className="btn-primary flex-1" disabled={saving}>
              {saving ? 'Criando...' : 'Criar Ordem'}
            </button>
          </div>
        </form>
      </Modal>

      {/* Detail Modal */}
      <Modal
        open={!!detailOrdem}
        onClose={() => setDetailOrdem(null)}
        title="Detalhes da Ordem"
        size="lg"
      >
        {detailOrdem && (
          <div className="space-y-4 text-sm">
            <div className="grid grid-cols-2 gap-4">
              <div>
                <p className="label">Cliente</p>
                <p className="text-text-primary font-medium">{detailOrdem.cliente?.nome ?? '—'}</p>
              </div>
              <div>
                <p className="label">Veículo</p>
                <p className="text-text-primary font-medium">
                  {detailOrdem.veiculo ? `${detailOrdem.veiculo.placa} — ${detailOrdem.veiculo.marca} ${detailOrdem.veiculo.modelo} (${detailOrdem.veiculo.ano})` : '—'}
                </p>
              </div>
              <div>
                <p className="label">Status</p>
                <StatusBadge status={detailOrdem.status} />
              </div>
              <div>
                <p className="label">Total</p>
                <p className="text-brand font-bold text-base">{formatCurrency(detailOrdem.total)}</p>
              </div>
              <div>
                <p className="label">Criado em</p>
                <p className="text-text-secondary">{formatDate(detailOrdem.createdAt)}</p>
              </div>
            </div>

            {detailOrdem.servicos && detailOrdem.servicos.length > 0 && (
              <div>
                <p className="label mb-2">Serviços</p>
                <div className="bg-bg-elevated border border-bg-border rounded divide-y divide-bg-border/50">
                  {detailOrdem.servicos.map((os) => (
                    <div key={os.id} className="flex justify-between px-3 py-2">
                      <span className="text-text-primary">{os.servico.nome}</span>
                      <span className="text-brand font-medium">{formatCurrency(os.servico.preco)}</span>
                    </div>
                  ))}
                </div>
              </div>
            )}

            {detailOrdem.pecas && detailOrdem.pecas.length > 0 && (
              <div>
                <p className="label mb-2">Peças</p>
                <div className="bg-bg-elevated border border-bg-border rounded divide-y divide-bg-border/50">
                  {detailOrdem.pecas.map((op) => (
                    <div key={op.id} className="flex justify-between px-3 py-2">
                      <div>
                        <span className="text-text-primary">{op.peca.nome}</span>
                        <span className="text-text-muted text-xs ml-2">× {op.quantidade}</span>
                      </div>
                      <span className="text-brand font-medium">{formatCurrency(op.peca.preco * op.quantidade)}</span>
                    </div>
                  ))}
                </div>
              </div>
            )}
          </div>
        )}
      </Modal>

      {/* Status Modal */}
      <Modal open={!!statusTarget} onClose={() => setStatusTarget(null)} title="Alterar Status" size="sm">
        <div className="space-y-4">
          <div>
            <label className="label">Novo status</label>
            <select
              value={newStatus}
              onChange={(e) => setNewStatus(e.target.value as OrdemStatus)}
              className="input"
            >
              {STATUS_OPTIONS.map((o) => (
                <option key={o.value} value={o.value}>{o.label}</option>
              ))}
            </select>
          </div>
          <div className="flex gap-3">
            <button onClick={() => setStatusTarget(null)} className="btn-secondary flex-1" disabled={updatingStatus}>
              Cancelar
            </button>
            <button onClick={handleUpdateStatus} className="btn-primary flex-1" disabled={updatingStatus}>
              {updatingStatus ? 'Atualizando...' : 'Confirmar'}
            </button>
          </div>
        </div>
      </Modal>

      {/* Delete Confirm */}
      <ConfirmDialog
        open={!!deleteTarget}
        onClose={() => setDeleteTarget(null)}
        onConfirm={handleDelete}
        message={`Deseja remover a ordem de serviço? Esta ação não pode ser desfeita.`}
        loading={deleting}
      />
    </div>
  );
}
