import { create } from 'zustand';
// Fix: Import LoadableComponent to correctly type data from AI.
import { CircuitComponent, Wire, ComponentType, ComponentTemplate, LoadableComponent } from '../types/circuit';

interface CanvasState {
  scale: number;
  offset: { x: number; y: number };
}

interface CircuitState {
  components: CircuitComponent[];
  wires: Wire[];
  selectedComponentId: string | null;
  canvasState: CanvasState;
  addComponent: (template: ComponentTemplate, position: { x: number, y: number }) => void;
  removeComponent: (id: string) => void;
  updateComponent: (id: string, updates: Partial<CircuitComponent>) => void;
  updateComponentProperty: (id: string, key: string, value: any) => void;
  addWire: (wire: Omit<Wire, 'id'>) => void;
  removeWire: (id: string) => void;
  selectComponent: (id: string | null) => void;
  setCanvasState: (state: Partial<CanvasState>) => void;
  loadCircuit: (data: { components: LoadableComponent[], wires: Omit<Wire, 'id'>[] }, mode?: 'replace' | 'add') => void;
  clearCircuit: () => void;
}

export const useCircuitStore = create<CircuitState>((set, get) => ({
  components: [],
  wires: [],
  selectedComponentId: null,
  canvasState: { scale: 1, offset: { x: 0, y: 0 } },

  addComponent: (template, position) => {
    const timestamp = Date.now();
    const newComponent: CircuitComponent = {
      id: `${template.type}-${timestamp}`,
      type: template.type,
      name: template.name,
      position: position,
      rotation: 0,
      width: template.width,
      height: template.height,
      properties: { ...template.defaultProperties },
      pins: template.pins.map((pin, index) => ({
        ...pin,
        id: `pin-${timestamp}-${index}`,
      })),
    };
    set((state) => ({ components: [...state.components, newComponent] }));
  },

  removeComponent: (id) => {
    set((state) => ({
      components: state.components.filter((c) => c.id !== id),
      wires: state.wires.filter(w => w.from.componentId !== id && w.to.componentId !== id),
      selectedComponentId: state.selectedComponentId === id ? null : state.selectedComponentId,
    }));
  },

  updateComponent: (id, updates) => {
    set((state) => ({
      components: state.components.map((c) => (c.id === id ? { ...c, ...updates } : c)),
    }));
  },
  
  updateComponentProperty: (id, key, value) => {
    set((state) => ({
      components: state.components.map((c) => 
        c.id === id 
        ? { ...c, properties: { ...c.properties, [key]: value } }
        : c
      ),
    }));
  },

  addWire: (wire) => {
    const newWire = { ...wire, id: `wire-${Date.now()}` };
    set((state) => ({ wires: [...state.wires, newWire] }));
  },

  removeWire: (id) => {
    set((state) => ({ wires: state.wires.filter((w) => w.id !== id) }));
  },

  selectComponent: (id) => set({ selectedComponentId: id }),

  setCanvasState: (state) => set((s) => ({ canvasState: { ...s.canvasState, ...state } })),
  
  loadCircuit: (data, mode = 'replace') => set((state) => {
     const timestamp = Date.now();

     if (mode === 'add' && state.components.length > 0) {
        const existingComponents = state.components;
        const existingArduino = existingComponents.find(c => c.type === ComponentType.ArduinoUno);
        const aiArduino = data.components.find(c => c.type === ComponentType.ArduinoUno);

        const componentsToCreate = existingArduino
          ? data.components.filter(c => c.type !== ComponentType.ArduinoUno)
          : data.components;
        
        const existingBounds = existingComponents.reduce((acc, c) => ({
            maxX: Math.max(acc.maxX, c.position.x + c.width),
        }), { maxX: 0 });
        const offsetX = existingBounds.maxX + 100;

        const newComponents: CircuitComponent[] = componentsToCreate.map((comp, i) => {
            const newId = `${comp.type}-${timestamp}-${i}`;
            return {
               ...comp,
               id: newId,
               position: { x: comp.position.x + offsetX, y: comp.position.y },
               pins: comp.pins.map((pin, pinIndex) => ({
                   ...pin,
                   id: `pin-${newId}-${pinIndex}`,
               }))
            };
        });

        const nameToComponentMap = new Map<string, CircuitComponent>();
        [...existingComponents, ...newComponents].forEach(c => nameToComponentMap.set(c.name, c));
        if (aiArduino && existingArduino) {
            nameToComponentMap.set(aiArduino.name, existingArduino);
        }

        const newWires: Wire[] = data.wires.map((wire, i) => {
            const fromComp = nameToComponentMap.get(wire.from.componentId);
            const toComp = nameToComponentMap.get(wire.to.componentId);
            if (!fromComp || !toComp) return null;

            const fromPin = fromComp.pins.find(p => p.name === wire.from.pinId);
            const toPin = toComp.pins.find(p => p.name === wire.to.pinId);
            if (!fromPin || !toPin) return null;

            return {
                id: `wire-${timestamp}-${i}`,
                from: { componentId: fromComp.id, pinId: fromPin.id },
                to: { componentId: toComp.id, pinId: toPin.id },
            }
        }).filter((w): w is Wire => w !== null);

        let finalComponents = [...existingComponents, ...newComponents];
        if (existingArduino && aiArduino?.properties?.code) {
            finalComponents = finalComponents.map(c => {
                if (c.id === existingArduino.id) {
                    return { ...c, properties: { ...c.properties, code: aiArduino.properties.code } };
                }
                return c;
            });
        }
        
        return { components: finalComponents, wires: [...state.wires, ...newWires], selectedComponentId: null };
     }

     // Default to 'replace' logic
     const newComponents: CircuitComponent[] = data.components.map((comp, i) => {
        const newId = `${comp.type}-${timestamp}-${i}`;
        return {
           ...comp,
           id: newId,
           position: { x: comp.position.x, y: comp.position.y },
           pins: comp.pins.map((pin, pinIndex) => ({
               ...pin,
               id: `pin-${newId}-${pinIndex}`,
           }))
        };
     });
    
     const nameToComponentMap = new Map<string, CircuitComponent>();
     newComponents.forEach(c => nameToComponentMap.set(c.name, c));

     const newWires: Wire[] = data.wires.map((wire, i) => {
        const fromComp = nameToComponentMap.get(wire.from.componentId);
        const toComp = nameToComponentMap.get(wire.to.componentId);
        if (!fromComp || !toComp) return null;

        const fromPin = fromComp.pins.find(p => p.name === wire.from.pinId);
        const toPin = toComp.pins.find(p => p.name === wire.to.pinId);
        if (!fromPin || !toPin) return null;

        return {
            id: `wire-${timestamp}-${i}`,
            from: { componentId: fromComp.id, pinId: fromPin.id },
            to: { componentId: toComp.id, pinId: toPin.id },
        }
     }).filter((w): w is Wire => w !== null);

     return { components: newComponents, wires: newWires, selectedComponentId: null };
  }),

  clearCircuit: () => set({ components: [], wires: [], selectedComponentId: null }),
}));