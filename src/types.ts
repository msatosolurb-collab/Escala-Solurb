export type EmployeeStatus = 
  | 'Escalado' 
  | 'Falta' 
  | 'Declaração' 
  | 'Atestado' 
  | 'Suspenso' 
  | 'Reserva' 
  | 'SESMT' 
  | 'Férias' 
  | 'Abandono' 
  | 'Outros' 
  | 'INSS'
  | 'Inativo';

export type EmployeeRole = 'Motorista' | 'Coletor';

export type ColetaType = 'COLETA 1' | 'COLETA 2';

export interface Employee {
  id: string;
  name: string;
  matricula: string;
  role: EmployeeRole;
  status: EmployeeStatus;
  isDemitted?: boolean; // For the "Gestão" inactivation
  coletaType: ColetaType;
}

export interface Sector {
  id: string;
  name: string;
  type: ColetaType;
  period: 'Diurno' | 'Noturno';
  schedule: '1' | '2';
  requiredCollectors: number;
  requiredDrivers: number;
}

export interface Vehicle {
  id: string;
  prefix: string;
}

export interface Assignment {
  sectorId: string;
  vehicleId: string | null;
  substituteVehicleId: string | null;
  driverId: string | null;
  collectorIds: string[];
}

export interface DailyScale {
  id: string;
  date: string;
  period: 'Diurno' | 'Noturno';
  schedule: '1' | '2';
  assignments: Assignment[];
  createdAt: string;
}
