import { useEffect, useState, useCallback } from 'react';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import { Plus, Search, Pencil, Trash2, Users } from 'lucide-react';
import toast from 'react-hot-toast';
import { clientesApi } from '../api/clientes';
import { getApiError } from '../api/client';
import { isValidCpfOrCnpj } from '../utils/validators';
import { formatCpfCnpj, formatDate } from '../utils/formatters';
import Modal from '../components/Modal';
import ConfirmDialog from '../components/ConfirmDialog';
import Pagination from '../components/Pagination';
import EmptyState from '../components/EmptyState';
import { ClienteStatusBadge } from '../components/StatusBadge';
import type { Cliente } from '../types';

const schema = z.object({
  nome: z.string().min(2, 'Nome deve ter ao menos 2 caracteres').max(100, 'Nome muito longo'),
  cpfCnpj: z
    .string()
    .min(1, 'CPF/CNPJ é obrigatório')
    .refine((v) => isValidCpfOrCnpj(v), 'CPF/CNPJ inválido'),
  email: z.string().email('E-mail inválido').optional().or(z.literal('')),
  status: z.enum(['ATIVO', 'INATIVO']),
});
type FormData = z.infer<typeof schema>;

export default function ClientesPage() {
  const [clientes, setClientes] = useState<Cliente[]>([]);
  const [total, setTotal] = useState(0);
  const [page, setPage] = useState(1);
  const [search, setSearch] = useState('');
  const [loading, setLoading] = useState(true);
  const [modalOpen, setModalOpen] = useState(false);
  const [editing, setEditing] = useState<Cliente | null>(null);
  const [deleteTarget, setDeleteTarget] = useState<Cliente | null>(null);
  const [deleting, setDeleting] = useState(false);
  const [saving, setSaving] = useState(false);
  const PAGE_SIZE = 10;

  const { register, handleSubmit, reset, formState: { errors } } = useForm<FormData>({
    resolver: zodResolver(schema),
    defaultValues: { status: 'ATIVO' },
  });

  const load = useCallback(async () => {
    setLoading(true);
    try {
      const res = await clientesApi.list(page, PAGE_SIZE);
      setClientes(res.data);
      setTotal(res.total);
    } finally {
      setLoading(false);
    }
  }, [page]);

  useEffect(() => { load(); }, [load]);

  function openCreate() {
    setEditing(null);
    reset({ nome: '', cpfCnpj: '', email: '', status: 'ATIVO' });
    setModalOpen(true);
  }

  function openEdit(c: Cliente) {
    setEditing(c);
    reset({ nome: c.nome, cpfCnpj: c.cpfCnpj, email: c.email ?? '', status: c.status as 'ATIVO' | 'INATIVO' });
    setModalOpen(true);
  }

  async function onSubmit(data: FormData) {
    setSaving(true);
    try {
      if (editing) {
        await clientesApi.update(editing.id, data);
        toast.success('Cliente atualizado com sucesso!');
      } else {
        await clientesApi.create(data);
        toast.success('Cliente cadastrado com sucesso!');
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
      await clientesApi.delete(deleteTarget.id);
      toast.success('Cliente removido.');
      setDeleteTarget(null);
      load();
    } catch (err) {
      toast.error(getApiError(err));
    } finally {
      setDeleting(false);
    }
  }

  const filtered = search
    ? clientes.filter(
        (c) =>
          c.nome.toLowerCase().includes(search.toLowerCase()) ||
          c.cpfCnpj.includes(search.replace(/\D/g, '')),
      )
    : clientes;

  return (
    <div className="space-y-4 animate-fade-in">
      {/* Toolbar */}
      <div className="flex items-center gap-3">
        <div className="relative flex-1 max-w-xs">
          <Search className="w-4 h-4 absolute left-3 top-1/2 -translate-y-1/2 text-text-muted" />
          <input
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            className="input pl-9"
            placeholder="Buscar por nome ou CPF/CNPJ..."
          />
        </div>
        <button onClick={openCreate} className="btn-primary ml-auto">
          <Plus className="w-4 h-4" />
          Novo Cliente
        </button>
      </div>

      {/* Table */}
      <div className="card overflow-hidden">
        {loading ? (
          <div className="flex justify-center py-16">
            <span className="w-6 h-6 border-2 border-bg-border border-t-brand rounded-full animate-spin" />
          </div>
        ) : filtered.length === 0 ? (
          <EmptyState
            icon={Users}
            title="Nenhum cliente encontrado"
            description="Cadastre o primeiro cliente para começar a gerenciar seus atendimentos."
            action={<button onClick={openCreate} className="btn-primary btn-sm">Cadastrar cliente</button>}
          />
        ) : (
          <>
            <div className="overflow-x-auto">
              <table className="w-full text-sm">
                <thead>
                  <tr className="border-b border-bg-border">
                    <th className="th">Nome</th>
                    <th className="th">CPF/CNPJ</th>
                    <th className="th">E-mail</th>
                    <th className="th">Status</th>
                    <th className="th">Cadastro</th>
                    <th className="th w-20" />
                  </tr>
                </thead>
                <tbody>
                  {filtered.map((c) => (
                    <tr key={c.id} className="table-row">
                      <td className="td font-medium">{c.nome}</td>
                      <td className="td font-mono text-xs text-text-secondary">{formatCpfCnpj(c.cpfCnpj)}</td>
                      <td className="td text-text-secondary">{c.email ?? '—'}</td>
                      <td className="td"><ClienteStatusBadge status={c.status} /></td>
                      <td className="td text-text-secondary text-xs">{formatDate(c.createdAt)}</td>
                      <td className="td">
                        <div className="flex gap-1">
                          <button onClick={() => openEdit(c)} className="btn-ghost btn-sm p-1.5" title="Editar">
                            <Pencil className="w-3.5 h-3.5" />
                          </button>
                          <button onClick={() => setDeleteTarget(c)} className="btn-ghost btn-sm p-1.5 hover:text-red-400" title="Excluir">
                            <Trash2 className="w-3.5 h-3.5" />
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

      {/* Form Modal */}
      <Modal
        open={modalOpen}
        onClose={() => setModalOpen(false)}
        title={editing ? 'Editar Cliente' : 'Novo Cliente'}
      >
        <form onSubmit={handleSubmit(onSubmit)} className="space-y-4">
          <div>
            <label className="label">Nome completo *</label>
            <input {...register('nome')} className={`input ${errors.nome ? 'input-error' : ''}`} placeholder="João da Silva" />
            {errors.nome && <p className="error-msg">{errors.nome.message}</p>}
          </div>
          <div>
            <label className="label">CPF / CNPJ *</label>
            <input
              {...register('cpfCnpj')}
              className={`input font-mono ${errors.cpfCnpj ? 'input-error' : ''}`}
              placeholder="000.000.000-00 ou 00.000.000/0000-00"
            />
            {errors.cpfCnpj && <p className="error-msg">{errors.cpfCnpj.message}</p>}
          </div>
          <div>
            <label className="label">E-mail</label>
            <input {...register('email')} type="email" className={`input ${errors.email ? 'input-error' : ''}`} placeholder="joao@email.com" />
            {errors.email && <p className="error-msg">{errors.email.message}</p>}
          </div>
          <div>
            <label className="label">Status</label>
            <select {...register('status')} className="input">
              <option value="ATIVO">Ativo</option>
              <option value="INATIVO">Inativo</option>
            </select>
          </div>
          <div className="flex gap-3 pt-2">
            <button type="button" onClick={() => setModalOpen(false)} className="btn-secondary flex-1" disabled={saving}>
              Cancelar
            </button>
            <button type="submit" className="btn-primary flex-1" disabled={saving}>
              {saving ? 'Salvando...' : editing ? 'Salvar alterações' : 'Cadastrar'}
            </button>
          </div>
        </form>
      </Modal>

      {/* Confirm delete */}
      <ConfirmDialog
        open={!!deleteTarget}
        onClose={() => setDeleteTarget(null)}
        onConfirm={handleDelete}
        message={`Deseja remover o cliente "${deleteTarget?.nome}"? Esta ação não pode ser desfeita.`}
        loading={deleting}
      />
    </div>
  );
}
