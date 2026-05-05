import { useLocation } from 'react-router-dom';
import { LogOut } from 'lucide-react';
import { useAuth } from '../contexts/AuthContext';

const titles: Record<string, string> = {
  '/': 'Dashboard',
  '/clientes': 'Clientes',
  '/veiculos': 'Veículos',
  '/servicos': 'Serviços',
  '/pecas': 'Peças',
  '/ordens': 'Ordens de Serviço',
};

export default function Header() {
  const { logout } = useAuth();
  const { pathname } = useLocation();

  return (
    <header className="h-16 bg-bg-surface border-b border-bg-border flex items-center justify-between px-6 flex-shrink-0">
      <h1 className="page-title">{titles[pathname] ?? 'OficinaTech'}</h1>
      <div className="flex items-center gap-3">
        <button
          onClick={logout}
          className="btn-ghost btn-sm flex items-center gap-2 text-text-muted hover:text-red-400"
          title="Sair do sistema"
        >
          <LogOut className="w-4 h-4" />
          <span>Sair</span>
        </button>
      </div>
    </header>
  );
}
