import React, { useState, useMemo } from 'react';
import { 
  DndContext, 
  DragOverlay, 
  closestCorners, 
  KeyboardSensor, 
  PointerSensor, 
  useSensor, 
  useSensors,
  DragStartEvent,
  DragOverEvent,
  DragEndEvent,
  defaultDropAnimationSideEffects,
  useDraggable,
  useDroppable
} from '@dnd-kit/core';
import { 
  arrayMove, 
  SortableContext, 
  sortableKeyboardCoordinates, 
  verticalListSortingStrategy 
} from '@dnd-kit/sortable';
import { 
  Users, 
  Truck, 
  MapPin, 
  LayoutDashboard, 
  Settings, 
  Plus, 
  Search,
  ChevronRight,
  ChevronDown,
  UserPlus,
  AlertCircle,
  CheckCircle2,
  Clock,
  Menu,
  X
} from 'lucide-react';
import { format } from 'date-fns';
import { ptBR } from 'date-fns/locale';
import { Employee, Sector, Vehicle, Assignment, EmployeeStatus, EmployeeRole, DailyScale } from './types';
import { cn } from './lib/utils';

// --- Mock Data ---
const INITIAL_EMPLOYEES: Employee[] = [
  { id: '1', name: 'EDMILSON MACEDO PEREIRA', matricula: '1233', role: 'Coletor', status: 'Reserva' },
  { id: '2', name: 'CARLOS ROBERTO DA SILVA SANTANA', matricula: '1978', role: 'Coletor', status: 'Reserva' },
  { id: '3', name: 'COSME FERREIRA DA SILVA', matricula: '2959', role: 'Coletor', status: 'Reserva' },
  { id: '4', name: 'ELTON AUGUSTO PEREIRA', matricula: '5209', role: 'Coletor', status: 'Reserva' },
  { id: '5', name: 'JEOVANE DE SOUZA CARVALHO', matricula: '5395', role: 'Coletor', status: 'Reserva' },
  { id: '6', name: 'MOTORISTA TESTE 1', matricula: '558', role: 'Motorista', status: 'Reserva' },
  { id: '7', name: 'MOTORISTA TESTE 2', matricula: '10558', role: 'Motorista', status: 'Reserva' },
];

const INITIAL_SECTORS: Sector[] = [
  { id: 's1', name: 'Setor 1', type: 'COLETA 1', shift: '1', requiredCollectors: 3, requiredDrivers: 1 },
  { id: 's2', name: 'Setor 2', type: 'COLETA 1', shift: '1', requiredCollectors: 3, requiredDrivers: 1 },
  { id: 's3', name: 'Setor 3', type: 'COLETA 1', shift: '2', requiredCollectors: 3, requiredDrivers: 1 },
  { id: 's4', name: 'Setor 4', type: 'COLETA 1', shift: '2', requiredCollectors: 3, requiredDrivers: 1 },
];

const INITIAL_VEHICLES: Vehicle[] = [
  { id: 'v1', prefix: '1.1.9.03' },
  { id: 'v2', prefix: '1.1.9.02' },
  { id: 'v3', prefix: '1.1.6.32' },
  { id: 'v4', prefix: '1.1.6.27' },
];

// --- Components ---

const StatusBadge = ({ status }: { status: EmployeeStatus }) => {
  const colors: Record<EmployeeStatus, string> = {
    'Escalado': 'bg-green-100 text-green-800 border-green-200',
    'Falta': 'bg-red-100 text-red-800 border-red-200',
    'Declaração': 'bg-blue-100 text-blue-800 border-blue-200',
    'Atestado': 'bg-purple-100 text-purple-800 border-purple-200',
    'Suspenso': 'bg-orange-100 text-orange-800 border-orange-200',
    'Reserva': 'bg-gray-100 text-gray-800 border-gray-200',
    'SESMT': 'bg-yellow-100 text-yellow-800 border-yellow-200',
    'Férias': 'bg-teal-100 text-teal-800 border-teal-200',
    'Abandono': 'bg-black text-white border-gray-800',
    'Outros': 'bg-indigo-100 text-indigo-800 border-indigo-200',
    'INSS': 'bg-pink-100 text-pink-800 border-pink-200',
    'Inativo': 'bg-slate-200 text-slate-700 border-slate-300',
  };

  return (
    <span className={cn("px-2 py-0.5 rounded-full text-[10px] font-bold border uppercase tracking-wider whitespace-nowrap", colors[status])}>
      {status}
    </span>
  );
};

const StatusZone = ({ status, count, active, onClick }: { status: EmployeeStatus, count: number, active?: boolean, onClick?: () => void, key?: React.Key }) => {
  const { setNodeRef, isOver } = useDroppable({ id: `status-${status}` });
  return (
    <div 
      ref={setNodeRef}
      onClick={onClick}
      className={cn(
        "p-1.5 border border-dashed rounded-lg flex flex-col items-center justify-center gap-0.5 transition-all cursor-pointer",
        isOver ? "border-emerald-500 bg-emerald-50 shadow-inner" : "border-slate-200 bg-white hover:bg-slate-50",
        active && "border-emerald-600 bg-emerald-50 ring-1 ring-emerald-600"
      )}
    >
      <StatusBadge status={status} />
      <span className="text-[9px] font-black text-slate-400">{count}</span>
    </div>
  );
};

const DroppableContainer = ({ id, children, className }: { id: string, children: React.ReactNode, className?: string, key?: React.Key }) => {
  const { setNodeRef, isOver } = useDroppable({ id });
  return (
    <div ref={setNodeRef} className={cn(className, isOver && "ring-2 ring-emerald-500 ring-inset")}>
      {children}
    </div>
  );
};

const DraggableEmployee = ({ 
  employee, 
  isOverlay = false, 
  compact = false,
  onStatusChange
}: { 
  employee: Employee, 
  isOverlay?: boolean, 
  compact?: boolean,
  onStatusChange?: (id: string, status: EmployeeStatus) => void
}) => {
  const { attributes, listeners, setNodeRef, transform, isDragging } = useDraggable({
    id: employee.id,
  });

  const style = transform ? {
    transform: `translate3d(${transform.x}px, ${transform.y}px, 0)`,
    zIndex: 100,
  } : undefined;

  const [showStatusMenu, setShowStatusMenu] = useState(false);

  const statuses: EmployeeStatus[] = [
    'Escalado', 'Falta', 'Declaração', 'Atestado', 'Suspenso', 
    'Reserva', 'SESMT', 'Férias', 'Abandono', 'Outros', 'INSS', 'Inativo'
  ];

  if (compact) {
    return (
      <div 
        ref={setNodeRef}
        style={style}
        {...listeners}
        {...attributes}
        className={cn(
          "w-full h-full flex flex-col items-center justify-center p-0.5 rounded border transition-all cursor-grab active:cursor-grabbing",
          isDragging ? "opacity-30 scale-95" : "opacity-100",
          isOverlay && "opacity-80 shadow-lg border-emerald-500 z-50",
          employee.role === 'Motorista' ? "bg-blue-50 border-blue-200" : "bg-emerald-50 border-emerald-200"
        )}
      >
        <span className="text-[10px] font-black text-slate-900 leading-none tracking-tighter">
          {employee.matricula}
        </span>
        <span className="text-[7px] font-bold text-slate-500 uppercase truncate w-full text-center mt-0.5">
          {employee.name.split(' ')[0]}
        </span>
      </div>
    );
  }

  return (
    <div 
      ref={setNodeRef}
      style={style}
      {...listeners}
      {...attributes}
      className={cn(
        "relative flex items-center justify-between bg-white border rounded shadow-sm cursor-grab active:cursor-grabbing hover:border-emerald-400 transition-colors group",
        "p-1.5",
        isDragging && "opacity-30",
        isOverlay && "opacity-80 shadow-lg border-emerald-500 z-50"
      )}
    >
      <div className="flex flex-col overflow-hidden min-w-0 flex-1">
        <span className={cn("font-black text-slate-900 truncate leading-tight", compact ? "text-[11px]" : "text-xs")}>
          {employee.matricula}
        </span>
        <div className="flex items-center gap-1">
          <span className={cn("font-bold text-slate-500 truncate", compact ? "text-[8px]" : "text-[9px]")}>
            {employee.name}
          </span>
          <span className={cn(
            "font-black px-1 rounded uppercase tracking-tighter shrink-0", 
            compact ? "text-[6px]" : "text-[8px]",
            employee.role === 'Motorista' ? 'bg-blue-50 text-blue-700' : 'bg-orange-50 text-orange-700'
          )}>
            {compact ? employee.role[0] : employee.role}
          </span>
        </div>
      </div>
      
      <div className="flex items-center gap-0.5 ml-1">
        <div className="relative">
          <button 
            onClick={(e) => {
              e.stopPropagation();
              setShowStatusMenu(!showStatusMenu);
            }}
            className="hover:opacity-80 transition-opacity"
          >
            <StatusBadge status={employee.status} />
          </button>

          {showStatusMenu && (
            <div className="absolute right-0 top-full mt-1 z-50 bg-white border border-slate-200 rounded-lg shadow-xl p-1 grid grid-cols-2 gap-1 min-w-[200px]">
              {statuses.map(s => (
                <button
                  key={s}
                  onClick={(e) => {
                    e.stopPropagation();
                    onStatusChange?.(employee.id, s);
                    setShowStatusMenu(false);
                  }}
                  className={cn(
                    "px-2 py-1 text-[9px] font-bold rounded text-left hover:bg-slate-50",
                    employee.status === s ? "bg-slate-100 text-emerald-700" : "text-slate-600"
                  )}
                >
                  {s}
                </button>
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  );
};

export default function App() {
  const [employees, setEmployees] = useState<Employee[]>(INITIAL_EMPLOYEES);
  const [sectors, setSectors] = useState<Sector[]>(INITIAL_SECTORS);
  const [vehicles, setVehicles] = useState<Vehicle[]>(INITIAL_VEHICLES);
  const [targetReserve, setTargetReserve] = useState(10);
  const [assignments, setAssignments] = useState<Assignment[]>(
    INITIAL_SECTORS.map(s => ({
      sectorId: s.id,
      vehicleId: null,
      substituteVehicleId: null,
      driverId: null,
      collectorIds: []
    }))
  );
  
  const [activeTab, setActiveTab] = useState<'escala' | 'gestao' | 'resumo' | 'historico'>('escala');
  const [currentShift, setCurrentShift] = useState<'1' | '2'>('1');
  const [activeId, setActiveId] = useState<string | null>(null);
  const [searchTerm, setSearchTerm] = useState('');
  const [roleFilter, setRoleFilter] = useState<EmployeeRole | 'Todos'>('Todos');
  const [statusFilter, setStatusFilter] = useState<EmployeeStatus | 'Todos'>('Reserva');
  const [isMobileMenuOpen, setIsMobileMenuOpen] = useState(false);

  // Escala Operacional State
  const [scalesHistory, setScalesHistory] = useState<DailyScale[]>([]);
  const [isOpeningEscala, setIsOpeningEscala] = useState(false);
  const [escalaForm, setEscalaForm] = useState({ date: format(new Date(), 'yyyy-MM-dd'), shift: '1' as '1' | '2' });
  const [currentEscala, setCurrentEscala] = useState<{ date: string, shift: '1' | '2' } | null>(null);

  // CRUD State
  const [isAddingEmployee, setIsAddingEmployee] = useState(false);
  const [isAddingSector, setIsAddingSector] = useState(false);
  const [isAddingVehicle, setIsAddingVehicle] = useState(false);

  const [newEmployee, setNewEmployee] = useState({ name: '', matricula: '', role: 'Coletor' as EmployeeRole });
  const [newSector, setNewSector] = useState({ name: '', type: 'COLETA 1', shift: '1' as '1' | '2', requiredCollectors: 3, requiredDrivers: 1 });
  const [newVehicle, setNewVehicle] = useState({ prefix: '' });

  const sensors = useSensors(
    useSensor(PointerSensor, {
      activationConstraint: {
        distance: 8,
      },
    }),
    useSensor(KeyboardSensor, {
      coordinateGetter: sortableKeyboardCoordinates,
    })
  );

  const activeEmployee = useMemo(() => 
    employees.find(e => e.id === activeId), 
    [activeId, employees]
  );

  const filteredEmployees = useMemo(() => {
    // Only show employees that are NOT assigned to any sector AND NOT demitted
    const assignedIds = assignments.flatMap(a => [a.driverId, ...a.collectorIds].filter(Boolean));
    return employees.filter(e => 
      !e.isDemitted &&
      !assignedIds.includes(e.id) && 
      (statusFilter === 'Todos' || e.status === statusFilter) &&
      (roleFilter === 'Todos' || e.role === roleFilter) &&
      (e.name.toLowerCase().includes(searchTerm.toLowerCase()) || e.matricula.includes(searchTerm))
    );
  }, [employees, assignments, searchTerm, roleFilter, statusFilter]);

  const handleDragStart = (event: DragStartEvent) => {
    setActiveId(event.active.id as string);
  };

  const handleDragEnd = (event: DragEndEvent) => {
    const { active, over } = event;
    setActiveId(null);

    if (!over) return;

    const employeeId = active.id as string;
    const overId = over.id as string;

    // Logic to move employee to a sector or back to pool
    if (overId === 'pool') {
      // Remove from any assignment
      setAssignments(prev => prev.map(a => ({
        ...a,
        driverId: a.driverId === employeeId ? null : a.driverId,
        collectorIds: a.collectorIds.filter(id => id !== employeeId)
      })));
      // Update status to Reserva
      setEmployees(prev => prev.map(e => e.id === employeeId ? { ...e, status: 'Reserva' } : e));
      return;
    }

    // Check if dropped on a status zone
    if (overId.startsWith('status-')) {
      const newStatus = overId.replace('status-', '') as EmployeeStatus;
      handleStatusChange(employeeId, newStatus);
      return;
    }

    // Check if dropped on a sector slot
    if (overId.startsWith('sector-')) {
      const parts = overId.split('-');
      const sectorId = parts[1];
      const slotType = parts[2]; // 'driver' or 'col'
      const employee = employees.find(e => e.id === employeeId);
      if (!employee) return;

      setAssignments(prev => {
        // Remove from previous assignment
        const cleaned = prev.map(a => ({
          ...a,
          driverId: a.driverId === employeeId ? null : a.driverId,
          collectorIds: a.collectorIds.filter(id => id !== employeeId)
        }));

        // Add to new assignment
        return cleaned.map(a => {
          if (a.sectorId === sectorId) {
            if (slotType === 'driver' && employee.role === 'Motorista') {
              return { ...a, driverId: employeeId };
            } else if (slotType === 'col' && employee.role === 'Coletor') {
              const colIndex = parseInt(parts[3]);
              const newCollectors = [...a.collectorIds];
              
              // If dropping on a specific slot that already has someone, we could swap or just append
              // For now, let's keep it simple: if the slot is empty or we're just adding
              if (!newCollectors.includes(employeeId)) {
                if (newCollectors.length < 4) {
                  newCollectors.push(employeeId);
                }
              }
              return { ...a, collectorIds: newCollectors };
            }
          }
          return a;
        });
      });

      // Update status to Escalado
      setEmployees(prev => prev.map(e => e.id === employeeId ? { ...e, status: 'Escalado' } : e));
    }
  };

  const handleStatusChange = (employeeId: string, newStatus: EmployeeStatus) => {
    setEmployees(prev => prev.map(e => e.id === employeeId ? { ...e, status: newStatus } : e));
    // If status is not Escalado or Reserva, remove from assignments
    if (newStatus !== 'Escalado' && newStatus !== 'Reserva') {
      setAssignments(prev => prev.map(a => ({
        ...a,
        driverId: a.driverId === employeeId ? null : a.driverId,
        collectorIds: a.collectorIds.filter(id => id !== employeeId)
      })));
    }
  };

  const toggleDemission = (id: string) => {
    setEmployees(prev => prev.map(e => e.id === id ? { ...e, isDemitted: !e.isDemitted } : e));
  };

  const addEmployee = () => {
    if (!newEmployee.name || !newEmployee.matricula) return;
    const id = Math.random().toString(36).substr(2, 9);
    setEmployees(prev => [...prev, { ...newEmployee, id, status: 'Reserva', isDemitted: false }]);
    setNewEmployee({ name: '', matricula: '', role: 'Coletor' });
    setIsAddingEmployee(false);
  };

  const addSector = () => {
    if (!newSector.name) return;
    const id = 's' + Math.random().toString(36).substr(2, 5);
    setSectors(prev => [...prev, { ...newSector, id }]);
    setAssignments(prev => [...prev, { sectorId: id, vehicleId: null, substituteVehicleId: null, driverId: null, collectorIds: [] }]);
    setNewSector({ name: '', type: 'COLETA 1', shift: '1', requiredCollectors: 3, requiredDrivers: 1 });
    setIsAddingSector(false);
  };

  const addVehicle = () => {
    if (!newVehicle.prefix) return;
    const id = 'v' + Math.random().toString(36).substr(2, 5);
    setVehicles(prev => [...prev, { ...newVehicle, id }]);
    setNewVehicle({ prefix: '' });
    setIsAddingVehicle(false);
  };

  const deleteEmployee = (id: string) => {
    setEmployees(prev => prev.filter(e => e.id !== id));
    setAssignments(prev => prev.map(a => ({
      ...a,
      driverId: a.driverId === id ? null : a.driverId,
      collectorIds: a.collectorIds.filter(cid => cid !== id)
    })));
  };

  const deleteSector = (id: string) => {
    setSectors(prev => prev.filter(s => s.id !== id));
    setAssignments(prev => prev.filter(a => a.sectorId !== id));
  };

  const deleteVehicle = (id: string) => {
    setVehicles(prev => prev.filter(v => v.id !== id));
  };

  const stats = useMemo(() => {
    const counts: Record<EmployeeStatus, number> = {
      'Escalado': 0, 'Falta': 0, 'Declaração': 0, 'Atestado': 0, 'Suspenso': 0,
      'Reserva': 0, 'SESMT': 0, 'Férias': 0, 'Abandono': 0, 'Outros': 0, 'INSS': 0, 'Inativo': 0
    };
    employees.forEach(e => counts[e.status]++);
    
    const totalAtivos = counts['Escalado'] + counts['Falta'] + counts['Declaração'] + counts['Atestado'] + counts['Suspenso'] + counts['Reserva'] + counts['SESMT'];
    const totalInativos = counts['Férias'] + counts['Abandono'] + counts['Outros'] + counts['INSS'] + counts['Inativo'];
    
    const motoristas = employees.filter(e => e.role === 'Motorista');
    const coletores = employees.filter(e => e.role === 'Coletor');

    return { counts, totalAtivos, totalInativos, motoristas: motoristas.length, coletores: coletores.length };
  }, [employees]);

  const handleOpenEscala = () => {
    // 1. Save current state to history if there's a current Escala
    if (currentEscala && assignments.length > 0) {
      const newScale: DailyScale = {
        id: Math.random().toString(36).substr(2, 9),
        date: currentEscala.date,
        shift: currentEscala.shift,
        assignments: [...assignments],
        createdAt: new Date().toISOString()
      };
      setScalesHistory(prev => [newScale, ...prev]);
    }

    // 2. Set new Escala
    setCurrentEscala({ date: escalaForm.date, shift: escalaForm.shift });
    setCurrentShift(escalaForm.shift);
    setIsOpeningEscala(false);

    // 3. Reset assignments
    setAssignments(sectors.map(s => ({
      sectorId: s.id,
      vehicleId: null,
      substituteVehicleId: null,
      driverId: null,
      collectorIds: []
    })));

    // 4. Reset employees: Active ones (Escalado, Reserva) go to Reserva.
    // Others (Falta, Atestado, Inativo, etc.) stay as they are.
    setEmployees(prev => prev.map(e => {
      if (e.status === 'Escalado') {
        return { ...e, status: 'Reserva' };
      }
      return e;
    }));
  };

  const handlePrint = () => {
    window.print();
  };

  return (
    <div className="min-h-screen bg-slate-50 font-sans text-slate-900 flex flex-col">
      {/* Header */}
      <header className="bg-white border-b border-slate-200 sticky top-0 z-30 shadow-sm no-print">
        <div className="max-w-7xl mx-auto px-4 h-16 flex items-center justify-between">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 bg-emerald-600 rounded-lg flex items-center justify-center text-white font-bold text-xl shadow-inner">
              S
            </div>
            <div>
              <h1 className="text-lg font-bold leading-tight tracking-tight">SOLURB</h1>
              <p className="text-[10px] text-slate-500 font-medium uppercase tracking-widest">Escala de Coleta</p>
            </div>
          </div>

          {/* Desktop Nav */}
          <nav className="hidden md:flex items-center gap-1">
            <button 
              onClick={() => setActiveTab('escala')}
              className={cn(
                "px-4 py-2 rounded-md text-sm font-medium transition-all flex items-center gap-2",
                activeTab === 'escala' ? "bg-slate-100 text-emerald-700 shadow-sm" : "text-slate-600 hover:bg-slate-50"
              )}
            >
              <Users size={18} /> Escala
            </button>
            <button 
              onClick={() => setActiveTab('resumo')}
              className={cn(
                "px-4 py-2 rounded-md text-sm font-medium transition-all flex items-center gap-2",
                activeTab === 'resumo' ? "bg-slate-100 text-emerald-700 shadow-sm" : "text-slate-600 hover:bg-slate-50"
              )}
            >
              <LayoutDashboard size={18} /> Resumo
            </button>
            <button 
              onClick={() => setActiveTab('gestao')}
              className={cn(
                "px-4 py-2 rounded-md text-sm font-medium transition-all flex items-center gap-2",
                activeTab === 'gestao' ? "bg-slate-100 text-emerald-700 shadow-sm" : "text-slate-600 hover:bg-slate-50"
              )}
            >
              <Settings size={18} /> Gestão
            </button>
            <button 
              onClick={() => setActiveTab('historico')}
              className={cn(
                "px-4 py-2 rounded-md text-sm font-medium transition-all flex items-center gap-2",
                activeTab === 'historico' ? "bg-slate-100 text-emerald-700 shadow-sm" : "text-slate-600 hover:bg-slate-50"
              )}
            >
              <Clock size={18} /> Histórico
            </button>
          </nav>

          <div className="flex items-center gap-4">
            <button 
              onClick={() => setIsOpeningEscala(true)}
              className="bg-emerald-600 text-white px-3 py-1.5 rounded-lg text-xs font-bold flex items-center gap-2 hover:bg-emerald-700 transition-colors shadow-sm"
            >
              <Plus size={14} /> Abrir Escala Operacional
            </button>
            <div className="hidden sm:flex flex-col items-end">
              <span className="text-xs font-bold">
                {currentEscala 
                  ? format(new Date(currentEscala.date + 'T12:00:00'), "dd 'de' MMMM, yyyy", { locale: ptBR })
                  : format(new Date(), "dd 'de' MMMM, yyyy", { locale: ptBR })
                }
              </span>
              <span className="text-[10px] text-slate-500 uppercase font-bold tracking-tighter">
                {currentEscala ? `Turno ${currentEscala.shift}` : 'Selecione uma Escala'}
              </span>
            </div>
            <button 
              onClick={() => setIsMobileMenuOpen(!isMobileMenuOpen)}
              className="md:hidden p-2 text-slate-600 hover:bg-slate-100 rounded-lg"
            >
              {isMobileMenuOpen ? <X size={24} /> : <Menu size={24} />}
            </button>
          </div>
        </div>
      </header>

      {/* Mobile Menu */}
      {isMobileMenuOpen && (
        <div className="md:hidden bg-white border-b border-slate-200 p-4 space-y-2 animate-in slide-in-from-top duration-200">
          <button 
            onClick={() => { setActiveTab('escala'); setIsMobileMenuOpen(false); }}
            className={cn("w-full px-4 py-3 rounded-lg text-left font-bold flex items-center gap-3", activeTab === 'escala' ? "bg-emerald-50 text-emerald-700" : "text-slate-600")}
          >
            <Users size={20} /> Escala Diária
          </button>
          <button 
            onClick={() => { setActiveTab('resumo'); setIsMobileMenuOpen(false); }}
            className={cn("w-full px-4 py-3 rounded-lg text-left font-bold flex items-center gap-3", activeTab === 'resumo' ? "bg-emerald-50 text-emerald-700" : "text-slate-600")}
          >
            <LayoutDashboard size={20} /> Resumo Geral
          </button>
          <button 
            onClick={() => { setActiveTab('gestao'); setIsMobileMenuOpen(false); }}
            className={cn("w-full px-4 py-3 rounded-lg text-left font-bold flex items-center gap-3", activeTab === 'gestao' ? "bg-emerald-50 text-emerald-700" : "text-slate-600")}
          >
            <Settings size={20} /> Configurações
          </button>
        </div>
      )}

      {/* Main Content */}
      <main className="flex-1 overflow-hidden flex flex-col md:flex-row">
        {activeTab === 'historico' && (
          <div className="flex-1 overflow-y-auto p-4 md:p-8">
            <div className="max-w-4xl mx-auto space-y-6">
              <div className="flex items-center justify-between">
                <h2 className="text-2xl font-black tracking-tight text-slate-800 uppercase italic">Histórico de Escalas</h2>
                <div className="bg-white px-3 py-1.5 rounded-lg border border-slate-200 text-xs font-bold text-slate-500 shadow-sm">
                  Total: {scalesHistory.length} Escalas
                </div>
              </div>

              {scalesHistory.length === 0 ? (
                <div className="bg-white border border-slate-200 rounded-2xl p-12 text-center space-y-4 shadow-sm">
                  <div className="w-16 h-16 bg-slate-50 rounded-full flex items-center justify-center mx-auto">
                    <Clock size={32} className="text-slate-300" />
                  </div>
                  <div>
                    <h3 className="font-bold text-slate-700">Nenhuma escala salva</h3>
                    <p className="text-sm text-slate-500">As escalas aparecerão aqui após você "Abrir uma nova Escala Operacional"</p>
                  </div>
                </div>
              ) : (
                <div className="grid grid-cols-1 gap-4">
                  {scalesHistory.map(scale => (
                    <div key={scale.id} className="bg-white border border-slate-200 rounded-xl p-4 shadow-sm hover:shadow-md transition-all group">
                      <div className="flex items-center justify-between">
                        <div className="flex items-center gap-4">
                          <div className="w-12 h-12 bg-emerald-50 rounded-lg flex flex-col items-center justify-center text-emerald-700 border border-emerald-100">
                            <span className="text-[10px] font-black uppercase leading-none">Turno</span>
                            <span className="text-xl font-black leading-none">{scale.shift}</span>
                          </div>
                          <div>
                            <h4 className="font-black text-slate-800 uppercase italic">
                              {format(new Date(scale.date + 'T12:00:00'), "dd 'de' MMMM, yyyy", { locale: ptBR })}
                            </h4>
                            <p className="text-[10px] text-slate-400 font-bold uppercase tracking-widest">
                              Criada em: {format(new Date(scale.createdAt), "dd/MM/yyyy HH:mm")}
                            </p>
                          </div>
                        </div>
                        <div className="flex items-center gap-2">
                          <button 
                            onClick={() => {
                              // Logic to "View" or "Reopen" could go here
                              alert('Funcionalidade de visualização detalhada em desenvolvimento.');
                            }}
                            className="px-3 py-1.5 bg-slate-100 text-slate-600 rounded-lg text-xs font-bold hover:bg-slate-200 transition-colors"
                          >
                            Visualizar
                          </button>
                          <button 
                            onClick={() => {
                              // Simple print for now
                              window.print();
                            }}
                            className="p-2 text-slate-400 hover:text-emerald-600 transition-colors"
                          >
                            <Plus size={18} className="rotate-45" /> {/* Using Plus as a placeholder for print or more actions */}
                          </button>
                        </div>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>
          </div>
        )}

        {activeTab === 'escala' && (
          <DndContext 
            sensors={sensors}
            collisionDetection={closestCorners}
            onDragStart={handleDragStart}
            onDragEnd={handleDragEnd}
          >
            {/* Left Sidebar: Employee Pool - Now more compact */}
            <aside className="w-full md:w-72 bg-white border-r border-slate-200 flex flex-col h-[45vh] md:h-auto no-print">
              <div className="p-3 border-b border-slate-100 space-y-3">
                <div className="flex items-center justify-between">
                  <h2 className="font-bold text-xs flex items-center gap-2 text-slate-700">
                    <UserPlus size={14} className="text-emerald-600" /> 
                    Pool
                  </h2>
                  <span className="bg-slate-100 text-slate-600 text-[9px] font-bold px-1.5 py-0.5 rounded-full">
                    {filteredEmployees.length}
                  </span>
                </div>
                
                <div className="space-y-2">
                  <div className="relative">
                    <Search className="absolute left-2.5 top-1/2 -translate-y-1/2 text-slate-400" size={12} />
                    <input 
                      type="text" 
                      placeholder="Filtrar..."
                      className="w-full pl-8 pr-3 py-1.5 bg-slate-50 border border-slate-200 rounded-lg text-[11px] focus:ring-2 focus:ring-emerald-500 outline-none"
                      value={searchTerm}
                      onChange={(e) => setSearchTerm(e.target.value)}
                    />
                  </div>
                  
                  <div className="flex gap-1">
                    {['Todos', 'Motorista', 'Coletor'].map((role) => (
                      <button
                        key={role}
                        onClick={() => setRoleFilter(role as any)}
                        className={cn(
                          "flex-1 py-1 rounded text-[9px] font-bold border transition-all",
                          roleFilter === role 
                            ? "bg-emerald-600 border-emerald-600 text-white shadow-sm" 
                            : "bg-white border-slate-200 text-slate-500 hover:bg-slate-50"
                        )}
                      >
                        {role}
                      </button>
                    ))}
                  </div>
                </div>
              </div>

              <DroppableContainer id="pool" className="flex-1 overflow-y-auto p-2 space-y-1 bg-slate-50/30">
                {filteredEmployees.length === 0 ? (
                  <div className="flex flex-col items-center justify-center py-8 text-slate-400 text-center px-2">
                    <Users size={24} className="mb-1 opacity-20" />
                    <p className="text-[10px] font-medium">Vazio</p>
                  </div>
                ) : (
                  filteredEmployees.map(emp => (
                    <div key={emp.id}>
                      <DraggableEmployee 
                        employee={emp} 
                        compact={true} 
                        onStatusChange={handleStatusChange}
                      />
                    </div>
                  ))
                )}
              </DroppableContainer>

              {/* Status Zones */}
              <div className="p-2 border-t border-slate-100 bg-slate-50/50 space-y-4">
                {/* Ativos Section */}
                <div>
                  <div className="flex items-center justify-between mb-2 px-1">
                    <p className="text-[9px] font-black text-emerald-600 uppercase flex items-center gap-1">
                      <CheckCircle2 size={10} /> Ativos
                    </p>
                    <span className="text-[9px] font-black text-slate-400">{stats.totalAtivos}</span>
                  </div>
                  <div className="grid grid-cols-2 gap-1.5">
                    <StatusZone 
                      status="Escalado" 
                      count={stats.counts['Escalado']} 
                      active={statusFilter === 'Escalado'}
                      onClick={() => setStatusFilter(statusFilter === 'Escalado' ? 'Reserva' : 'Escalado')}
                    />
                    <StatusZone 
                      status="Falta" 
                      count={stats.counts['Falta']} 
                      active={statusFilter === 'Falta'}
                      onClick={() => setStatusFilter(statusFilter === 'Falta' ? 'Reserva' : 'Falta')}
                    />
                    <StatusZone 
                      status="Declaração" 
                      count={stats.counts['Declaração']} 
                      active={statusFilter === 'Declaração'}
                      onClick={() => setStatusFilter(statusFilter === 'Declaração' ? 'Reserva' : 'Declaração')}
                    />
                    <StatusZone 
                      status="Atestado" 
                      count={stats.counts['Atestado']} 
                      active={statusFilter === 'Atestado'}
                      onClick={() => setStatusFilter(statusFilter === 'Atestado' ? 'Reserva' : 'Atestado')}
                    />
                    <StatusZone 
                      status="Suspenso" 
                      count={stats.counts['Suspenso']} 
                      active={statusFilter === 'Suspenso'}
                      onClick={() => setStatusFilter(statusFilter === 'Suspenso' ? 'Reserva' : 'Suspenso')}
                    />
                    <StatusZone 
                      status="Reserva" 
                      count={stats.counts['Reserva']} 
                      active={statusFilter === 'Reserva'}
                      onClick={() => setStatusFilter('Reserva')}
                    />
                    <StatusZone 
                      status="SESMT" 
                      count={stats.counts['SESMT']} 
                      active={statusFilter === 'SESMT'}
                      onClick={() => setStatusFilter(statusFilter === 'SESMT' ? 'Reserva' : 'SESMT')}
                    />
                  </div>
                </div>

                {/* Inativos Section */}
                <div>
                  <div className="flex items-center justify-between mb-2 px-1">
                    <p className="text-[9px] font-black text-slate-600 uppercase flex items-center gap-1">
                      <AlertCircle size={10} /> Inativos
                    </p>
                    <span className="text-[9px] font-black text-slate-400">{stats.totalInativos}</span>
                  </div>
                  <div className="grid grid-cols-2 gap-1.5">
                    <StatusZone 
                      status="Férias" 
                      count={stats.counts['Férias']} 
                      active={statusFilter === 'Férias'}
                      onClick={() => setStatusFilter(statusFilter === 'Férias' ? 'Reserva' : 'Férias')}
                    />
                    <StatusZone 
                      status="Abandono" 
                      count={stats.counts['Abandono']} 
                      active={statusFilter === 'Abandono'}
                      onClick={() => setStatusFilter(statusFilter === 'Abandono' ? 'Reserva' : 'Abandono')}
                    />
                    <StatusZone 
                      status="Outros" 
                      count={stats.counts['Outros']} 
                      active={statusFilter === 'Outros'}
                      onClick={() => setStatusFilter(statusFilter === 'Outros' ? 'Reserva' : 'Outros')}
                    />
                    <StatusZone 
                      status="INSS" 
                      count={stats.counts['INSS']} 
                      active={statusFilter === 'INSS'}
                      onClick={() => setStatusFilter(statusFilter === 'INSS' ? 'Reserva' : 'INSS')}
                    />
                    <StatusZone 
                      status="Inativo" 
                      count={stats.counts['Inativo']} 
                      active={statusFilter === 'Inativo'}
                      onClick={() => setStatusFilter(statusFilter === 'Inativo' ? 'Reserva' : 'Inativo')}
                    />
                  </div>
                </div>
              </div>
            </aside>

            {/* Center: Scale Board - Now taking more space */}
            <section className="flex-1 overflow-y-auto p-3 md:p-5 bg-slate-100/50">
              <div className="max-w-6xl mx-auto space-y-5">
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 no-print">
                  <div className="flex items-center gap-4">
                    <h2 className="text-lg font-black tracking-tight flex items-center gap-2">
                      <MapPin className="text-emerald-600" size={20} /> ESCALA DIÁRIA
                    </h2>
                    <div className="flex bg-white border border-slate-200 rounded-lg p-0.5 shadow-sm">
                      <button 
                        onClick={() => setCurrentShift('1')}
                        className={cn(
                          "px-3 py-1 rounded text-[10px] font-black transition-all",
                          currentShift === '1' ? "bg-emerald-600 text-white" : "text-slate-500 hover:bg-slate-50"
                        )}
                      >
                        1º HORÁRIO
                      </button>
                      <button 
                        onClick={() => setCurrentShift('2')}
                        className={cn(
                          "px-3 py-1 rounded text-[10px] font-black transition-all",
                          currentShift === '2' ? "bg-emerald-600 text-white" : "text-slate-500 hover:bg-slate-50"
                        )}
                      >
                        2º HORÁRIO
                      </button>
                    </div>
                  </div>
                  <div className="flex items-center gap-2">
                    <button 
                      onClick={handlePrint}
                      className="px-2.5 py-1.5 bg-white border border-slate-200 rounded-lg text-[10px] font-bold shadow-sm hover:bg-slate-50 flex items-center gap-2"
                    >
                      <Plus size={14} className="rotate-45" /> Imprimir
                    </button>
                    <button 
                      onClick={() => setAssignments(prev => prev.map(a => ({ ...a, driverId: null, collectorIds: [] })))}
                      className="px-2.5 py-1.5 bg-white border border-slate-200 rounded-lg text-[10px] font-bold shadow-sm hover:bg-slate-50"
                    >
                      Limpar
                    </button>
                    <button className="px-2.5 py-1.5 bg-emerald-600 text-white rounded-lg text-[10px] font-bold shadow-md hover:bg-emerald-700">
                      Salvar
                    </button>
                  </div>
                </div>

                {/* Print Header */}
                <div className="hidden print-only mb-6 text-center border-b-2 border-slate-900 pb-4">
                  <h1 className="text-2xl font-black uppercase italic tracking-tighter">SOLURB - ESCALA DE COLETA</h1>
                  <div className="flex justify-center gap-8 mt-2 font-bold uppercase text-xs">
                    <span>DATA: {currentEscala ? format(new Date(currentEscala.date + 'T12:00:00'), "dd/MM/yyyy") : format(new Date(), "dd/MM/yyyy")}</span>
                    <span>TURNO: {currentEscala ? currentEscala.shift : currentShift}º HORÁRIO</span>
                  </div>
                </div>

                {/* Grid of Sectors - Table Format */}
                <div className="bg-white border border-slate-200 rounded-xl shadow-sm overflow-hidden overflow-x-auto">
                  <div className="min-w-[1000px]">
                    {/* Table Header */}
                    <div className="grid grid-cols-[60px_120px_120px_1fr] bg-slate-100 text-slate-800 text-[10px] font-black uppercase tracking-wider text-center border-b border-slate-300">
                      <div className="py-3 border-r border-slate-300 flex items-center justify-center">Nº SETOR</div>
                      <div className="grid grid-cols-2 border-r border-slate-300 bg-slate-200/50">
                        <div className="col-span-2 border-b border-slate-300 py-1">Nº VEÍCULO</div>
                        <div className="py-1 border-r border-slate-300">ESCALA</div>
                        <div className="py-1">SUBST.</div>
                      </div>
                      <div className="grid grid-cols-5 border-r border-slate-300 bg-slate-200/50">
                        <div className="col-span-5 border-b border-slate-300 py-1">MATRÍCULA COLABORADOR</div>
                        <div className="py-1 border-r border-slate-300">MOT.</div>
                        <div className="py-1 border-r border-slate-300">COL. 1</div>
                        <div className="py-1 border-r border-slate-300">COL. 2</div>
                        <div className="py-1 border-r border-slate-300">COL. 3</div>
                        <div className="py-1">COL. 4</div>
                      </div>
                      <div className="py-3 flex items-center justify-center">STATUS</div>
                    </div>

                    {/* Table Rows */}
                    <div className="divide-y divide-slate-200">
                      {sectors.filter(s => s.shift === currentShift).map(sector => {
                        const assignment = assignments.find(a => a.sectorId === sector.id);
                        const driver = employees.find(e => e.id === assignment?.driverId);
                        const collectors = (assignment?.collectorIds || []).map(id => employees.find(e => e.id === id)).filter(Boolean) as Employee[];
                        
                        return (
                          <div key={sector.id} className="grid grid-cols-[60px_120px_120px_1fr] hover:bg-slate-50 transition-colors group">
                            {/* Sector Number */}
                            <div className="flex items-center justify-center font-black text-slate-800 border-r border-slate-100 bg-slate-50/30">
                              {sector.name.replace(/\D/g, '') || sector.name}
                            </div>

                            {/* Vehicles */}
                            <div className="grid grid-cols-2 border-r border-slate-100">
                              <div className="border-r border-slate-100 p-1 flex items-center justify-center">
                                <select 
                                  className="w-full text-[10px] font-mono font-black text-emerald-700 bg-transparent border-none outline-none cursor-pointer text-center"
                                  value={assignment?.vehicleId || ''}
                                  onChange={(e) => {
                                    const vId = e.target.value;
                                    setAssignments(prev => prev.map(a => a.sectorId === sector.id ? { ...a, vehicleId: vId || null } : a));
                                  }}
                                >
                                  <option value="">---</option>
                                  {vehicles.map(v => (
                                    <option key={v.id} value={v.id}>{v.prefix}</option>
                                  ))}
                                </select>
                              </div>
                              <div className="p-1 flex items-center justify-center">
                                <select 
                                  className="w-full text-[10px] font-mono font-black text-orange-600 bg-transparent border-none outline-none cursor-pointer text-center"
                                  value={assignment?.substituteVehicleId || ''}
                                  onChange={(e) => {
                                    const vId = e.target.value;
                                    setAssignments(prev => prev.map(a => a.sectorId === sector.id ? { ...a, substituteVehicleId: vId || null } : a));
                                  }}
                                >
                                  <option value="">---</option>
                                  {vehicles.map(v => (
                                    <option key={v.id} value={v.id}>{v.prefix}</option>
                                  ))}
                                </select>
                              </div>
                            </div>

                            {/* Employees Slots */}
                            <div className="grid grid-cols-5 border-r border-slate-100">
                              {/* Driver Slot */}
                              <DroppableContainer 
                                id={`sector-${sector.id}-driver`}
                                className="border-r border-slate-100 p-1 min-h-[44px] flex items-center justify-center"
                              >
                                {driver ? (
                                  <DraggableEmployee 
                                    employee={driver} 
                                    compact={true}
                                    onStatusChange={handleStatusChange}
                                  />
                                ) : (
                                  <div className="w-full h-full border border-dashed border-slate-200 rounded flex items-center justify-center bg-slate-50/50">
                                    <span className="text-[8px] font-bold text-slate-300 uppercase">MOT</span>
                                  </div>
                                )}
                              </DroppableContainer>

                              {/* Collector Slots 1-4 */}
                              {[0, 1, 2, 3].map(index => {
                                const collector = collectors[index];
                                return (
                                  <DroppableContainer 
                                    key={index}
                                    id={`sector-${sector.id}-col-${index}`}
                                    className={cn(
                                      "p-1 min-h-[44px] flex items-center justify-center",
                                      index < 3 ? "border-r border-slate-100" : ""
                                    )}
                                  >
                                    {collector ? (
                                      <DraggableEmployee 
                                        employee={collector} 
                                        compact={true}
                                        onStatusChange={handleStatusChange}
                                      />
                                    ) : (
                                      <div className="w-full h-full border border-dashed border-slate-200 rounded flex items-center justify-center bg-slate-50/50">
                                        <span className="text-[8px] font-bold text-slate-300 uppercase">COL {index + 1}</span>
                                      </div>
                                    )}
                                  </DroppableContainer>
                                );
                              })}
                            </div>

                            {/* Row Status / Actions */}
                            <div className="flex items-center justify-center gap-2 p-2">
                              <div className={cn(
                                "w-2 h-2 rounded-full",
                                (driver && collectors.length >= sector.requiredCollectors) ? "bg-emerald-500 shadow-[0_0_8px_rgba(16,185,129,0.5)]" : "bg-orange-400"
                              )} />
                              <span className="text-[9px] font-black text-slate-400 uppercase">
                                {collectors.length}/{sector.requiredCollectors}
                              </span>
                            </div>
                          </div>
                        );
                      })}
                    </div>
                  </div>
                </div>
              </div>
            </section>

            <DragOverlay dropAnimation={{
              sideEffects: defaultDropAnimationSideEffects({
                styles: {
                  active: {
                    opacity: '0.5',
                  },
                },
              }),
            }}>
              {activeEmployee ? (
                <DraggableEmployee 
                  employee={activeEmployee} 
                  isOverlay 
                  compact={filteredEmployees.some(e => e.id === activeId)}
                />
              ) : null}
            </DragOverlay>
          </DndContext>
        )}

        {activeTab === 'resumo' && (
          <div className="flex-1 overflow-y-auto p-4 md:p-8 bg-slate-50">
            <div className="max-w-6xl mx-auto space-y-8">
              <div className="flex items-center justify-between">
                <h2 className="text-2xl font-black tracking-tight">RESUMO DOS COLABORADORES</h2>
                <div className="flex items-center gap-2">
                  <div className="px-4 py-2 bg-white border border-slate-200 rounded-xl shadow-sm">
                    <span className="text-[10px] font-bold text-slate-400 uppercase block">Efetivo Total</span>
                    <span className="text-lg font-black">{employees.length}</span>
                  </div>
                </div>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
                {/* Ativos Card */}
                <div className="bg-white border border-slate-200 rounded-2xl shadow-sm overflow-hidden">
                  <div className="bg-emerald-600 p-4 text-white">
                    <h3 className="font-black text-sm uppercase tracking-widest flex items-center gap-2">
                      <CheckCircle2 size={18} /> Ativos
                    </h3>
                  </div>
                  <div className="p-4 space-y-3">
                    {[
                      { label: 'Escalados', count: stats.counts['Escalado'], color: 'text-emerald-600' },
                      { label: 'Faltas', count: stats.counts['Falta'], color: 'text-red-600' },
                      { label: 'Declaração', count: stats.counts['Declaração'], color: 'text-blue-600' },
                      { label: 'Atestado', count: stats.counts['Atestado'], color: 'text-purple-600' },
                      { label: 'Suspensos', count: stats.counts['Suspenso'], color: 'text-orange-600' },
                      { label: 'Reserva', count: stats.counts['Reserva'], color: 'text-slate-600' },
                      { label: 'SESMT', count: stats.counts['SESMT'], color: 'text-yellow-600' },
                    ].map(item => (
                      <div key={item.label} className="flex items-center justify-between py-1 border-b border-slate-50 last:border-0">
                        <span className="text-xs font-bold text-slate-500">{item.label}</span>
                        <span className={cn("text-sm font-black", item.color)}>{item.count}</span>
                      </div>
                    ))}
                    <div className="pt-2 mt-2 border-t-2 border-slate-100 flex items-center justify-between">
                      <span className="text-xs font-black text-slate-900">Total Ativo</span>
                      <span className="text-lg font-black text-emerald-700">{stats.totalAtivos}</span>
                    </div>
                  </div>
                </div>

                {/* Inativos Card */}
                <div className="bg-white border border-slate-200 rounded-2xl shadow-sm overflow-hidden">
                  <div className="bg-slate-900 p-4 text-white">
                    <h3 className="font-black text-sm uppercase tracking-widest flex items-center gap-2">
                      <AlertCircle size={18} /> Inativos
                    </h3>
                  </div>
                  <div className="p-4 space-y-3">
                    {[
                      { label: 'Férias', count: stats.counts['Férias'] },
                      { label: 'Abandono', count: stats.counts['Abandono'] },
                      { label: 'Outros', count: stats.counts['Outros'] },
                      { label: 'INSS', count: stats.counts['INSS'] },
                      { label: 'Inativo', count: stats.counts['Inativo'] },
                    ].map(item => (
                      <div key={item.label} className="flex items-center justify-between py-1 border-b border-slate-50 last:border-0">
                        <span className="text-xs font-bold text-slate-500">{item.label}</span>
                        <span className="text-sm font-black text-slate-900">{item.count}</span>
                      </div>
                    ))}
                    <div className="pt-2 mt-2 border-t-2 border-slate-100 flex items-center justify-between">
                      <span className="text-xs font-black text-slate-900">Total Inativo</span>
                      <span className="text-lg font-black text-slate-900">{stats.totalInativos}</span>
                    </div>
                  </div>
                </div>

                {/* Resumo do Dia Card */}
                <div className="bg-white border border-slate-200 rounded-2xl shadow-sm overflow-hidden">
                  <div className="bg-blue-600 p-4 text-white">
                    <h3 className="font-black text-sm uppercase tracking-widest flex items-center gap-2">
                      <Clock size={18} /> Resumo do Dia
                    </h3>
                  </div>
                  <div className="p-4 space-y-6">
                    <div className="grid grid-cols-2 gap-4">
                      <div className="p-4 bg-blue-50 rounded-xl border border-blue-100">
                        <span className="text-[10px] font-black text-blue-400 uppercase block mb-1">Motoristas</span>
                        <span className="text-2xl font-black text-blue-700">{stats.motoristas}</span>
                      </div>
                      <div className="p-4 bg-orange-50 rounded-xl border border-orange-100">
                        <span className="text-[10px] font-black text-orange-400 uppercase block mb-1">Coletores</span>
                        <span className="text-2xl font-black text-orange-700">{stats.coletores}</span>
                      </div>
                    </div>

                    <div className="p-4 bg-slate-900 rounded-xl text-white">
                      <div className="flex items-center justify-between mb-2">
                        <span className="text-[10px] font-bold uppercase tracking-widest opacity-60">Status da Escala</span>
                        <span className={cn(
                          "text-[9px] font-black px-2 py-0.5 rounded-full uppercase",
                          stats.counts['Reserva'] >= targetReserve ? "bg-emerald-500" : "bg-red-500"
                        )}>
                          {stats.counts['Reserva'] >= targetReserve ? "Otimizado" : "Déficit"}
                        </span>
                      </div>
                      <p className="text-xs font-medium leading-relaxed">
                        A escala possui <span className="text-emerald-400 font-bold">{stats.counts['Reserva']}</span> em reserva. 
                        A meta é <span className="text-blue-400 font-bold">{targetReserve}</span>.
                        {stats.counts['Reserva'] < targetReserve 
                          ? ` Faltam ${targetReserve - stats.counts['Reserva']} para a meta. Recomendado contratar.` 
                          : " Cobertura de reserva garantida."}
                      </p>
                    </div>
                  </div>
                </div>
              </div>
            </div>
          </div>
        )}

        {activeTab === 'gestao' && (
          <div className="flex-1 overflow-y-auto p-4 md:p-8 bg-slate-50">
            <div className="max-w-5xl mx-auto space-y-8">
              <div className="flex items-center justify-between">
                <h2 className="text-2xl font-black tracking-tight">GESTÃO DO SISTEMA</h2>
              </div>

              <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
                {/* Configurações Gerais */}
                <div className="lg:col-span-3 bg-white border border-slate-200 rounded-2xl shadow-sm p-6">
                  <h3 className="font-bold text-sm uppercase tracking-widest flex items-center gap-2 mb-4">
                    <Settings size={16} className="text-slate-600" /> Configurações de Escala
                  </h3>
                  <div className="flex items-center gap-6">
                    <div className="flex flex-col gap-1">
                      <label className="text-[10px] font-black text-slate-400 uppercase">Meta de Reserva Técnica</label>
                      <div className="flex items-center gap-2">
                        <input 
                          type="number" 
                          className="w-24 px-3 py-2 bg-slate-50 border border-slate-200 rounded-lg text-sm font-bold outline-none focus:ring-2 focus:ring-emerald-500"
                          value={targetReserve}
                          onChange={e => setTargetReserve(parseInt(e.target.value) || 0)}
                        />
                        <span className="text-xs text-slate-500">Colaboradores</span>
                      </div>
                    </div>
                  </div>
                </div>

                {/* Employees Management */}
                <div className="lg:col-span-2 space-y-6">
                  <div className="bg-white border border-slate-200 rounded-2xl shadow-sm overflow-hidden">
                    <div className="p-4 border-b border-slate-100 flex items-center justify-between bg-slate-50/50">
                      <h3 className="font-bold text-sm uppercase tracking-widest flex items-center gap-2">
                        <Users size={16} className="text-emerald-600" /> Colaboradores
                      </h3>
                      <button 
                        onClick={() => setIsAddingEmployee(true)}
                        className="p-1.5 bg-emerald-600 text-white rounded-lg hover:bg-emerald-700 transition-all"
                      >
                        <Plus size={16} />
                      </button>
                    </div>
                    
                    {isAddingEmployee && (
                      <div className="p-4 bg-emerald-50 border-b border-emerald-100 animate-in fade-in slide-in-from-top-2">
                        <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                          <input 
                            type="text" 
                            placeholder="Nome Completo"
                            className="px-3 py-2 bg-white border border-emerald-200 rounded-lg text-xs outline-none focus:ring-2 focus:ring-emerald-500"
                            value={newEmployee.name}
                            onChange={e => setNewEmployee({...newEmployee, name: e.target.value})}
                          />
                          <input 
                            type="text" 
                            placeholder="Matrícula"
                            className="px-3 py-2 bg-white border border-emerald-200 rounded-lg text-xs outline-none focus:ring-2 focus:ring-emerald-500"
                            value={newEmployee.matricula}
                            onChange={e => setNewEmployee({...newEmployee, matricula: e.target.value})}
                          />
                          <select 
                            className="px-3 py-2 bg-white border border-emerald-200 rounded-lg text-xs outline-none focus:ring-2 focus:ring-emerald-500"
                            value={newEmployee.role}
                            onChange={e => setNewEmployee({...newEmployee, role: e.target.value as EmployeeRole})}
                          >
                            <option value="Coletor">Coletor</option>
                            <option value="Motorista">Motorista</option>
                          </select>
                        </div>
                        <div className="flex justify-end gap-2 mt-3">
                          <button onClick={() => setIsAddingEmployee(false)} className="px-3 py-1.5 text-xs font-bold text-slate-500">Cancelar</button>
                          <button onClick={addEmployee} className="px-3 py-1.5 bg-emerald-600 text-white rounded-lg text-xs font-bold">Adicionar</button>
                        </div>
                      </div>
                    )}

                    <div className="overflow-x-auto">
                      <table className="w-full text-left border-collapse">
                        <thead>
                          <tr className="bg-slate-50/50">
                            <th className="px-4 py-3 text-[10px] font-black text-slate-400 uppercase">Matrícula</th>
                            <th className="px-4 py-3 text-[10px] font-black text-slate-400 uppercase">Nome</th>
                            <th className="px-4 py-3 text-[10px] font-black text-slate-400 uppercase">Função</th>
                            <th className="px-4 py-3 text-[10px] font-black text-slate-400 uppercase text-right">Ações</th>
                          </tr>
                        </thead>
                        <tbody className="divide-y divide-slate-100">
                          {employees.map(emp => (
                            <tr key={emp.id} className={cn("hover:bg-slate-50 transition-colors", emp.isDemitted && "opacity-50 bg-slate-50")}>
                              <td className="px-4 py-3 text-xs font-mono font-bold text-slate-500">{emp.matricula}</td>
                              <td className="px-4 py-3 text-xs font-bold">
                                {emp.name}
                                {emp.isDemitted && <span className="ml-2 text-[10px] bg-red-100 text-red-700 px-1.5 py-0.5 rounded-full uppercase font-black">Inativo (Demitido)</span>}
                              </td>
                              <td className="px-4 py-3 text-xs font-medium text-slate-600">{emp.role}</td>
                              <td className="px-4 py-3 text-right flex items-center justify-end gap-2">
                                <button 
                                  onClick={() => toggleDemission(emp.id)} 
                                  className={cn(
                                    "text-[10px] font-bold px-2 py-1 rounded transition-colors",
                                    emp.isDemitted ? "bg-emerald-100 text-emerald-700 hover:bg-emerald-200" : "bg-slate-100 text-slate-600 hover:bg-slate-200"
                                  )}
                                >
                                  {emp.isDemitted ? 'Reativar' : 'Inativar'}
                                </button>
                                <button onClick={() => deleteEmployee(emp.id)} className="text-slate-300 hover:text-red-500 transition-colors">
                                  <X size={14} />
                                </button>
                              </td>
                            </tr>
                          ))}
                        </tbody>
                      </table>
                    </div>
                  </div>
                </div>

                {/* Sectors & Vehicles Management */}
                <div className="space-y-6">
                  {/* Sectors */}
                  <div className="bg-white border border-slate-200 rounded-2xl shadow-sm overflow-hidden">
                    <div className="p-4 border-b border-slate-100 flex items-center justify-between bg-slate-50/50">
                      <h3 className="font-bold text-sm uppercase tracking-widest flex items-center gap-2">
                        <MapPin size={16} className="text-blue-600" /> Setores
                      </h3>
                      <button 
                        onClick={() => setIsAddingSector(true)}
                        className="p-1.5 bg-blue-600 text-white rounded-lg hover:bg-blue-700 transition-all"
                      >
                        <Plus size={16} />
                      </button>
                    </div>

                    {isAddingSector && (
                      <div className="p-4 bg-blue-50 border-b border-blue-100 space-y-3">
                        <div className="grid grid-cols-2 gap-2">
                          <input 
                            type="text" 
                            placeholder="Nome do Setor"
                            className="px-3 py-2 bg-white border border-blue-200 rounded-lg text-xs outline-none focus:ring-2 focus:ring-blue-500"
                            value={newSector.name}
                            onChange={e => setNewSector({...newSector, name: e.target.value})}
                          />
                          <select 
                            className="px-3 py-2 bg-white border border-blue-200 rounded-lg text-xs outline-none focus:ring-2 focus:ring-blue-500"
                            value={newSector.shift}
                            onChange={e => setNewSector({...newSector, shift: e.target.value as '1' | '2'})}
                          >
                            <option value="1">1º Horário</option>
                            <option value="2">2º Horário</option>
                          </select>
                        </div>
                        <div className="grid grid-cols-2 gap-2">
                          <input 
                            type="number" 
                            placeholder="Qtd Coletores"
                            className="px-3 py-2 bg-white border border-blue-200 rounded-lg text-xs outline-none focus:ring-2 focus:ring-blue-500"
                            value={newSector.requiredCollectors}
                            onChange={e => setNewSector({...newSector, requiredCollectors: parseInt(e.target.value) || 0})}
                          />
                          <input 
                            type="number" 
                            placeholder="Qtd Motoristas"
                            className="px-3 py-2 bg-white border border-blue-200 rounded-lg text-xs outline-none focus:ring-2 focus:ring-blue-500"
                            value={newSector.requiredDrivers}
                            onChange={e => setNewSector({...newSector, requiredDrivers: parseInt(e.target.value) || 0})}
                          />
                        </div>
                        <div className="flex justify-end gap-2">
                          <button onClick={() => setIsAddingSector(false)} className="px-3 py-1.5 text-xs font-bold text-slate-500">Cancelar</button>
                          <button onClick={addSector} className="px-3 py-1.5 bg-blue-600 text-white rounded-lg text-xs font-bold">Adicionar</button>
                        </div>
                      </div>
                    )}

                    <div className="max-h-[300px] overflow-y-auto">
                      {sectors.map(s => (
                        <div key={s.id} className="p-3 border-b border-slate-50 flex items-center justify-between hover:bg-slate-50">
                          <div>
                            <p className="text-xs font-bold">{s.name}</p>
                            <p className="text-[10px] text-slate-500 font-medium">{s.shift}º Horário | {s.requiredCollectors} COL / {s.requiredDrivers} MOT</p>
                          </div>
                          <button onClick={() => deleteSector(s.id)} className="text-slate-300 hover:text-red-500">
                            <X size={14} />
                          </button>
                        </div>
                      ))}
                    </div>
                  </div>

                  {/* Vehicles */}
                  <div className="bg-white border border-slate-200 rounded-2xl shadow-sm overflow-hidden">
                    <div className="p-4 border-b border-slate-100 flex items-center justify-between bg-slate-50/50">
                      <h3 className="font-bold text-sm uppercase tracking-widest flex items-center gap-2">
                        <Truck size={16} className="text-orange-600" /> Veículos
                      </h3>
                      <button 
                        onClick={() => setIsAddingVehicle(true)}
                        className="p-1.5 bg-orange-600 text-white rounded-lg hover:bg-orange-700 transition-all"
                      >
                        <Plus size={16} />
                      </button>
                    </div>

                    {isAddingVehicle && (
                      <div className="p-4 bg-orange-50 border-b border-orange-100 space-y-3">
                        <input 
                          type="text" 
                          placeholder="Prefixo (ex: 1.1.9.05)"
                          className="w-full px-3 py-2 bg-white border border-orange-200 rounded-lg text-xs outline-none focus:ring-2 focus:ring-orange-500"
                          value={newVehicle.prefix}
                          onChange={e => setNewVehicle({...newVehicle, prefix: e.target.value})}
                        />
                        <div className="flex justify-end gap-2">
                          <button onClick={() => setIsAddingVehicle(false)} className="px-3 py-1.5 text-xs font-bold text-slate-500">Cancelar</button>
                          <button onClick={addVehicle} className="px-3 py-1.5 bg-orange-600 text-white rounded-lg text-xs font-bold">Adicionar</button>
                        </div>
                      </div>
                    )}

                    <div className="max-h-[300px] overflow-y-auto">
                      {vehicles.map(v => (
                        <div key={v.id} className="p-3 border-b border-slate-50 flex items-center justify-between hover:bg-slate-50">
                          <p className="text-xs font-mono font-bold text-slate-700">{v.prefix}</p>
                          <button onClick={() => deleteVehicle(v.id)} className="text-slate-300 hover:text-red-500">
                            <X size={14} />
                          </button>
                        </div>
                      ))}
                    </div>
                  </div>
                </div>
              </div>
            </div>
          </div>
        )}
      </main>

      {/* Footer / Mobile Quick Stats */}
      <footer className="bg-white border-t border-slate-200 p-3 md:hidden no-print">
        <div className="flex items-center justify-around">
          <div className="text-center">
            <span className="text-[9px] font-black text-slate-400 uppercase block">Ativos</span>
            <span className="text-sm font-black text-emerald-600">{stats.totalAtivos}</span>
          </div>
          <div className="w-px h-6 bg-slate-100" />
          <div className="text-center">
            <span className="text-[9px] font-black text-slate-400 uppercase block">Reserva</span>
            <span className="text-sm font-black text-blue-600">{stats.counts['Reserva']}</span>
          </div>
          <div className="w-px h-6 bg-slate-100" />
          <div className="text-center">
            <span className="text-[9px] font-black text-slate-400 uppercase block">Faltas</span>
            <span className="text-sm font-black text-red-600">{stats.counts['Falta']}</span>
          </div>
        </div>
      </footer>

      {/* Modals */}
      {isOpeningEscala && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/60 backdrop-blur-sm animate-in fade-in duration-200">
          <div className="bg-white rounded-2xl shadow-2xl w-full max-w-md overflow-hidden animate-in zoom-in-95 duration-200">
            <div className="p-6 border-b border-slate-100 bg-emerald-600 text-white">
              <h2 className="text-xl font-black uppercase italic tracking-tight">Abrir Nova Escala Operacional</h2>
              <p className="text-emerald-100 text-xs font-medium">Inicie uma nova escala diária</p>
            </div>
            
            <div className="p-6 space-y-4">
              <div className="space-y-1.5">
                <label className="text-[10px] font-black text-slate-400 uppercase tracking-widest">Data da Escala</label>
                <input 
                  type="date" 
                  className="w-full px-4 py-3 bg-slate-50 border border-slate-200 rounded-xl text-sm font-bold outline-none focus:ring-2 focus:ring-emerald-500"
                  value={escalaForm.date}
                  onChange={e => setEscalaForm({...escalaForm, date: e.target.value})}
                />
              </div>
              
              <div className="space-y-1.5">
                <label className="text-[10px] font-black text-slate-400 uppercase tracking-widest">Turno / Horário</label>
                <div className="grid grid-cols-2 gap-2">
                  <button 
                    onClick={() => setEscalaForm({...escalaForm, shift: '1'})}
                    className={cn(
                      "py-3 rounded-xl text-xs font-black uppercase border transition-all",
                      escalaForm.shift === '1' ? "bg-emerald-600 border-emerald-600 text-white shadow-md" : "bg-white border-slate-200 text-slate-500 hover:bg-slate-50"
                    )}
                  >
                    1º Horário
                  </button>
                  <button 
                    onClick={() => setEscalaForm({...escalaForm, shift: '2'})}
                    className={cn(
                      "py-3 rounded-xl text-xs font-black uppercase border transition-all",
                      escalaForm.shift === '2' ? "bg-emerald-600 border-emerald-600 text-white shadow-md" : "bg-white border-slate-200 text-slate-500 hover:bg-slate-50"
                    )}
                  >
                    2º Horário
                  </button>
                </div>
              </div>

              <div className="bg-amber-50 border border-amber-100 rounded-xl p-3 flex gap-3">
                <AlertCircle size={18} className="text-amber-600 shrink-0" />
                <p className="text-[10px] text-amber-800 font-medium leading-relaxed">
                  Ao abrir uma nova Escala Operacional, a escala atual será salva no histórico e os colaboradores ativos retornarão para a reserva.
                </p>
              </div>
            </div>

            <div className="p-6 bg-slate-50 border-t border-slate-100 flex gap-3">
              <button 
                onClick={() => setIsOpeningEscala(false)}
                className="flex-1 py-3 text-sm font-bold text-slate-500 hover:bg-slate-100 rounded-xl transition-colors"
              >
                Cancelar
              </button>
              <button 
                onClick={handleOpenEscala}
                className="flex-1 py-3 bg-emerald-600 text-white text-sm font-bold rounded-xl hover:bg-emerald-700 transition-all shadow-lg shadow-emerald-200"
              >
                Confirmar Abertura
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
