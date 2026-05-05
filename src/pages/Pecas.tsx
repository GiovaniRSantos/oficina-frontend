import { useEffect, useState, useCallback } from 'react';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import { Plus, Search, Pencil, Trash2, Package, AlertTriangle } from 'lucide-react';
import toast from 'react-hot-toast';
import { pecasApi } from '../api/pecas';
import { getApiError } from '../api/client';
import { formatCurrency } from '../utils/formatters';
import Modal from '../components/Modal';
import ConfirmDialog from '../components/ConfirmDialog';
import Pagination from '../components/Pagination';
import EmptyState from '../components/EmptyState';
import type { Peca } from '../types';

const schema = z.object({
  nome: z.string().min(2, 'Nome deve ter ao menos 2 caracteres').max(100, 'Nome muito longo'),
  preco: z
    .number({ invalid_type_error: 'Preço inválido' })
    .positive('Preço deve ser maior que zero')
    .max(999999, 'Preço muito alto'),
  estoque: z
    .number({ invalid_type_error: 'Estoque inválido' })
    .int('Estoque deve ser número inteiro')
    .min(0, 'Estoque não pode ser negativo'),
});
type FormData = z.infer<typeof schema>;

export default function PecasPage() {
  const [pecas, setPecas] = useState<Peca[]>([]);
  const [total, setTotal] = useState(0);
  const [page, setPage] = useState(1);
  const [search, setSearch] = useState('');
  const [loading, setLoading] = useState(true);
  const [modalOpen, setModalOpen] = useState(false);
  const [editing, setEditing] = useState<Peca | null>(null);
  const [deleteTarget, setDeleteTarget] = useState<Peca | null>(null);
  const [deleting, setDeleting] = useState(false);
  const [saving, setSaving] = useState(false);
  const PAGE_SIZE = 10;

  const { register, handleSubmit, reset, formState: { errors } } = useForm<FormData>({
    resolver: zodResolver(schema),
  });

  const load = useCallback(async () => {
    setLoading(true);
    try {
      const res = await pecasApi.list(page, PAGE_SIZE);
      setPecas(res.data);
      setTotal(res.total);
    } finally {
      setLoading(false);
    }
  }, [page]);

  useEffect(() => { load(); }, [load]);

  function openCreate() {
    setEditing(null);
    reset({ nome: '', preco: 0, estoque: 0 });
    setModalOpen(true);
  }

  function openEdit(p: Peca) {
    setEditing(p);
    reset({ nome: p.nome, preco: p.preco, estoque: p.estoque });
    setModalOpen(true);
  }

  async function onSubmit(data: FormData) {
    setSaving(true);
    try {
      if (editing) {
        await pecasApi.update(editing.id, data);
        toast.success('Peça atualizada!');
      } else {
        await pecasApi.create(data);
        toast.success('Peça cadastrada!');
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
      await pecasApi.delete(deleteTarget.id);
      toast.success('Peça removida.');
      setDeleteTarget(null);
      load();
    } catch (err) {
      toast.error(getApiError(err));
    } finally {
      setDeleting(false);
    }
  }

  const filtered = search
    ? pecas.filter((p) => p.nome.toLowerCase().includes(search.toLowerCase()))
    : pecas;

  function stockClass(estoque: number) {
    if (estoque === 0) return 'text-red-400 font-bold';
    if (estoque <= 3) return 'text-amber-400 font-semibold';
    return 'text-green-400';
  }

  return (
    <div className="space-y-4 animate-fade-in">
      <div className="flex items-center gap-3">
        <div className="relative flex-1 max-w-xs">
          <Search className="w-4 h-4 absolute left-3 top-1/2 -translate-y-1/2 text-text-muted" />
          <input value={search} onChange={(e) => setSearch(e.target.value)} className="input pl-9" placeholder="Buscar peça..." />
        </div>
        <button onClick={openCreate} className="btn-primary ml-auto">
          <Plus className="w-4 h-4" />
          Nova Peça
        </button>
      </div>

      <div className="card overflow-hidden">
        {loading ? (
          <div className="flex justify-center py-16">
            <span className="w-6 h-6 border-2 border-bg-border border-t-brand rounded-full animate-spin" />
          </div>
        ) : filtered.length === 0 ? (
          <EmptyState
            icon={Package}
            title="Nenhuma peça encontrada"
            description="Cadastre as peças disponíveis no seu estoque."
            action={<button onClick={openCreate} className="btn-primary btn-sm">Cadastrar peça</button>}
          />
        ) : (
          <>
            <div className="overflow-x-auto">
              <table className="w-full text-sm">
                <thead>
                  <tr className="border-b border-bg-border">
                    <th className="th">Peça</th>
                    <th className="th">Preço unitário</th>
                    <th className="th">Estoque</th>
                    <th className="th w-20" />
                  </tr>
                </thead>
                <tbody>
                  {filtered.map((p) => (
                    <tr key={p.id} className="table-row">
                      <td className="td font-medium">{p.nome}</td>
                      <td className="td font-semibold text-brand">{formatCurrency(p.preco)}</td>
                      <td className="td">
                        <div className="flex items-center gap-2">
                          {p.estoque <= 3 && <AlertTriangle className="w-3.5 h-3.5 text-amber-400" />}
                          <span className={stockClass(p.estoque)}>
                            {p.estoque === 0 ? 'Sem estoque' : `${p.estoque} un.`}
                          </span>
                        </div>
                      </td>
                      <td className="td">
                        <div className="flex gap-1">
                          <button onClick={() => openEdit(p)} className="btn-ghost btn-sm p-1.5"><Pencil className="w-3.5 h-3.5" /></button>
                          <button onClick={() => setDeleteTarget(p)} className="btn-ghost btn-sm p-1.5 hover:text-red-400"><Trash2 className="w-3.5 h-3.5" /></button>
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

      <Modal open={modalOpen} onClose={() => setModalOpen(false)} title={editing ? 'Editar Peça' : 'Nova Peça'}>
        <form onSubmit={handleSubmit(onSubmit)} className="space-y-4">
          <div>
            <label className="label">Nome da peça *</label>
            <input {...register('nome')} className={`input ${errors.nome ? 'input-error' : ''}`} placeholder="Filtro de óleo" autoFocus />
            {errors.nome && <p className="error-msg">{errors.nome.message}</p>}
          </div>
          <div className="grid grid-cols-2 gap-4">
            <div>
              <label className="label">Preço unitário (R$) *</label>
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
            <div>
              <label className="label">Estoque (unidades) *</label>
              <input
                {...register('estoque', { valueAsNumber: true })}
                type="number"
                min="0"
                step="1"
                className={`input ${errors.estoque ? 'input-error' : ''}`}
                placeholder="0"
              />
              {errors.estoque && <p className="error-msg">{errors.estoque.message}</p>}
            </div>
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
        message={`Deseja remover a peça "${deleteTarget?.nome}"?`}
        loading={deleting}
      />
    </div>
  );
}
