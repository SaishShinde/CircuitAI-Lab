
import { create } from 'zustand';
import { SimulationState } from '../types/circuit';

interface SimStore {
  isRunning: boolean;
  simulationState: SimulationState;
  simulationSpeed: number;
  startSimulation: () => void;
  stopSimulation: () => void;
  setSimulationState: (state: SimulationState) => void;
  setSpeed: (speed: number) => void;
}

const initialSimState: SimulationState = {
    voltages: new Map(),
    currents: new Map(),
    componentStates: new Map(),
    time: 0,
};

export const useSimulationStore = create<SimStore>((set) => ({
  isRunning: false,
  simulationState: initialSimState,
  simulationSpeed: 1,
  startSimulation: () => set({ isRunning: true }),
  stopSimulation: () => set({ isRunning: false, simulationState: initialSimState }),
  setSimulationState: (state) => set({ simulationState: state }),
  setSpeed: (speed) => set({ simulationSpeed: speed }),
}));