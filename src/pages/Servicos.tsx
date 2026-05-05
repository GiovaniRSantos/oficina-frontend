import { useEffect, useState, useCallback } from 'react';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import { Plus, Search, Pencil, Trash2, Wrench } from 'lucide-react';
import toast from 'react-hot-toast';
import { servicosApi } from '../api/servicos';
import { getApiError } from '../api/client';
import { formatCurrency } from '../utils/formatters';
import Modal from '../components/Modal';
import ConfirmDialog from '../components/ConfirmDialog';
import Pagination from '../components/Pagination';
import EmptyState from '../components/EmptyState';
import type { Servico } from '../types';

const schema = z.object({
  nome: z.string().min(2, 'Nome deve ter ao menos 2 caracteres').max(100, 'Nome muito longo'),
  preco: z
    .number({ invalid_type_error: 'Preço inválido' })
    .positive('Preço deve ser maior que zero')
    .max(999999, 'Preço muito alto'),
});
type FormData = z.infer<typeof schema>;

export default function ServicosPage() {
  const [servicos, setServicos] = useState<Servico[]>([]);
  const [total, setTotal] = useState(0);
  const [page, setPage] = useState(1);
  const [search, setSearch] = useState('');
  const [loading, setLoading] = useState(true);
  const [modalOpen, setModalOpen] = useState(false);
  const [editing, setEditing] = useState<Servico | null>(null);
  const [deleteTarget, setDeleteTarget] = useState<Servico | null>(null);
  const [deleting, setDeleting] = useState(false);
  const [saving, setSaving] = useState(false);
  const PAGE_SIZE = 10;

  const { register, handleSubmit, reset, formState: { errors } } = useForm<FormData>({
    resolver: zodResolver(schema),
  });

  const load = useCallback(async () => {
    setLoading(true);
    try {
      const res = await servicosApi.list(page, PAGE_SIZE);
      setServicos(res.data);
      setTotal(res.total);
    } finally {
      setLoading(false);
    }
  }, [page]);

  useEffect(() => { load(); }, [load]);

  function openCreate() {
    setEditing(null);
    reset({ nome: '', preco: 0 });
    setModalOpen(true);
  }

  function openEdit(s: Servico) {
    setEditing(s);
    reset({ nome: s.nome, preco: s.preco });
    setModalOpen(true);
  }

  async function onSubmit(data: FormData) {
    setSaving(true);
    try {
      if (editing) {
        await servicosApi.update(editing.id, data);
        toast.success('Serviço atualizado!');
      } else {
        await servicosApi.create(data);
        toast.success('Serviço cadastrado!');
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
      await servicosApi.delete(deleteTarget.id);
      toast.success('Serviço removido.');
      setDeleteTarget(null);
      load();
    } catch (err) {
      toast.error(getApiError(err));
    } finally {
      setDeleting(false);
    }
  }

  const filtered = search
    ? servicos.filter((s) => s.nome.toLowerCase().includes(search.toLowerCase()))
    : servicos;

  return (
    <div className="space-y-4 animate-fade-in">
      <div className="flex items-center gap-3">
        <div className="relative flex-1 max-w-xs">
          <Search className="w-4 h-4 absolute left-3 top-1/2 -translate-y-1/2 text-text-muted" />
          <input value={search} onChange={(e) => setSearch(e.target.value)} className="input pl-9" placeholder="Buscar serviço..." />
        </div>
        <button onClick={openCreate} className="btn-primary ml-auto">
          <Plus className="w-4 h-4" />
          Novo Serviço
        </button>
      </div>

      <div className="card overflow-hidden">
        {loading ? (
          <div className="flex justify-center py-16">
            <span className="w-6 h-6 border-2 border-bg-border border-t-brand rounded-full animate-spin" />
          </div>
        ) : filtered.length === 0 ? (
          <EmptyState
            icon={Wrench}
            title="Nenhum serviço encontrado"
            description="Cadastre os serviços que sua oficina oferece."
            action={<button onClick={openCreate} className="btn-primary btn-sm">Cadastrar serviço</button>}
          />
        ) : (
          <>
            <div className="overflow-x-auto">
              <table className="w-full text-sm">
                <thead>
                  <tr className="border-b border-bg-border">
                    <th className="th">Serviço</th>
                    <th className="th">Preço</th>
                    <th className="th w-20" />
                  </tr>
                </thead>
                <tbody>
                  {filtered.map((s) => (
                    <tr key={s.id} className="table-row">
                      <td className="td font-medium">{s.nome}</td>
                      <td className="td font-semibold text-brand">{formatCurrency(s.preco)}</td>
                      <td className="td">
                        <div className="flex gap-1">
                          <button onClick={() => openEdit(s)} className="btn-ghost btn-sm p-1.5"><Pencil className="w-3.5 h-3.5" /></button>
                          <button onClick={() => setDeleteTarget(s)} className="btn-ghost btn-sm p-1.5 hover:text-red-400"><Trash2 className="w-3.5 h-3.5" /></button>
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

      <Modal open={modalOpen} onClose={() => setModalOpen(false)} title={editing ? 'Editar Serviço' : 'Novo Serviço'}>
        <form onSubmit={handleSubmit(onSubmit)} className="space-y-4">
          <div>
            <label className="label">Nome do serviço *</label>
            <input {...register('nome')} className={`input ${errors.nome ? 'input-error' : ''}`} placeholder="Troca de óleo" autoFocus />
            {errors.nome && <p className="error-msg">{errors.nome.message}</p>}
          </div>
          <div>
            <label className="label">Preço (R$) *</label>
            <input
              {...register('preco', { valueAsNumber: true })}
              type="number"
              step="0.01"
              min="0.01"
              className={`input ${errors.preco ? 'input-error' : ''}`}
              placeholder="0,00"
            />
            {errors.preco && <p className="error-msg">{errors.preco.message}</p>}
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
        message={`Deseja remover o serviço "${deleteTarget?.nome}"?`}
        loading={deleting}
      />
    </div>
  );
}
