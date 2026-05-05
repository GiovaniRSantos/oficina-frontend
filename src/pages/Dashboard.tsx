import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { Users, Car, Wrench, Package, ClipboardList, TrendingUp, AlertCircle } from 'lucide-react';
import { clientesApi } from '../api/clientes';
import { veiculosApi } from '../api/veiculos';
import { servicosApi } from '../api/servicos';
import { pecasApi } from '../api/pecas';
import { ordensApi } from '../api/ordens';
import { formatCurrency, formatDate } from '../utils/formatters';
import StatusBadge from '../components/StatusBadge';
import type { OrdemServico } from '../types';

interface Stats {
  clientes: number;
  veiculos: number;
  servicos: number;
  pecas: number;
  ordens: number;
  faturamento: number;
}

export default function DashboardPage() {
  const [stats, setStats] = useState<Stats | null>(null);
  const [recentOrdens, setRecentOrdens] = useState<OrdemServico[]>([]);
  const [lowStock, setLowStock] = useState<Array<{ id: string; nome: string; estoque: number }>>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    async function load() {
      try {
        const [c, v, s, p, o] = await Promise.all([
          clientesApi.list(1, 1),
          veiculosApi.list(1, 1),
          servicosApi.list(1, 1),
          pecasApi.list(1, 100),
          ordensApi.list(1, 20),
        ]);
        setStats({
          clientes: c.total,
          veiculos: v.total,
          servicos: s.total,
          pecas: p.total,
          ordens: o.total,
          faturamento: o.data
            .filter((ord) => ord.status === 'CONCLUIDO')
            .reduce((acc, ord) => acc + ord.total, 0),
        });
        setRecentOrdens(o.data.slice(0, 5));
        setLowStock(p.data.filter((peca) => peca.estoque <= 3).map(({ id, nome, estoque }) => ({ id, nome, estoque })));
      } finally {
        setLoading(false);
      }
    }
    load();
  }, []);

  if (loading) {
    return (
      <div className="flex items-center justify-center py-32">
        <span className="w-8 h-8 border-2 border-bg-border border-t-brand rounded-full animate-spin" />
      </div>
    );
  }

  const statCards = [
    { label: 'Clientes', value: stats?.clientes ?? 0, icon: Users, color: 'text-blue-400', bg: 'bg-blue-500/10', to: '/clientes' },
    { label: 'Veículos', value: stats?.veiculos ?? 0, icon: Car, color: 'text-emerald-400', bg: 'bg-emerald-500/10', to: '/veiculos' },
    { label: 'Serviços', value: stats?.servicos ?? 0, icon: Wrench, color: 'text-purple-400', bg: 'bg-purple-500/10', to: '/servicos' },
    { label: 'Peças', value: stats?.pecas ?? 0, icon: Package, color: 'text-amber-400', bg: 'bg-amber-500/10', to: '/pecas' },
    { label: 'Ordens', value: stats?.ordens ?? 0, icon: ClipboardList, color: 'text-brand', bg: 'bg-brand/10', to: '/ordens' },
    { label: 'Faturamento (concluídos)', value: formatCurrency(stats?.faturamento ?? 0), icon: TrendingUp, color: 'text-green-400', bg: 'bg-green-500/10', to: '/ordens' },
  ];

  return (
    <div className="space-y-6 animate-fade-in">
      {/* Stat cards */}
      <div className="grid grid-cols-2 lg:grid-cols-3 gap-4">
        {statCards.map(({ label, value, icon: Icon, color, bg, to }) => (
          <Link key={label} to={to} className="card p-5 flex items-center gap-4 hover:border-bg-hover transition-colors group">
            <div className={`w-12 h-12 rounded-xl flex items-center justify-center flex-shrink-0 ${bg}`}>
              <Icon className={`w-6 h-6 ${color}`} />
            </div>
            <div className="min-w-0">
              <p className="text-xl font-bold text-text-primary group-hover:text-brand transition-colors truncate">
                {value}
              </p>
              <p className="text-xs text-text-muted mt-0.5">{label}</p>
            </div>
          </Link>
        ))}
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Recent orders */}
        <div className="card lg:col-span-2">
          <div className="px-5 py-4 border-b border-bg-border flex items-center justify-between">
            <h2 className="text-sm font-semibold text-text-primary">Ordens Recentes</h2>
            <Link to="/ordens" className="text-xs text-brand hover:text-brand-light transition-colors">
              Ver todas →
            </Link>
          </div>
          {recentOrdens.length === 0 ? (
            <div className="py-12 text-center text-xs text-text-muted">Nenhuma ordem cadastrada</div>
          ) : (
            <div className="divide-y divide-bg-border/50">
              {recentOrdens.map((o) => (
                <div key={o.id} className="px-5 py-3 flex items-center justify-between gap-4 hover:bg-bg-hover transition-colors">
                  <div className="min-w-0 flex-1">
                    <p className="text-sm font-medium text-text-primary truncate">
                      {o.cliente?.nome ?? '—'}
                    </p>
                    <p className="text-xs text-text-muted">
                      {o.veiculo ? `${o.veiculo.marca} ${o.veiculo.modelo} • ${o.veiculo.placa}` : '—'} • {formatDate(o.createdAt)}
                    </p>
                  </div>
                  <div className="flex items-center gap-3 flex-shrink-0">
                    <StatusBadge status={o.status} />
                    <span className="text-sm font-semibold text-text-primary">{formatCurrency(o.total)}</span>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>

        {/* Low stock alert */}
        <div className="card">
          <div className="px-5 py-4 border-b border-bg-border flex items-center gap-2">
            <AlertCircle className="w-4 h-4 text-amber-400" />
            <h2 className="text-sm font-semibold text-text-primary">Estoque Baixo</h2>
          </div>
          {lowStock.length === 0 ? (
            <div className="py-12 text-center text-xs text-text-muted">Estoque em dia ✓</div>
          ) : (
            <div className="divide-y divide-bg-border/50">
              {lowStock.map((p) => (
                <div key={p.id} className="px-5 py-3 flex items-center justify-between">
                  <p className="text-sm text-text-primary truncate flex-1">{p.nome}</p>
                  <span className={`text-xs font-bold ml-3 ${p.estoque === 0 ? 'text-red-400' : 'text-amber-400'}`}>
                    {p.estoque === 0 ? 'Sem estoque' : `${p.estoque} un.`}
                  </span>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
