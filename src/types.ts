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
  | 'INSS';

export type EmployeeRole = 'Motorista' | 'Coletor';

export interface Employee {
  id: string;
  name: string;
  matricula: string;
  role: EmployeeRole;
  status: EmployeeStatus;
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
  date: string;
  assignments: Assignment[];
}
