import { NavLink } from 'react-router-dom';
import { LayoutDashboard, Users, Car, Wrench, Package, ClipboardList, Cog } from 'lucide-react';

const links = [
  { to: '/', icon: LayoutDashboard, label: 'Dashboard', end: true },
  { to: '/clientes', icon: Users, label: 'Clientes' },
  { to: '/veiculos', icon: Car, label: 'Veículos' },
  { to: '/servicos', icon: Wrench, label: 'Serviços' },
  { to: '/pecas', icon: Package, label: 'Peças' },
  { to: '/ordens', icon: ClipboardList, label: 'Ordens de Serviço' },
];

export default function Sidebar() {
  return (
    <aside className="w-60 flex-shrink-0 bg-bg-surface border-r border-bg-border flex flex-col">
      <div className="h-16 flex items-center gap-3 px-5 border-b border-bg-border flex-shrink-0">
        <div className="w-8 h-8 bg-brand rounded-lg flex items-center justify-center shadow-lg shadow-brand/30">
          <Cog className="w-4 h-4 text-white" />
        </div>
        <div>
          <p className="text-sm font-bold text-text-primary leading-none">OficinaTech</p>
          <p className="text-xs text-text-muted mt-0.5">Gestão de Oficina</p>
        </div>
      </div>

      <nav className="flex-1 p-3 space-y-0.5 overflow-y-auto">
        <p className="section-title px-3 py-2 mt-2 mb-1">Navegação</p>
        {links.map(({ to, icon: Icon, label, end }) => (
          <NavLink
            key={to}
            to={to}
            end={end}
            className={({ isActive }) => `sidebar-link ${isActive ? 'active' : ''}`}
          >
            <Icon className="w-4 h-4 flex-shrink-0" />
            <span>{label}</span>
          </NavLink>
        ))}
      </nav>

      <div className="p-4 border-t border-bg-border">
        <div className="flex items-center gap-3 px-2 py-2">
          <div className="w-7 h-7 rounded-full bg-brand/20 flex items-center justify-center text-xs font-bold text-brand flex-shrink-0">
            A
          </div>
          <div className="min-w-0">
            <p className="text-xs font-medium text-text-primary truncate">Administrador</p>
            <p className="text-xs text-text-muted">admin</p>
          </div>
        </div>
      </div>
    </aside>
  );
}
