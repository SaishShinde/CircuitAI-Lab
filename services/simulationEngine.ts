import { CircuitComponent, Wire, SimulationState, ComponentType } from '../types/circuit';
import { parseArduinoCode } from './arduinoCodeParser';
import { ArduinoCodeExecutor } from './arduinoCodeExecutor';

export class SimulationEngine {
  private components: CircuitComponent[] = [];
  private wires: Wire[] = [];
  private state: SimulationState = {
    voltages: new Map(),
    currents: new Map(),
    componentStates: new Map(),
    time: 0,
  };
  private onStateUpdate: (state: SimulationState) => void;
  private animationFrame: number = 0;
  private lastUpdateTime: number = 0;
  private simulationSpeed: number = 1;
  private arduinoExecutors: Map<string, ArduinoCodeExecutor> = new Map();
  private isRunning: boolean = false;

  constructor(onStateUpdate: (state: SimulationState) => void) {
    this.onStateUpdate = onStateUpdate;
  }

  public initialize(components: CircuitComponent[], wires: Wire[]) {
    this.components = components;
    this.wires = wires;
    this.arduinoExecutors.clear();
    this.state = {
      voltages: new Map(),
      currents: new Map(),
      componentStates: new Map(),
      time: 0,
    };
    this.components.forEach(c => {
        this.initializeComponentState(c);
        if (c.type === ComponentType.ArduinoUno) {
            try {
                const code = c.properties.code || '';
                const parsedCode = parseArduinoCode(code);
                this.arduinoExecutors.set(c.id, new ArduinoCodeExecutor(parsedCode));
            } catch (e) {
                console.error(`Failed to parse code for ${c.id}:`, e);
            }
        }
    });
  }

  public setSpeed(speed: number) {
    this.simulationSpeed = speed;
  }

  private initializeComponentState(comp: CircuitComponent) {
    let initialState: Record<string, any> = {};
    switch (comp.type) {
        case ComponentType.ArduinoUno:
            initialState = { pinStates: new Map<number, boolean>(), lastToggle: 0 };
            break;
        case ComponentType.Button:
            initialState = { pressed: false, lastToggle: 0 };
            break;
        case ComponentType.TMP36:
            initialState = { temperature: comp.properties.temperature || 25 };
            break;
        case ComponentType.LED:
            initialState = { on: false, brightness: 0 };
            break;
        case ComponentType.DHT22:
            initialState = { temperature: comp.properties.temperature || 25, humidity: comp.properties.humidity || 50 };
            break;
        case ComponentType.UltrasonicSensor:
            initialState = { distance: 50 };
            break;
        case ComponentType.Servo:
            initialState = { angle: comp.properties.angle || 90 };
            break;
        case ComponentType.Buzzer:
            initialState = { active: false };
            break;
        case ComponentType.LDR:
            initialState = { lightLevel: comp.properties.lightLevel || 50 };
            break;
    }
    this.state.componentStates.set(comp.id, initialState);
  }

  public start() {
    if (this.isRunning) {
      return; // Already running
    }
    this.isRunning = true;
    this.lastUpdateTime = performance.now();
    this.animationFrame = requestAnimationFrame(this.simulate);
  }

  public stop() {
    this.isRunning = false;
    if (this.animationFrame) {
      cancelAnimationFrame(this.animationFrame);
      this.animationFrame = 0;
    }
    // Reset internal state and notify the UI to ensure it clears.
    const initialSimState: SimulationState = {
        voltages: new Map(),
        currents: new Map(),
        componentStates: new Map(),
        time: 0,
    };
    this.state = initialSimState;
    // Re-initialize component states to their defaults
    this.components.forEach(c => this.initializeComponentState(c));
    this.onStateUpdate(this.state);
  }

  private simulate = () => {
    if (!this.isRunning) {
        this.animationFrame = 0;
        return;
    }
    
    const now = performance.now();
    const dt = ((now - this.lastUpdateTime) / 1000) * this.simulationSpeed;
    this.lastUpdateTime = now;

    this.update(dt);
    
    if (this.isRunning) {
        this.animationFrame = requestAnimationFrame(this.simulate);
    } else {
        this.animationFrame = 0;
    }
  };

  private update(dt: number) {
    if (!this.isRunning) {
        return;
    }
    this.state.time += dt;
    this.components.forEach(comp => this.updateComponentState(comp, dt));
    this.updateVoltages();
    this.notifyStateUpdate();
  }

  private updateComponentState(comp: CircuitComponent, dt: number) {
    const compState = this.state.componentStates.get(comp.id) || {};
    const time = this.state.time;
    switch (comp.type) {
      case ComponentType.ArduinoUno:
        const executor = this.arduinoExecutors.get(comp.id);
        if (executor) {
          compState.pinStates = executor.executeStep(dt);
        } else {
          if (time - compState.lastToggle > 1) {
            const currentD13 = compState.pinStates.get(13) || false;
            compState.pinStates.set(13, !currentD13);
            compState.lastToggle = time;
          }
        }
        break;
      case ComponentType.Button:
        break;
      case ComponentType.TMP36:
        break;
      case ComponentType.LED:
        const anodePin = comp.pins.find(p => p.name === 'Anode');
        const cathodePin = comp.pins.find(p => p.name === 'Cathode');
        if (anodePin && cathodePin) {
          const anodeV = this.state.voltages.get(anodePin.id) || 0;
          const cathodeV = this.state.voltages.get(cathodePin.id) || 0;
          const voltageDiff = anodeV - cathodeV;
          compState.on = voltageDiff > (comp.properties.forwardVoltage || 1.8);
          compState.brightness = compState.on ? Math.min(1, (voltageDiff - 1.5) / 3.5) : 0;
        }
        break;
      case ComponentType.DHT22:
        compState.temperature = (comp.properties.temperature || 25) + Math.sin(time * 0.2) * 2;
        compState.humidity = (comp.properties.humidity || 50) + Math.cos(time * 0.15) * 10;
        break;
      case ComponentType.UltrasonicSensor:
        compState.distance = 100 + Math.sin(time * 0.5) * 90;
        break;
      case ComponentType.Servo:
        compState.angle = 90 + Math.sin(time * 0.8) * 90;
        break;
      case ComponentType.Buzzer:
        const posPin = comp.pins.find(p => p.name === 'Positive');
        const negPin = comp.pins.find(p => p.name === 'Negative');
        if(posPin && negPin) {
            const posV = this.state.voltages.get(posPin.id) || 0;
            const negV = this.state.voltages.get(negPin.id) || 0;
            compState.active = (posV - negV) > 2.0;
        }
        break;
       case ComponentType.LDR:
        compState.lightLevel = 50 + Math.sin(time * 0.3) * 45;
        break;
    }
    this.state.componentStates.set(comp.id, compState);
  }
  
  private updateVoltages() {
    const newVoltages = new Map<string, number>();
    const pinToComponent = new Map<string, CircuitComponent>();
    this.components.forEach(c => c.pins.forEach(p => pinToComponent.set(p.id, c)));

    // 1. Initialize all known voltage sources (power, ground, outputs)
    this.components.forEach(comp => {
      comp.pins.forEach(pin => {
        if (pin.type === 'power') newVoltages.set(pin.id, comp.properties.voltage || 5.0);
        if (pin.type === 'ground') newVoltages.set(pin.id, 0);
      });

      const state = this.state.componentStates.get(comp.id);
      switch(comp.type) {
        case ComponentType.ArduinoUno:
            const pinStates = state?.pinStates as Map<number, boolean>;
            if (pinStates) {
                pinStates.forEach((isHigh, pinNumber) => {
                    const pin = comp.pins.find(p => p.name === `D${pinNumber}`);
                    if (pin) {
                        newVoltages.set(pin.id, isHigh ? 5.0 : 0.0);
                    }
                });
            }
            break;
        case ComponentType.TMP36:
            const voutPin = comp.pins.find(p => p.name === 'Vout');
            if(voutPin && state) {
                const temp = state.temperature || 25;
                const voltage = (temp * 10 + 500) / 1000;
                newVoltages.set(voutPin.id, voltage);
            }
            break;
        case ComponentType.LDR:
            const outPin = comp.pins.find(p => p.name === 'Out');
            if(outPin && state) newVoltages.set(outPin.id, (state.lightLevel / 100) * 5.0);
            break;
      }
    });

    // 2. Build an adjacency list of all electrical connections.
    const connections = new Map<string, string[]>();
    const addConnection = (p1: string, p2: string) => {
        if (!p1 || !p2) return;
        connections.set(p1, [...(connections.get(p1) || []), p2]);
        connections.set(p2, [...(connections.get(p2) || []), p1]);
    };
    
    this.wires.forEach(wire => addConnection(wire.from.pinId, wire.to.pinId));

    this.components.forEach(comp => {
        const compState = this.state.componentStates.get(comp.id);
        switch (comp.type) {
            case ComponentType.Resistor:
            case ComponentType.Diode: // Simplified to act as a wire for voltage prop
                addConnection(comp.pins[0]?.id, comp.pins[1]?.id);
                break;
            case ComponentType.Button:
                 // Horizontal pins are always connected
                addConnection(comp.pins.find(p => p.name === 'Terminal 1A')?.id, comp.pins.find(p => p.name === 'Terminal 1B')?.id);
                addConnection(comp.pins.find(p => p.name === 'Terminal 2A')?.id, comp.pins.find(p => p.name === 'Terminal 2B')?.id);
                if (compState?.pressed) {
                    // Vertical pins connect when pressed
                    addConnection(comp.pins.find(p => p.name === 'Terminal 1A')?.id, comp.pins.find(p => p.name === 'Terminal 2A')?.id);
                    addConnection(comp.pins.find(p => p.name === 'Terminal 1B')?.id, comp.pins.find(p => p.name === 'Terminal 2B')?.id);
                }
                break;
        }
    });

    // 3. Propagate voltages by finding connected nets (graphs) and assigning voltage
    const visitedPins = new Set<string>();
    this.components.forEach(c => c.pins.forEach(p => {
        if (visitedPins.has(p.id)) return;

        const netPins: string[] = [];
        const queue: string[] = [p.id];
        visitedPins.add(p.id);

        while (queue.length > 0) {
            const currentPinId = queue.shift()!;
            netPins.push(currentPinId);
            const connected = connections.get(currentPinId) || [];
            for (const neighborPinId of connected) {
                if (!visitedPins.has(neighborPinId)) {
                    visitedPins.add(neighborPinId);
                    queue.push(neighborPinId);
                }
            }
        }
        
        let netVoltage: number | undefined = undefined;
        let hasGround = netPins.some(pinId => pinToComponent.get(pinId)?.pins.find(pin => pin.id === pinId)?.type === 'ground');

        if (hasGround) {
            netVoltage = 0;
        } else {
             for (const pinInNet of netPins) {
                if (newVoltages.has(pinInNet)) {
                    const existingVoltage = newVoltages.get(pinInNet)!;
                    if (netVoltage === undefined || existingVoltage > netVoltage) {
                        netVoltage = existingVoltage;
                    }
                }
            }
        }
        
        if (netVoltage !== undefined) {
            for (const pinInNet of netPins) {
                newVoltages.set(pinInNet, netVoltage);
            }
        }
    }));

    this.state.voltages = newVoltages;
  }

  private notifyStateUpdate() {
    if (this.isRunning) {
        this.onStateUpdate({
            voltages: new Map(this.state.voltages),
            currents: new Map(this.state.currents),
            componentStates: new Map(this.state.componentStates),
            time: this.state.time,
        });
    }
  }
}
