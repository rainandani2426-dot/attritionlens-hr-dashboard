import rawDataset from './bundledDataset.json';
import { EmployeeRecord } from '../types/hr';

export const OBSERVATION_PERIOD = '1 April 2025 to 31 March 2026';

export const BUNDLED_DATASET: EmployeeRecord[] = rawDataset as EmployeeRecord[];
