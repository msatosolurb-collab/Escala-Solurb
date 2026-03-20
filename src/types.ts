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

export interface Employee {
  id: string;
  name: string;
  matricula: string;
  role: EmployeeRole;
  status: EmployeeStatus;
  isDemitted?: boolean; // For the "Gestão" inactivation
}

export interface Sector {
  id: string;
  name: string;
  type: string; // e.g., 'COLETA 1', 'COLETA 2'
  shift: '1' | '2';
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
  shift: '1' | '2';
  assignments: Assignment[];
  createdAt: string;
}
