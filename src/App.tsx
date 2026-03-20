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
  X,
  Calendar,
  Printer,
  PieChart
} from 'lucide-react';
import { format } from 'date-fns';
import { ptBR } from 'date-fns/locale';
import { Employee, Sector, Vehicle, Assignment, EmployeeStatus, EmployeeRole, DailyScale, ColetaType } from './types';
import { cn } from './lib/utils';

// --- Mock Data ---
const INITIAL_EMPLOYEES: Employee[] = [
  { id: '1', name: 'EDMILSON MACEDO PEREIRA', matricula: '1233', role: 'Coletor', status: 'Reserva', coletaType: 'COLETA 1' },
  { id: '2', name: 'CARLOS ROBERTO DA SILVA SANTANA', matricula: '1978', role: 'Coletor', status: 'Reserva', coletaType: 'COLETA 1' },
  { id: '3', name: 'COSME FERREIRA DA SILVA', matricula: '2959', role: 'Coletor', status: 'Reserva', coletaType: 'COLETA 1' },
  { id: '4', name: 'ELTON AUGUSTO PEREIRA', matricula: '5209', role: 'Coletor', status: 'Reserva', coletaType: 'COLETA 2' },
  { id: '5', name: 'JEOVANE DE SOUZA CARVALHO', matricula: '5395', role: 'Coletor', status: 'Reserva', coletaType: 'COLETA 2' },
  { id: '6', name: 'MOTORISTA TESTE 1', matricula: '558', role: 'Motorista', status: 'Reserva', coletaType: 'COLETA 1' },
  { id: '7', name: 'MOTORISTA TESTE 2', matricula: '10558', role: 'Motorista', status: 'Reserva', coletaType: 'COLETA 2' },
];

const INITIAL_SECTORS: Sector[] = [
  { id: 's1', name: 'Setor 1', type: 'COLETA 1', period: 'Diurno', schedule: '1', requiredCollectors: 3, requiredDrivers: 1 },
  { id: 's2', name: 'Setor 2', type: 'COLETA 1', period: 'Diurno', schedule: '1', requiredCollectors: 3, requiredDrivers: 1 },
  { id: 's3', name: 'Setor 3', type: 'COLETA 1', period: 'Diurno', schedule: '2', requiredCollectors: 3, requiredDrivers: 1 },
  { id: 's4', name: 'Setor 4', type: 'COLETA 1', period: 'Diurno', schedule: '2', requiredCollectors: 3, requiredDrivers: 1 },
  { id: 's5', name: 'Setor 5', type: 'COLETA 1', period: 'Noturno', schedule: '1', requiredCollectors: 3, requiredDrivers: 1 },
  { id: 's6', name: 'Setor 6', type: 'COLETA 1', period: 'Noturno', schedule: '1', requiredCollectors: 3, requiredDrivers: 1 },
  { id: 's7', name: 'Setor 7', type: 'COLETA 1', period: 'Noturno', schedule: '2', requiredCollectors: 3, requiredDrivers: 1 },
  { id: 's8', name: 'Setor 8', type: 'COLETA 1', period: 'Noturno', schedule: '2', requiredCollectors: 3, requiredDrivers: 1 },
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

const DroppableContainer = ({ id, children, className, onClick }: { id: string, children: React.ReactNode, className?: string, onClick?: () => void }) => {
  const { setNodeRef, isOver } = useDroppable({ id });
  return (
    <div 
      ref={setNodeRef} 
      onClick={onClick}
      className={cn(
        "transition-colors min-h-[1.5rem]",
        isOver ? "bg-blue-50" : "bg-white",
        className
      )}
    >
      {children}
    </div>
  );
};

const DraggableEmployee = ({ 
  employee, 
  isOverlay = false, 
  onRemove,
  selectedEmployeeId,
  onClick
}: { 
  employee: Employee, 
  isOverlay?: boolean, 
  onRemove?: () => void,
  selectedEmployeeId?: string | null,
  onClick?: () => void
}) => {
  const { attributes, listeners, setNodeRef, transform, isDragging } = useDraggable({
    id: employee.id,
    data: employee
  });

  const style = transform ? {
    transform: `translate3d(${transform.x}px, ${transform.y}px, 0)`,
    zIndex: 100,
  } : undefined;

  return (
    <div 
      ref={setNodeRef}
      style={style}
      {...listeners}
      {...attributes}
      className={cn(
        "w-full h-full flex items-center justify-center font-mono text-[11px] font-bold cursor-grab active:cursor-grabbing relative group",
        isDragging ? "opacity-0" : "opacity-100",
        isOverlay && "opacity-100 bg-white border border-black z-50 shadow-lg",
        employee.status === 'Falta' ? 'text-red-600' : 'text-black',
        employee.id === selectedEmployeeId && "bg-emerald-100 ring-2 ring-emerald-500 z-20"
      )}
      onClick={(e) => {
        e.stopPropagation();
        onClick?.();
      }}
    >
      {employee.matricula}
      
      {/* Tooltip on hover */}
      <div className="absolute bottom-full left-1/2 -translate-x-1/2 mb-1 px-2 py-1 bg-slate-900 text-white text-[9px] rounded opacity-0 group-hover:opacity-100 pointer-events-none whitespace-nowrap z-[100] transition-opacity shadow-lg border border-white/20">
        {employee.name}
      </div>
      
      {onRemove && !isOverlay && (
        <button 
          onClick={(e) => { e.stopPropagation(); onRemove(); }}
          className="absolute top-0 right-0 bg-white/80 text-black hover:text-red-500 opacity-0 group-hover:opacity-100 transition-opacity z-10"
        >
          <X size={8} />
        </button>
      )}
    </div>
  );
};

const SummaryTable = ({ title, data }: { title: string, data: any }) => {
  const ativos = ['Escalado', 'Falta', 'Declaração', 'Atestado', 'Suspenso', 'Reserva', 'SESMT'] as EmployeeStatus[];
  const inativos = ['Férias', 'Abandono', 'Outros', 'INSS', 'Inativo'] as EmployeeStatus[];

  return (
    <div className="border border-black bg-white shadow-sm">
      <div className="bg-slate-800 text-white border-b border-black py-1.5 text-center font-bold uppercase text-[12px] tracking-wider">{title}</div>
      <div className="grid grid-cols-2 divide-x divide-black">
        {/* Ativos Column */}
        <div className="flex flex-col">
          <div className="bg-emerald-50 border-b border-black py-1 text-center font-bold text-[10px] uppercase">Ativos</div>
          {ativos.map(status => (
            <div key={status} className="flex justify-between border-b border-black px-3 py-1 text-[10px] hover:bg-slate-50">
              <span className="text-slate-600">{status}</span>
              <span className="font-bold">{data.counts[status] || 0}</span>
            </div>
          ))}
          <div className="mt-auto bg-emerald-100 border-t border-black px-3 py-1.5 flex justify-between text-[11px] font-black uppercase">
            <span>Total Ativos</span>
            <span>{data.totalAtivos}</span>
          </div>
        </div>
        
        {/* Inativos Column */}
        <div className="flex flex-col">
          <div className="bg-red-50 border-b border-black py-1 text-center font-bold text-[10px] uppercase">Inativos</div>
          {inativos.map(status => (
            <div key={status} className="flex justify-between border-b border-black px-3 py-1 text-[10px] hover:bg-slate-50">
              <span className="text-slate-600">{status}</span>
              <span className="font-bold">{data.counts[status] || 0}</span>
            </div>
          ))}
          <div className="mt-auto bg-red-100 border-t border-black px-3 py-1.5 flex justify-between text-[11px] font-black uppercase">
            <span>Total Inativos</span>
            <span>{data.totalInativos}</span>
          </div>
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
  const [currentDate, setCurrentDate] = useState(format(new Date(), 'yyyy-MM-dd'));
  const [currentPeriod, setCurrentPeriod] = useState<'Diurno' | 'Noturno'>('Diurno');
  const [currentSchedule, setCurrentSchedule] = useState<'1' | '2'>('1');
  const [summaryFilters, setSummaryFilters] = useState({
    date: format(new Date(), 'yyyy-MM-dd'),
    period: 'Diurno' as 'Diurno' | 'Noturno',
    schedule: '1' as '1' | '2'
  });
  const [currentColetaType, setCurrentColetaType] = useState<ColetaType>('COLETA 1');
  const [activeId, setActiveId] = useState<string | null>(null);
  const [searchTerm, setSearchTerm] = useState('');
  const [roleFilter, setRoleFilter] = useState<EmployeeRole | 'Todos'>('Todos');
  const [statusFilter, setStatusFilter] = useState<EmployeeStatus | 'Todos'>('Reserva');
  const [isMobileMenuOpen, setIsMobileMenuOpen] = useState(false);

  // Escala Operacional State
  const [scalesHistory, setScalesHistory] = useState<DailyScale[]>([]);
  const [isOpeningEscala, setIsOpeningEscala] = useState(false);
  const [escalaForm, setEscalaForm] = useState({ 
    date: format(new Date(), 'yyyy-MM-dd'), 
    period: 'Diurno' as 'Diurno' | 'Noturno',
    schedule: '1' as '1' | '2' 
  });

  // CRUD State
  const [isAddingEmployee, setIsAddingEmployee] = useState(false);
  const [isAddingSector, setIsAddingSector] = useState(false);
  const [isAddingVehicle, setIsAddingVehicle] = useState(false);

  const [newEmployee, setNewEmployee] = useState({ name: '', matricula: '', role: 'Coletor' as EmployeeRole, coletaType: 'COLETA 1' as ColetaType });
  const [newSector, setNewSector] = useState({ 
    name: '', 
    type: 'COLETA 1' as ColetaType, 
    period: 'Diurno' as 'Diurno' | 'Noturno',
    schedule: '1' as '1' | '2', 
    requiredCollectors: 3, 
    requiredDrivers: 1 
  });
  const [newVehicle, setNewVehicle] = useState({ prefix: '' });

  const [selectedEmployeeId, setSelectedEmployeeId] = useState<string | null>(null);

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
      e.coletaType === currentColetaType &&
      (e.name.toLowerCase().includes(searchTerm.toLowerCase()) || e.matricula.includes(searchTerm))
    );
  }, [employees, assignments, searchTerm, roleFilter, statusFilter, currentColetaType]);

  const handleDragStart = (event: DragStartEvent) => {
    setActiveId(event.active.id as string);
  };

  const handleAssignToSector = (employeeId: string, sectorId: string, slotType: string) => {
    const employee = employees.find(e => e.id === employeeId);
    if (!employee) return;

    setAssignments(prev => {
      // Remove from any previous assignment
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
            const newCollectors = [...a.collectorIds];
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
  };

  const handleDragEnd = (event: DragEndEvent) => {
    const { active, over } = event;
    setActiveId(null);

    if (!over) return;

    const employeeId = active.id as string;
    const overId = over.id as string;

    // Logic to move employee to a sector or back to pool
    if (overId === 'pool') {
      handleStatusChange(employeeId, 'Reserva');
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
      handleAssignToSector(employeeId, sectorId, slotType);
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
    setNewEmployee({ name: '', matricula: '', role: 'Coletor', coletaType: 'COLETA 1' });
    setIsAddingEmployee(false);
  };

  const addSector = () => {
    if (!newSector.name) return;
    const id = 's' + Math.random().toString(36).substr(2, 5);
    setSectors(prev => [...prev, { ...newSector, id }]);
    setAssignments(prev => [...prev, { sectorId: id, vehicleId: null, substituteVehicleId: null, driverId: null, collectorIds: [] }]);
    setNewSector({ 
      name: '', 
      type: 'COLETA 1', 
      period: 'Diurno', 
      schedule: '1', 
      requiredCollectors: 3, 
      requiredDrivers: 1 
    });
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

  const handleRemoveFromSector = (sectorId: string, employeeId: string, role: EmployeeRole) => {
    setAssignments(prev => prev.map(a => {
      if (a.sectorId === sectorId) {
        if (role === 'Motorista') return { ...a, driverId: null };
        return { ...a, collectorIds: a.collectorIds.filter(id => id !== employeeId) };
      }
      return a;
    }));
    setEmployees(prev => prev.map(e => e.id === employeeId ? { ...e, status: 'Reserva' } : e));
  };

  const handleEmployeeClick = (id: string) => {
    if (selectedEmployeeId === id) {
      setSelectedEmployeeId(null);
    } else {
      setSelectedEmployeeId(id);
    }
  };

  const handleSlotClick = (sectorId: string, slotType: 'driver' | 'col', index?: number) => {
    if (selectedEmployeeId) {
      handleAssignToSector(selectedEmployeeId, sectorId, slotType);
      setSelectedEmployeeId(null);
    }
  };

  const handleStatusZoneClick = (status: EmployeeStatus) => {
    if (selectedEmployeeId) {
      handleStatusChange(selectedEmployeeId, status);
      setSelectedEmployeeId(null);
    }
  };

  const stats = useMemo(() => {
    // Check if there's a saved scale for the summary filters
    const savedScale = scalesHistory.find(s => 
      s.date === summaryFilters.date && 
      s.period === summaryFilters.period && 
      s.schedule === summaryFilters.schedule
    );

    // If we are looking at the current scale being built (filters match)
    const isCurrentScale = 
      summaryFilters.date === currentDate && 
      summaryFilters.period === currentPeriod && 
      summaryFilters.schedule === currentSchedule;

    const getInitialCounts = (): Record<EmployeeStatus, number> => ({
      'Escalado': 0, 'Falta': 0, 'Declaração': 0, 'Atestado': 0, 'Suspenso': 0,
      'Reserva': 0, 'SESMT': 0, 'Férias': 0, 'Abandono': 0, 'Outros': 0, 'INSS': 0, 'Inativo': 0
    });

    const globalCounts = getInitialCounts();
    const coleta1Counts = getInitialCounts();
    const coleta2Counts = getInitialCounts();

    // Determine which assignments to use
    // If it's a saved scale, use its assignments.
    // If it's the current scale being built, use current assignments.
    // Otherwise, it's an empty scale.
    const activeAssignments = savedScale ? savedScale.assignments : (isCurrentScale ? assignments : []);
    const assignedIds = new Set(activeAssignments.flatMap(a => [a.driverId, ...a.collectorIds].filter(Boolean)));

    employees.forEach(e => {
      let status = e.status;
      
      if (assignedIds.has(e.id)) {
        status = 'Escalado';
      } else if (status === 'Escalado' && !isCurrentScale) {
        // If we are looking at a historical/different scale, people who are currently 'Escalado' 
        // in the live state should be counted as 'Reserva' for that view unless they were assigned there too.
        status = 'Reserva';
      }

      globalCounts[status]++;
      if (e.coletaType === 'COLETA 1') coleta1Counts[status]++;
      if (e.coletaType === 'COLETA 2') coleta2Counts[status]++;
    });
    
    const calcAtivos = (c: Record<EmployeeStatus, number>) => 
      c['Escalado'] + c['Falta'] + c['Declaração'] + c['Atestado'] + c['Suspenso'] + c['Reserva'] + c['SESMT'];
    const calcInativos = (c: Record<EmployeeStatus, number>) => 
      c['Férias'] + c['Abandono'] + c['Outros'] + c['INSS'] + c['Inativo'];
    
    const motoristas = employees.filter(e => e.role === 'Motorista').length;
    const coletores = employees.filter(e => e.role === 'Coletor').length;

    return { 
      global: { counts: globalCounts, totalAtivos: calcAtivos(globalCounts), totalInativos: calcInativos(globalCounts) },
      coleta1: { counts: coleta1Counts, totalAtivos: calcAtivos(coleta1Counts), totalInativos: calcInativos(coleta1Counts) },
      coleta2: { counts: coleta2Counts, totalAtivos: calcAtivos(coleta2Counts), totalInativos: calcInativos(coleta2Counts) },
      motoristas, 
      coletores 
    };
  }, [employees, assignments, scalesHistory, currentDate, currentPeriod, currentSchedule, summaryFilters]);

  const handleDateChange = (date: string) => {
    setCurrentDate(date);
  };

  const handlePeriodChange = (period: 'Diurno' | 'Noturno') => {
    setCurrentPeriod(period);
  };

  const handleScheduleChange = (schedule: '1' | '2') => {
    setCurrentSchedule(schedule);
  };

  const handlePrint = () => {
    window.print();
  };

  const saveCurrentScale = () => {
    const newScale: DailyScale = {
      id: Math.random().toString(36).substr(2, 9),
      date: currentDate,
      period: currentPeriod,
      schedule: currentSchedule,
      assignments: [...assignments],
      createdAt: new Date().toISOString()
    };
    setScalesHistory(prev => [newScale, ...prev]);
    alert('Escala salva no histórico com sucesso!');
  };

  const loadScaleFromHistory = (scale: DailyScale) => {
    setCurrentDate(scale.date);
    setCurrentPeriod(scale.period);
    setCurrentSchedule(scale.schedule);
    setAssignments(scale.assignments);
    setActiveTab('escala');
    alert(`Escala de ${format(new Date(scale.date + 'T12:00:00'), "dd/MM/yyyy")} carregada!`);
  };

  const handleOpenEscala = () => {
    const newScale: DailyScale = {
      id: Math.random().toString(36).substr(2, 9),
      date: escalaForm.date,
      period: escalaForm.period,
      schedule: escalaForm.schedule,
      assignments: [...assignments],
      createdAt: new Date().toISOString()
    };
    setScalesHistory(prev => [newScale, ...prev]);
    setCurrentDate(escalaForm.date);
    setCurrentPeriod(escalaForm.period);
    setCurrentSchedule(escalaForm.schedule);
    // Reset assignments for new scale
    setAssignments(INITIAL_SECTORS.map(s => ({
      sectorId: s.id,
      vehicleId: null,
      substituteVehicleId: null,
      driverId: null,
      collectorIds: []
    })));
    // Reset employee statuses to Reserva
    setEmployees(prev => prev.map(e => ({ ...e, status: 'Reserva' })));
    setIsOpeningEscala(false);
  };

  return (
    <div className="min-h-screen bg-slate-50 font-sans text-slate-900 flex flex-col">
      {/* Header */}
      <header className="bg-[#1e293b] text-white shadow-lg sticky top-0 z-50 print:hidden">
        <div className="max-w-[1800px] mx-auto px-4 h-16 flex items-center justify-between">
          <div className="flex items-center gap-4">
            <div className="bg-emerald-500 p-2 rounded-xl shadow-inner">
              <Truck className="text-white" size={24} />
            </div>
            <div>
              <h1 className="text-xl font-black tracking-tighter uppercase italic leading-none">Logística Pro</h1>
              <p className="text-[10px] font-bold text-emerald-400 uppercase tracking-widest mt-0.5">Gestão de Escalas v2.0</p>
            </div>
          </div>

          {/* Desktop Navigation */}
          <nav className="hidden md:flex items-center gap-1 bg-slate-800/50 p-1 rounded-xl border border-slate-700">
            <button 
              onClick={() => setActiveTab('escala')}
              className={cn(
                "px-4 py-2 rounded-lg text-xs font-black uppercase tracking-wider transition-all flex items-center gap-2",
                activeTab === 'escala' ? "bg-emerald-500 text-white shadow-lg" : "text-slate-400 hover:text-white hover:bg-slate-700"
              )}
            >
              <Users size={16} /> Escala
            </button>
            <button 
              onClick={() => setActiveTab('resumo')}
              className={cn(
                "px-4 py-2 rounded-lg text-xs font-black uppercase tracking-wider transition-all flex items-center gap-2",
                activeTab === 'resumo' ? "bg-emerald-500 text-white shadow-lg" : "text-slate-400 hover:text-white hover:bg-slate-700"
              )}
            >
              <LayoutDashboard size={16} /> Resumo
            </button>
            <button 
              onClick={() => setActiveTab('gestao')}
              className={cn(
                "px-4 py-2 rounded-lg text-xs font-black uppercase tracking-wider transition-all flex items-center gap-2",
                activeTab === 'gestao' ? "bg-emerald-500 text-white shadow-lg" : "text-slate-400 hover:text-white hover:bg-slate-700"
              )}
            >
              <Settings size={16} /> Configurações
            </button>
          </nav>

          <div className="flex items-center gap-3">
            <div className="hidden lg:flex flex-col items-end mr-2">
              <span className="text-[10px] font-black text-slate-400 uppercase tracking-widest">Usuário Logado</span>
              <span className="text-xs font-bold text-white">Admin Master</span>
            </div>
            <button 
              className="md:hidden p-2 text-slate-300 hover:text-white"
              onClick={() => setIsMobileMenuOpen(!isMobileMenuOpen)}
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
                          <div className="w-16 h-12 bg-emerald-50 rounded-lg flex flex-col items-center justify-center text-emerald-700 border border-emerald-100">
                            <span className="text-[8px] font-black uppercase leading-none">{scale.period}</span>
                            <span className="text-lg font-black leading-none">{scale.schedule}º H</span>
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
                            onClick={() => loadScaleFromHistory(scale)}
                            className="px-3 py-1.5 bg-emerald-600 text-white rounded-lg text-xs font-bold hover:bg-emerald-700 transition-colors shadow-sm"
                          >
                            Carregar Escala
                          </button>
                          <button 
                            onClick={() => {
                              // Simple print for now
                              window.print();
                            }}
                            className="p-2 text-slate-400 hover:text-emerald-600 transition-colors"
                          >
                            <Printer size={18} />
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
          <div className="flex-1 flex flex-col min-h-0 overflow-hidden bg-white">
            {/* Top Filters - Excel Style Header */}
            <div className="bg-white border-b border-black p-2 no-print">
              <div className="max-w-[1800px] mx-auto flex items-center justify-between gap-4">
                <div className="flex items-center gap-8">
                  <div className="flex items-center gap-2">
                    <span className="text-xs font-bold uppercase">Data:</span>
                    <input 
                      type="date" 
                      className="px-2 py-1 border border-black text-sm font-bold outline-none"
                      value={currentDate}
                      onChange={(e) => handleDateChange(e.target.value)}
                    />
                  </div>

                  <div className="flex items-center gap-2">
                    <span className="text-xs font-bold uppercase">Coleta:</span>
                    <div className="flex border border-black">
                      <button 
                        onClick={() => setCurrentColetaType('COLETA 1')}
                        className={cn(
                          "px-3 py-1 text-[10px] font-bold transition-all uppercase",
                          currentColetaType === 'COLETA 1' ? "bg-black text-white" : "bg-white text-black hover:bg-slate-100"
                        )}
                      >
                        Coleta 1
                      </button>
                      <button 
                        onClick={() => setCurrentColetaType('COLETA 2')}
                        className={cn(
                          "px-3 py-1 text-[10px] font-bold transition-all uppercase border-l border-black",
                          currentColetaType === 'COLETA 2' ? "bg-black text-white" : "bg-white text-black hover:bg-slate-100"
                        )}
                      >
                        Coleta 2
                      </button>
                    </div>
                  </div>

                  <div className="flex items-center gap-2">
                    <span className="text-xs font-bold uppercase">Período:</span>
                    <div className="flex border border-black">
                      <button 
                        onClick={() => handlePeriodChange('Diurno')}
                        className={cn(
                          "px-3 py-1 text-[10px] font-bold transition-all uppercase",
                          currentPeriod === 'Diurno' ? "bg-black text-white" : "bg-white text-black hover:bg-slate-100"
                        )}
                      >
                        Diurno
                      </button>
                      <button 
                        onClick={() => handlePeriodChange('Noturno')}
                        className={cn(
                          "px-3 py-1 text-[10px] font-bold transition-all uppercase border-l border-black",
                          currentPeriod === 'Noturno' ? "bg-black text-white" : "bg-white text-black hover:bg-slate-100"
                        )}
                      >
                        Noturno
                      </button>
                    </div>
                  </div>

                  <div className="flex items-center gap-2">
                    <span className="text-xs font-bold uppercase">Horário:</span>
                    <div className="flex border border-black">
                      <button 
                        onClick={() => handleScheduleChange('1')}
                        className={cn(
                          "px-3 py-1 text-[10px] font-bold transition-all uppercase",
                          currentSchedule === '1' ? "bg-black text-white" : "bg-white text-black hover:bg-slate-100"
                        )}
                      >
                        1º Horário
                      </button>
                      <button 
                        onClick={() => handleScheduleChange('2')}
                        className={cn(
                          "px-3 py-1 text-[10px] font-bold transition-all uppercase border-l border-black",
                          currentSchedule === '2' ? "bg-black text-white" : "bg-white text-black hover:bg-slate-100"
                        )}
                      >
                        2º Horário
                      </button>
                    </div>
                  </div>
                </div>

                <div className="flex items-center gap-2">
                  <button 
                    onClick={saveCurrentScale}
                    className="px-4 py-1 bg-emerald-600 text-white text-xs font-bold hover:bg-emerald-700 flex items-center gap-2 border border-black shadow-[2px_2px_0px_0px_rgba(0,0,0,1)] active:shadow-none active:translate-x-[1px] active:translate-y-[1px]"
                  >
                    <CheckCircle2 size={14} /> Salvar
                  </button>
                  <button 
                    onClick={handlePrint}
                    className="px-4 py-1 border border-black text-xs font-bold hover:bg-slate-100 flex items-center gap-2"
                  >
                    <Printer size={14} /> Imprimir
                  </button>
                  <button 
                    onClick={() => setAssignments(prev => prev.map(a => ({ ...a, driverId: null, collectorIds: [] })))}
                    className="px-4 py-1 border border-black text-xs font-bold hover:bg-slate-100"
                  >
                    Limpar
                  </button>
                  <button 
                    onClick={() => setIsOpeningEscala(true)}
                    className="px-4 py-1 bg-black text-white text-xs font-bold hover:bg-slate-800 uppercase"
                  >
                    Nova Escala
                  </button>
                </div>
              </div>
            </div>

            <DndContext 
              sensors={sensors}
              collisionDetection={closestCorners}
              onDragStart={handleDragStart}
              onDragEnd={handleDragEnd}
            >
              <div className="flex-1 flex min-h-0 overflow-hidden">
                {/* Left Sidebar: Employee Pool - Now more compact */}
                <aside className="w-64 bg-white border-r border-black flex flex-col no-print">
                  <div className="p-2 border-b border-black bg-slate-100">
                    <h2 className="font-bold text-[10px] uppercase tracking-widest flex items-center gap-2">
                      <Users size={14} /> Banco de Colaboradores ({filteredEmployees.length})
                    </h2>
                  </div>
                  
                  <div className="p-2 space-y-2 border-b border-black">
                    <div className="relative">
                      <Search className="absolute left-2 top-1/2 -translate-y-1/2 text-slate-400" size={12} />
                      <input 
                        type="text" 
                        placeholder="Buscar..."
                        className="w-full pl-8 pr-2 py-1 border border-black text-[10px] font-bold outline-none"
                        value={searchTerm}
                        onChange={(e) => setSearchTerm(e.target.value)}
                      />
                    </div>
                    
                    <div className="flex border border-black">
                      {['Todos', 'Motorista', 'Coletor'].map((role) => (
                        <button
                          key={role}
                          onClick={() => setRoleFilter(role as any)}
                          className={cn(
                            "flex-1 py-1 text-[9px] font-bold uppercase border-r last:border-r-0 border-black",
                            roleFilter === role ? "bg-black text-white" : "bg-white text-black hover:bg-slate-100"
                          )}
                        >
                          {role[0]}
                        </button>
                      ))}
                    </div>
                  </div>

                  <DroppableContainer 
                    id="pool" 
                    className="flex-1 overflow-y-auto p-1 grid grid-cols-4 sm:grid-cols-5 gap-0.5 content-start bg-slate-50"
                    onClick={() => {
                      if (selectedEmployeeId) {
                        handleStatusChange(selectedEmployeeId, 'Reserva');
                        setSelectedEmployeeId(null);
                      }
                    }}
                  >
                    {filteredEmployees.map(emp => (
                      <div 
                        key={emp.id} 
                        className={cn(
                          "h-6 border border-black bg-white group relative cursor-pointer hover:bg-slate-50",
                          selectedEmployeeId === emp.id && "bg-emerald-100 ring-2 ring-emerald-500 z-20"
                        )}
                        onClick={() => handleEmployeeClick(emp.id)}
                      >
                        <DraggableEmployee 
                          employee={emp} 
                          selectedEmployeeId={selectedEmployeeId}
                          onClick={() => handleEmployeeClick(emp.id)}
                        />
                      </div>
                    ))}
                  </DroppableContainer>

                  {/* Status Lists in Sidebar - Excel Style */}
                  <div className="flex-1 overflow-y-auto border-t border-black bg-slate-100 flex flex-col">
                    <div className="p-1 bg-slate-200 border-b border-black text-[9px] font-bold uppercase text-center">Status / Ocorrências</div>
                    
                    {/* Ativos Section */}
                    <div className="bg-emerald-50 p-1 text-[8px] font-black uppercase border-b border-black text-emerald-700">Colaboradores Ativos</div>
                    <div className="flex flex-col divide-y divide-black">
                      {['Escalado', 'Falta', 'Declaração', 'Atestado', 'Suspenso', 'Reserva', 'SESMT'].map((s) => (
                        <div key={s} className="flex flex-col">
                          <DroppableContainer 
                            id={`status-${s}`}
                            className={cn(
                              "p-1 text-[9px] font-bold uppercase flex justify-between items-center cursor-pointer transition-colors",
                              statusFilter === s 
                                ? "bg-black text-white hover:bg-slate-800" 
                                : "bg-slate-100 text-black hover:bg-white"
                            )}
                            onClick={() => {
                              if (selectedEmployeeId) {
                                handleStatusZoneClick(s as EmployeeStatus);
                              } else {
                                setStatusFilter(s as any);
                              }
                            }}
                          >
                            <span>{s}</span>
                            <span className="bg-white/20 px-1 rounded">{stats.global.counts[s as EmployeeStatus] || 0}</span>
                          </DroppableContainer>
                          {statusFilter === s && (
                            <div className="bg-white p-1 grid grid-cols-4 sm:grid-cols-5 gap-0.5 border-t border-black min-h-[2rem]">
                              {employees.filter(e => e.status === s).map(emp => (
                                <div 
                                  key={emp.id} 
                                  className={cn(
                                    "h-5 border border-slate-200 flex items-center justify-center text-[8px] font-mono font-bold cursor-pointer hover:bg-slate-50",
                                    selectedEmployeeId === emp.id && "bg-emerald-100 border-emerald-500 ring-1 ring-emerald-500"
                                  )}
                                  onClick={() => handleEmployeeClick(emp.id)}
                                >
                                  {emp.matricula}
                                </div>
                              ))}
                            </div>
                          )}
                        </div>
                      ))}
                    </div>

                    {/* Inativos Section */}
                    <div className="bg-red-50 p-1 text-[8px] font-black uppercase border-b border-t border-black text-red-700">Colaboradores Inativos</div>
                    <div className="flex flex-col divide-y divide-black">
                      {['Férias', 'Abandono', 'Outros', 'INSS', 'Inativo'].map((s) => (
                        <div key={s} className="flex flex-col">
                          <DroppableContainer 
                            id={`status-${s}`}
                            className={cn(
                              "p-1 text-[9px] font-bold uppercase flex justify-between items-center cursor-pointer transition-colors",
                              statusFilter === s 
                                ? "bg-black text-white hover:bg-slate-800" 
                                : "bg-slate-100 text-black hover:bg-white"
                            )}
                            onClick={() => {
                              if (selectedEmployeeId) {
                                handleStatusZoneClick(s as EmployeeStatus);
                              } else {
                                setStatusFilter(s as any);
                              }
                            }}
                          >
                            <span>{s}</span>
                            <span className="bg-white/20 px-1 rounded">{stats.global.counts[s as EmployeeStatus] || 0}</span>
                          </DroppableContainer>
                          {statusFilter === s && (
                            <div className="bg-white p-1 grid grid-cols-4 sm:grid-cols-5 gap-0.5 border-t border-black min-h-[2rem]">
                              {employees.filter(e => e.status === s).map(emp => (
                                <div 
                                  key={emp.id} 
                                  className={cn(
                                    "h-5 border border-slate-200 flex items-center justify-center text-[8px] font-mono font-bold cursor-pointer hover:bg-slate-50",
                                    selectedEmployeeId === emp.id && "bg-emerald-100 border-emerald-500 ring-1 ring-emerald-500"
                                  )}
                                  onClick={() => handleEmployeeClick(emp.id)}
                                >
                                  {emp.matricula}
                                </div>
                              ))}
                            </div>
                          )}
                        </div>
                      ))}
                    </div>
                  </div>
                </aside>

                {/* Center: Scale Board - Excel Spreadsheet Style */}
                <section className="flex-1 overflow-auto p-2 bg-white">
                  <div className="flex flex-col gap-4">
                    {/* Main Scale Header */}
                    <div className="text-center">
                      <h1 className="text-lg font-bold uppercase border-b-2 border-black inline-block px-8">
                        ESCALA PERÍODO {currentPeriod.toUpperCase()} - {currentSchedule}º HORÁRIO BASE I
                      </h1>
                    </div>

                    <div className="flex gap-4 items-start justify-center">
                      {/* Left: Main Table */}
                      <div className="max-w-5xl">
                        <table className="w-full border-collapse border-2 border-black text-[10px]">
                          <thead>
                            <tr className="bg-slate-200">
                              <th colSpan={8} className="border border-black py-1 uppercase font-bold">ESCALA 1 COLETA DOMICILIAR</th>
                            </tr>
                            <tr className="bg-slate-100">
                              <th rowSpan={2} className="border border-black w-12 py-1">Nº DO SETOR</th>
                              <th colSpan={2} className="border border-black py-1">Nº VEICULO</th>
                              <th colSpan={5} className="border border-black py-1">MATRÍCULA COLABORADOR</th>
                            </tr>
                            <tr className="bg-slate-50">
                              <th className="border border-black w-24 py-1">ESCALA</th>
                              <th className="border border-black w-24 py-1">SUBST.</th>
                              <th className="border border-black w-20 py-1">MOT.</th>
                              <th className="border border-black w-20 py-1">COL. 1</th>
                              <th className="border border-black w-20 py-1">COL. 2</th>
                              <th className="border border-black w-20 py-1">COL. 3</th>
                              <th className="border border-black w-20 py-1">COL. 4</th>
                            </tr>
                          </thead>
                          <tbody>
                            {sectors.filter(s => s.period === currentPeriod && s.schedule === currentSchedule).map(sector => {
                              const assignment = assignments.find(a => a.sectorId === sector.id);
                              const driver = employees.find(e => e.id === assignment?.driverId);
                              const collectors = (assignment?.collectorIds || []).map(id => employees.find(e => e.id === id)).filter(Boolean) as Employee[];
                              
                              return (
                                <tr key={sector.id} className="h-6 hover:bg-slate-50">
                                  <td className="border border-black text-center font-bold">
                                    {sector.name.replace(/\D/g, '') || sector.name}
                                  </td>
                                  <td className="border border-black p-0">
                                    <select 
                                      className="w-full h-full bg-transparent border-none outline-none text-center font-mono font-bold"
                                      value={assignment?.vehicleId || ''}
                                      onChange={(e) => {
                                        const vId = e.target.value;
                                        setAssignments(prev => prev.map(a => a.sectorId === sector.id ? { ...a, vehicleId: vId || null } : a));
                                      }}
                                    >
                                      <option value=""></option>
                                      {vehicles.map(v => (
                                        <option key={v.id} value={v.id}>{v.prefix}</option>
                                      ))}
                                    </select>
                                  </td>
                                  <td className="border border-black p-0">
                                    <select 
                                      className="w-full h-full bg-transparent border-none outline-none text-center font-mono font-bold"
                                      value={assignment?.substituteVehicleId || ''}
                                      onChange={(e) => {
                                        const vId = e.target.value;
                                        setAssignments(prev => prev.map(a => a.sectorId === sector.id ? { ...a, substituteVehicleId: vId || null } : a));
                                      }}
                                    >
                                      <option value=""></option>
                                      {vehicles.map(v => (
                                        <option key={v.id} value={v.id}>{v.prefix}</option>
                                      ))}
                                    </select>
                                  </td>
                                  <td className="border border-black p-0 relative">
                                    <DroppableContainer 
                                      id={`sector-${sector.id}-driver`} 
                                      className="w-full h-full flex items-center justify-center"
                                      onClick={() => handleSlotClick(sector.id, 'driver')}
                                    >
                                      {driver ? (
                                        <DraggableEmployee 
                                          employee={driver} 
                                          onRemove={() => handleRemoveFromSector(sector.id, driver.id, 'Motorista')}
                                          selectedEmployeeId={selectedEmployeeId}
                                          onClick={() => handleEmployeeClick(driver.id)}
                                        />
                                      ) : null}
                                    </DroppableContainer>
                                  </td>
                                  {[0, 1, 2, 3].map(index => {
                                    const collector = collectors[index];
                                    return (
                                      <td key={index} className="border border-black p-0 relative">
                                        <DroppableContainer 
                                          id={`sector-${sector.id}-col-${index}`} 
                                          className="w-full h-full flex items-center justify-center"
                                          onClick={() => handleSlotClick(sector.id, 'col', index)}
                                        >
                                          {collector ? (
                                            <DraggableEmployee 
                                              employee={collector} 
                                              onRemove={() => handleRemoveFromSector(sector.id, collector.id, 'Coletor')}
                                              selectedEmployeeId={selectedEmployeeId}
                                              onClick={() => handleEmployeeClick(collector.id)}
                                            />
                                          ) : null}
                                        </DroppableContainer>
                                      </td>
                                    );
                                  })}
                                </tr>
                              );
                            })}
                          </tbody>
                        </table>
                      </div>
                    </div>
                  </div>
                </section>
              </div>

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
                    selectedEmployeeId={selectedEmployeeId}
                  />
                ) : null}
              </DragOverlay>
            </DndContext>
          </div>
        )}

        {activeTab === 'resumo' && (
          <div className="flex-1 overflow-y-auto p-4 bg-slate-50">
            <div className="max-w-6xl mx-auto space-y-6">
              <div className="flex flex-col md:flex-row md:items-center justify-between border-b-2 border-black pb-2 gap-4">
                <h2 className="text-xl font-bold uppercase flex items-center gap-3">
                  <PieChart size={24} /> RESUMO OPERACIONAL DA ESCALA
                </h2>
                
                {/* Resumo Filters */}
                <div className="flex flex-wrap items-center gap-4 bg-white p-2 border border-black shadow-[2px_2px_0px_0px_rgba(0,0,0,1)]">
                  <div className="flex items-center gap-2">
                    <span className="text-[10px] font-black uppercase">Data:</span>
                    <input 
                      type="date" 
                      className="px-2 py-1 border border-black text-xs font-bold outline-none"
                      value={summaryFilters.date}
                      onChange={e => setSummaryFilters(prev => ({ ...prev, date: e.target.value }))}
                    />
                  </div>
                  <div className="flex items-center gap-2">
                    <span className="text-[10px] font-black uppercase">Período:</span>
                    <select 
                      className="px-2 py-1 border border-black text-xs font-bold outline-none"
                      value={summaryFilters.period}
                      onChange={e => setSummaryFilters(prev => ({ ...prev, period: e.target.value as any }))}
                    >
                      <option value="Diurno">Diurno</option>
                      <option value="Noturno">Noturno</option>
                    </select>
                  </div>
                  <div className="flex items-center gap-2">
                    <span className="text-[10px] font-black uppercase">Horário:</span>
                    <select 
                      className="px-2 py-1 border border-black text-xs font-bold outline-none"
                      value={summaryFilters.schedule}
                      onChange={e => setSummaryFilters(prev => ({ ...prev, schedule: e.target.value as any }))}
                    >
                      <option value="1">1º Horário</option>
                      <option value="2">2º Horário</option>
                    </select>
                  </div>
                </div>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                <SummaryTable title="COLETA 1" data={stats.coleta1} />
                <SummaryTable title="COLETA 2" data={stats.coleta2} />
              </div>

              <div className="flex justify-center">
                <div className="w-full max-w-2xl border border-black bg-white shadow-md">
                  <div className="bg-slate-900 text-white border-b border-black py-2 text-center font-bold uppercase text-[12px] tracking-widest">RESUMO CONSOLIDADO (GERAL)</div>
                  <div className="grid grid-cols-2 md:grid-cols-4 divide-x divide-black">
                    <div className="p-4 text-center border-b md:border-b-0 border-black">
                      <p className="text-[9px] font-black text-slate-400 uppercase mb-1">Total Ativos</p>
                      <p className="text-2xl font-black text-emerald-600">{stats.global.totalAtivos}</p>
                    </div>
                    <div className="p-4 text-center border-b md:border-b-0 border-black">
                      <p className="text-[9px] font-black text-slate-400 uppercase mb-1">Total Inativos</p>
                      <p className="text-2xl font-black text-red-600">{stats.global.totalInativos}</p>
                    </div>
                    <div className="p-4 text-center border-r-0 md:border-r border-black">
                      <p className="text-[9px] font-black text-slate-400 uppercase mb-1">Motoristas</p>
                      <p className="text-2xl font-black text-slate-800">{stats.motoristas}</p>
                    </div>
                    <div className="p-4 text-center">
                      <p className="text-[9px] font-black text-slate-400 uppercase mb-1">Coletores</p>
                      <p className="text-2xl font-black text-slate-800">{stats.coletores}</p>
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
                          <select 
                            className="px-3 py-2 bg-white border border-emerald-200 rounded-lg text-xs outline-none focus:ring-2 focus:ring-emerald-500"
                            value={newEmployee.coletaType}
                            onChange={e => setNewEmployee({...newEmployee, coletaType: e.target.value as ColetaType})}
                          >
                            <option value="COLETA 1">COLETA 1</option>
                            <option value="COLETA 2">COLETA 2</option>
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
                        <div className="grid grid-cols-3 gap-2">
                          <input 
                            type="text" 
                            placeholder="Nome do Setor"
                            className="px-3 py-2 bg-white border border-blue-200 rounded-lg text-xs outline-none focus:ring-2 focus:ring-blue-500"
                            value={newSector.name}
                            onChange={e => setNewSector({...newSector, name: e.target.value})}
                          />
                          <select 
                            className="px-3 py-2 bg-white border border-blue-200 rounded-lg text-xs outline-none focus:ring-2 focus:ring-blue-500"
                            value={newSector.period}
                            onChange={e => setNewSector({...newSector, period: e.target.value as 'Diurno' | 'Noturno'})}
                          >
                            <option value="Diurno">Diurno</option>
                            <option value="Noturno">Noturno</option>
                          </select>
                          <select 
                            className="px-3 py-2 bg-white border border-blue-200 rounded-lg text-xs outline-none focus:ring-2 focus:ring-blue-500"
                            value={newSector.schedule}
                            onChange={e => setNewSector({...newSector, schedule: e.target.value as '1' | '2'})}
                          >
                            <option value="1">1º Horário</option>
                            <option value="2">2º Horário</option>
                          </select>
                          <select 
                            className="px-3 py-2 bg-white border border-blue-200 rounded-lg text-xs outline-none focus:ring-2 focus:ring-blue-500"
                            value={newSector.type}
                            onChange={e => setNewSector({...newSector, type: e.target.value as ColetaType})}
                          >
                            <option value="COLETA 1">COLETA 1</option>
                            <option value="COLETA 2">COLETA 2</option>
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
                            <p className="text-[10px] text-slate-500 font-medium">{s.period} | {s.schedule}º Horário | {s.requiredCollectors} COL / {s.requiredDrivers} MOT</p>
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
            <span className="text-sm font-black text-emerald-600">{stats.global.totalAtivos}</span>
          </div>
          <div className="w-px h-6 bg-slate-100" />
          <div className="text-center">
            <span className="text-[9px] font-black text-slate-400 uppercase block">Reserva</span>
            <span className="text-sm font-black text-blue-600">{stats.global.counts['Reserva']}</span>
          </div>
          <div className="w-px h-6 bg-slate-100" />
          <div className="text-center">
            <span className="text-[9px] font-black text-slate-400 uppercase block">Faltas</span>
            <span className="text-sm font-black text-red-600">{stats.global.counts['Falta']}</span>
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
                <label className="text-[10px] font-black text-slate-400 uppercase tracking-widest">Período</label>
                <div className="grid grid-cols-2 gap-2">
                  <button 
                    onClick={() => setEscalaForm({...escalaForm, period: 'Diurno'})}
                    className={cn(
                      "py-3 rounded-xl text-xs font-black uppercase border transition-all",
                      escalaForm.period === 'Diurno' ? "bg-emerald-600 border-emerald-600 text-white shadow-md" : "bg-white border-slate-200 text-slate-500 hover:bg-slate-50"
                    )}
                  >
                    Diurno
                  </button>
                  <button 
                    onClick={() => setEscalaForm({...escalaForm, period: 'Noturno'})}
                    className={cn(
                      "py-3 rounded-xl text-xs font-black uppercase border transition-all",
                      escalaForm.period === 'Noturno' ? "bg-emerald-600 border-emerald-600 text-white shadow-md" : "bg-white border-slate-200 text-slate-500 hover:bg-slate-50"
                    )}
                  >
                    Noturno
                  </button>
                </div>
              </div>

              <div className="space-y-1.5">
                <label className="text-[10px] font-black text-slate-400 uppercase tracking-widest">Horário</label>
                <div className="grid grid-cols-2 gap-2">
                  <button 
                    onClick={() => setEscalaForm({...escalaForm, schedule: '1'})}
                    className={cn(
                      "py-3 rounded-xl text-xs font-black uppercase border transition-all",
                      escalaForm.schedule === '1' ? "bg-emerald-600 border-emerald-600 text-white shadow-md" : "bg-white border-slate-200 text-slate-500 hover:bg-slate-50"
                    )}
                  >
                    1º Horário
                  </button>
                  <button 
                    onClick={() => setEscalaForm({...escalaForm, schedule: '2'})}
                    className={cn(
                      "py-3 rounded-xl text-xs font-black uppercase border transition-all",
                      escalaForm.schedule === '2' ? "bg-emerald-600 border-emerald-600 text-white shadow-md" : "bg-white border-slate-200 text-slate-500 hover:bg-slate-50"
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
