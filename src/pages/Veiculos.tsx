import { useEffect, useState, useCallback } from 'react';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import { Plus, Search, Pencil, Trash2, Car } from 'lucide-react';
import toast from 'react-hot-toast';
import { veiculosApi } from '../api/veiculos';
import { clientesApi } from '../api/clientes';
import { getApiError } from '../api/client';
import Modal from '../components/Modal';
import ConfirmDialog from '../components/ConfirmDialog';
import Pagination from '../components/Pagination';
import EmptyState from '../components/EmptyState';
import type { Veiculo, Cliente } from '../types';

const schema = z.object({
  placa: z
    .string()
    .min(7, 'Placa deve ter 7 caracteres')
    .max(7, 'Placa deve ter 7 caracteres')
    .regex(/^[A-Z]{3}[0-9][A-Z0-9][0-9]{2}$/, 'Placa inválida (ex: ABC1234 ou ABC1D23)'),
  marca: z.string().min(2, 'Marca é obrigatória').max(50, 'Marca muito longa'),
  modelo: z.string().min(2, 'Modelo é obrigatório').max(80, 'Modelo muito longo'),
  ano: z
    .number({ invalid_type_error: 'Ano inválido' })
    .int()
    .min(1900, 'Ano inválido')
    .max(new Date().getFullYear() + 1, 'Ano inválido'),
  clienteId: z.string().min(1, 'Cliente é obrigatório'),
});
type FormData = z.infer<typeof schema>;

export default function VeiculosPage() {
  const [veiculos, setVeiculos] = useState<Veiculo[]>([]);
  const [clientes, setClientes] = useState<Cliente[]>([]);
  const [total, setTotal] = useState(0);
  const [page, setPage] = useState(1);
  const [search, setSearch] = useState('');
  const [loading, setLoading] = useState(true);
  const [modalOpen, setModalOpen] = useState(false);
  const [editing, setEditing] = useState<Veiculo | null>(null);
  const [deleteTarget, setDeleteTarget] = useState<Veiculo | null>(null);
  const [deleting, setDeleting] = useState(false);
  const [saving, setSaving] = useState(false);
  const PAGE_SIZE = 10;

  const { register, handleSubmit, reset, setValue, formState: { errors } } = useForm<FormData>({
    resolver: zodResolver(schema),
  });

  const load = useCallback(async () => {
    setLoading(true);
    try {
      const [vRes, cRes] = await Promise.all([
        veiculosApi.list(page, PAGE_SIZE),
        clientesApi.list(1, 100),
      ]);
      setVeiculos(vRes.data);
      setTotal(vRes.total);
      setClientes(cRes.data);
    } finally {
      setLoading(false);
    }
  }, [page]);

  useEffect(() => { load(); }, [load]);

  function openCreate() {
    setEditing(null);
    reset({ placa: '', marca: '', modelo: '', ano: new Date().getFullYear(), clienteId: '' });
    setModalOpen(true);
  }

  function openEdit(v: Veiculo) {
    setEditing(v);
    reset({ placa: v.placa, marca: v.marca, modelo: v.modelo, ano: v.ano, clienteId: v.clienteId });
    setModalOpen(true);
  }

  async function onSubmit(data: FormData) {
    setSaving(true);
    try {
      if (editing) {
        await veiculosApi.update(editing.id, data);
        toast.success('Veículo atualizado!');
      } else {
        await veiculosApi.create(data);
        toast.success('Veículo cadastrado!');
      }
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
      await veiculosApi.delete(deleteTarget.id);
      toast.success('Veículo removido.');
      setDeleteTarget(null);
      load();
    } catch (err) {
      toast.error(getApiError(err));
    } finally {
      setDeleting(false);
    }
  }

  const filtered = search
    ? veiculos.filter(
        (v) =>
          v.placa.includes(search.toUpperCase()) ||
          v.marca.toLowerCase().includes(search.toLowerCase()) ||
          v.modelo.toLowerCase().includes(search.toLowerCase()),
      )
    : veiculos;

  return (
    <div className="space-y-4 animate-fade-in">
      <div className="flex items-center gap-3">
        <div className="relative flex-1 max-w-xs">
          <Search className="w-4 h-4 absolute left-3 top-1/2 -translate-y-1/2 text-text-muted" />
          <input value={search} onChange={(e) => setSearch(e.target.value)} className="input pl-9" placeholder="Buscar por placa, marca ou modelo..." />
        </div>
        <button onClick={openCreate} className="btn-primary ml-auto">
          <Plus className="w-4 h-4" />
          Novo Veículo
        </button>
      </div>

      <div className="card overflow-hidden">
        {loading ? (
          <div className="flex justify-center py-16">
            <span className="w-6 h-6 border-2 border-bg-border border-t-brand rounded-full animate-spin" />
          </div>
        ) : filtered.length === 0 ? (
          <EmptyState
            icon={Car}
            title="Nenhum veículo encontrado"
            description="Cadastre o primeiro veículo para vinculá-lo a um cliente."
            action={<button onClick={openCreate} className="btn-primary btn-sm">Cadastrar veículo</button>}
          />
        ) : (
          <>
            <div className="overflow-x-auto">
              <table className="w-full text-sm">
                <thead>
                  <tr className="border-b border-bg-border">
                    <th className="th">Placa</th>
                    <th className="th">Marca / Modelo</th>
                    <th className="th">Ano</th>
                    <th className="th">Cliente</th>
                    <th className="th w-20" />
                  </tr>
                </thead>
                <tbody>
                  {filtered.map((v) => (
                    <tr key={v.id} className="table-row">
                      <td className="td">
                        <span className="font-mono font-bold text-text-primary bg-bg-elevated px-2 py-1 rounded text-xs tracking-widest">
                          {v.placa}
                        </span>
                      </td>
                      <td className="td">
                        <p className="font-medium text-text-primary">{v.marca}</p>
                        <p className="text-xs text-text-secondary">{v.modelo}</p>
                      </td>
                      <td className="td text-text-secondary">{v.ano}</td>
                      <td className="td text-text-secondary">
                        {clientes.find((c) => c.id === v.clienteId)?.nome ?? '—'}
                      </td>
                      <td className="td">
                        <div className="flex gap-1">
                          <button onClick={() => openEdit(v)} className="btn-ghost btn-sm p-1.5"><Pencil className="w-3.5 h-3.5" /></button>
                          <button onClick={() => setDeleteTarget(v)} className="btn-ghost btn-sm p-1.5 hover:text-red-400"><Trash2 className="w-3.5 h-3.5" /></button>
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

      <Modal open={modalOpen} onClose={() => setModalOpen(false)} title={editing ? 'Editar Veículo' : 'Novo Veículo'}>
        <form onSubmit={handleSubmit(onSubmit)} className="space-y-4">
          <div>
            <label className="label">Cliente *</label>
            <select {...register('clienteId')} className={`input ${errors.clienteId ? 'input-error' : ''}`}>
              <option value="">Selecione um cliente</option>
              {clientes.map((c) => (
                <option key={c.id} value={c.id}>{c.nome}</option>
              ))}
            </select>
            {errors.clienteId && <p className="error-msg">{errors.clienteId.message}</p>}
          </div>
          <div>
            <label className="label">Placa *</label>
            <input
              {...register('placa')}
              className={`input font-mono tracking-widest uppercase ${errors.placa ? 'input-error' : ''}`}
              placeholder="ABC1234"
              maxLength={7}
              onChange={(e) => setValue('placa', e.target.value.toUpperCase().replace(/[^A-Z0-9]/g, '').slice(0, 7))}
            />
            {errors.placa && <p className="error-msg">{errors.placa.message}</p>}
          </div>
          <div className="grid grid-cols-2 gap-4">
            <div>
              <label className="label">Marca *</label>
              <input {...register('marca')} className={`input ${errors.marca ? 'input-error' : ''}`} placeholder="Toyota" />
              {errors.marca && <p className="error-msg">{errors.marca.message}</p>}
            </div>
            <div>
              <label className="label">Modelo *</label>
              <input {...register('modelo')} className={`input ${errors.modelo ? 'input-error' : ''}`} placeholder="Corolla" />
              {errors.modelo && <p className="error-msg">{errors.modelo.message}</p>}
            </div>
          </div>
          <div>
            <label className="label">Ano *</label>
            <input
              {...register('ano', { valueAsNumber: true })}
              type="number"
              className={`input ${errors.ano ? 'input-error' : ''}`}
              placeholder={String(new Date().getFullYear())}
              min={1900}
              max={new Date().getFullYear() + 1}
            />
            {errors.ano && <p className="error-msg">{errors.ano.message}</p>}
          </div>
          <div className="flex gap-3 pt-2">
            <button type="button" onClick={() => setModalOpen(false)} className="btn-secondary flex-1" disabled={saving}>Cancelar</button>
            <button type="submit" className="btn-primary flex-1" disabled={saving}>
              {saving ? 'Salvando...' : editing ? 'Salvar' : 'Cadastrar'}
            </button>
          </div>
        </form>
      </Modal>

      <ConfirmDialog
        open={!!deleteTarget}
        onClose={() => setDeleteTarget(null)}
        onConfirm={handleDelete}
        message={`Deseja remover o veículo "${deleteTarget?.placa}"?`}
        loading={deleting}
      />
    </div>
  );
}
