import React from 'react';
import { Cpu, Lightbulb, Minus, Thermometer, ToggleRight, Battery, Grid3x3, Waves, GaugeCircle, Volume2, Sun, SlidersHorizontal, Zap } from 'lucide-react';
import { useCircuitStore } from '../store/circuitStore';
import { ComponentType, ComponentTemplate } from '../types/circuit';

const generateBreadboardPins = () => {
    const pins = [];
    const columns = ['A', 'B', 'C', 'D', 'E', 'F', 'G', 'H', 'I', 'J'];
    
    // Power Rails
    for (let i = 0; i < 60; i++) {
        const x = 20 + i * 6.1;
        // Top Rails
        pins.push({ name: `VCC_Top_+_${i}`, type: 'power', position: { x, y: 15 } });
        pins.push({ name: `VCC_Top_-_${i}`, type: 'ground', position: { x, y: 25 } });
        // Bottom Rails
        pins.push({ name: `GND_Bot_+_${i}`, type: 'power', position: { x, y: 275 } });
        pins.push({ name: `GND_Bot_-_${i}`, type: 'ground', position: { x, y: 285 } });
    }
    
    // Terminal Strips
    for (let col = 1; col <= 30; col++) {
        const x = 20 + (col - 1) * 12;
        // Top section (A-E)
        for (let row = 0; row < 5; row++) {
            const y = 50 + row * 20;
            pins.push({ name: `${columns[row]}${col}`, type: 'signal', position: { x, y } });
        }
        // Bottom section (F-J)
        for (let row = 0; row < 5; row++) {
            const y = 160 + row * 20;
            pins.push({ name: `${columns[row + 5]}${col}`, type: 'signal', position: { x, y } });
        }
    }
    return pins;
};

const defaultArduinoCode = `void setup() {
  // initialize digital pin 13 as an output.
  pinMode(13, OUTPUT);
}

void loop() {
  // turn the LED on (HIGH is the voltage level)
  digitalWrite(13, HIGH);
  // wait for a second
  delay(1000);
  // turn the LED off by making the voltage LOW
  digitalWrite(13, LOW);
  // wait for a second
  delay(1000);
}
`;

export const componentTemplates: ComponentTemplate[] = [
  {
    type: ComponentType.ArduinoUno, name: 'Arduino Uno', icon: Cpu, width: 140, height: 105,
    pins: [
      // Digital Pins (Top)
      { name: 'SCL', type: 'digital', position: { x: 10, y: 27.5 } },
      { name: 'SDA', type: 'digital', position: { x: 18, y: 27.5 } },
      { name: 'AREF', type: 'analog', position: { x: 26, y: 27.5 } },
      { name: 'GND', type: 'ground', position: { x: 34, y: 27.5 } },
      { name: 'D13', type: 'digital', position: { x: 42, y: 27.5 } }, 
      { name: 'D12', type: 'digital', position: { x: 50, y: 27.5 } },
      { name: 'D11', type: 'digital', position: { x: 58, y: 27.5 } }, 
      { name: 'D10', type: 'digital', position: { x: 66, y: 27.5 } },
      { name: 'D9', type: 'digital', position: { x: 74, y: 27.5 } }, 
      { name: 'D8', type: 'digital', position: { x: 82, y: 27.5 } },
      { name: 'D7', type: 'digital', position: { x: 90, y: 27.5 } },
      { name: 'D6', type: 'digital', position: { x: 98, y: 27.5 } },
      { name: 'D5', type: 'digital', position: { x: 106, y: 27.5 } },
      { name: 'D4', type: 'digital', position: { x: 114, y: 27.5 } },
      { name: 'D3', type: 'digital', position: { x: 122, y: 27.5 } },
      { name: 'D2', type: 'digital', position: { x: 130, y: 27.5 } },
      // Power/Analog Pins (Bottom)
      { name: 'A0', type: 'analog', position: { x: 93, y: 82.5 } }, 
      { name: 'A1', type: 'analog', position: { x: 101, y: 82.5 } },
      { name: 'A2', type: 'analog', position: { x: 109, y: 82.5 } }, 
      { name: 'A3', type: 'analog', position: { x: 117, y: 82.5 } },
      { name: 'A4', type: 'analog', position: { x: 125, y: 82.5 } }, 
      { name: 'A5', type: 'analog', position: { x: 133, y: 82.5 } },
      { name: 'IOREF', type: 'power', position: { x: 10, y: 82.5 } },
      { name: 'RESET', type: 'signal', position: { x: 18, y: 82.5 } },
      { name: '3.3V', type: 'power', position: { x: 26, y: 82.5 } },
      { name: '5V', type: 'power', position: { x: 34, y: 82.5 } }, 
      { name: 'GND_1', type: 'ground', position: { x: 42, y: 82.5 } },
      { name: 'GND_2', type: 'ground', position: { x: 50, y: 82.5 } },
      { name: 'Vin', type: 'power', position: { x: 58, y: 82.5 } },
      // Extra pins (TX/RX not on main header)
      { name: 'D1', type: 'digital', position: { x: 138, y: 45 } },
      { name: 'D0', type: 'digital', position: { x: 138, y: 55 } },
    ],
    defaultProperties: { model: 'Uno R3', voltage: 5.0, code: defaultArduinoCode },
  },
  {
    type: ComponentType.Breadboard, name: 'Breadboard', icon: Grid3x3, width: 400, height: 300,
    pins: generateBreadboardPins(),
    defaultProperties: {},
  },
  {
    type: ComponentType.LED, name: 'LED', icon: Lightbulb, width: 40, height: 60,
    pins: [
      { name: 'Anode', type: 'signal', position: { x: 10, y: 58 } },
      { name: 'Cathode', type: 'signal', position: { x: 30, y: 58 } },
    ],
    defaultProperties: { color: '#ef4444', forwardVoltage: 2.0 }, // Red
  },
  {
    type: ComponentType.Resistor, name: 'Resistor', icon: Minus, width: 80, height: 20,
    pins: [
      { name: 'Pin 1', type: 'signal', position: { x: 2, y: 10 } },
      { name: 'Pin 2', type: 'signal', position: { x: 78, y: 10 } },
    ],
    defaultProperties: { resistance: 220 },
  },
  {
    type: ComponentType.Button, name: 'Button', icon: ToggleRight, width: 30, height: 30,
    pins: [
        { name: 'Terminal 1A', type: 'signal', position: { x: 5, y: 28 } },
        { name: 'Terminal 1B', type: 'signal', position: { x: 25, y: 28 } },
        { name: 'Terminal 2A', type: 'signal', position: { x: 5, y: 2 } },
        { name: 'Terminal 2B', type: 'signal', position: { x: 25, y: 2 } },
    ],
    defaultProperties: {},
  },
  {
    type: ComponentType.TMP36, name: 'TMP36 Sensor', icon: Thermometer, width: 40, height: 30,
    pins: [
        { name: 'Vs', type: 'power', position: { x: 5, y: 28 } },
        { name: 'Vout', type: 'analog', position: { x: 20, y: 28 } },
        { name: 'GND', type: 'ground', position: { x: 35, y: 28 } },
    ],
    defaultProperties: { temperature: 25 },
  },
  {
    type: ComponentType.DHT22, name: 'DHT22 Sensor', icon: Thermometer, width: 40, height: 50,
    pins: [
        { name: 'VCC', type: 'power', position: { x: 5, y: 48 } },
        { name: 'Data', type: 'digital', position: { x: 15, y: 48 } },
        { name: 'NC', type: 'signal', position: { x: 25, y: 48 } },
        { name: 'GND', type: 'ground', position: { x: 35, y: 48 } },
    ],
    defaultProperties: { temperature: 25, humidity: 50 },
  },
  {
    type: ComponentType.UltrasonicSensor, name: 'Ultrasonic Sensor', icon: Waves, width: 70, height: 40,
    pins: [
        { name: 'VCC', type: 'power', position: { x: 5, y: 38 } },
        { name: 'Trig', type: 'digital', position: { x: 23, y: 38 } },
        { name: 'Echo', type: 'digital', position: { x: 41, y: 38 } },
        { name: 'GND', type: 'ground', position: { x: 59, y: 38 } },
    ],
    defaultProperties: { distance: 50 },
  },
  {
    type: ComponentType.Servo, name: 'Servo Motor', icon: GaugeCircle, width: 50, height: 40,
    pins: [
        { name: 'Signal', type: 'digital', position: { x: 10, y: 38 } },
        { name: 'VCC', type: 'power', position: { x: 25, y: 38 } },
        { name: 'GND', type: 'ground', position: { x: 40, y: 38 } },
    ],
    defaultProperties: { angle: 90, minAngle: 0, maxAngle: 180 },
  },
  {
    type: ComponentType.Buzzer, name: 'Buzzer', icon: Volume2, width: 30, height: 30,
    pins: [
        { name: 'Positive', type: 'signal', position: { x: 5, y: 28 } },
        { name: 'Negative', type: 'signal', position: { x: 25, y: 28 } },
    ],
    defaultProperties: { frequency: 2000 },
  },
  {
    type: ComponentType.LDR, name: 'LDR Sensor', icon: Sun, width: 30, height: 40,
     pins: [
        { name: 'VCC', type: 'power', position: { x: 5, y: 38 } },
        { name: 'Out', type: 'analog', position: { x: 15, y: 38 } },
        { name: 'GND', type: 'ground', position: { x: 25, y: 38 } },
    ],
    defaultProperties: { lightLevel: 50 },
  },
  {
    type: ComponentType.Potentiometer, name: 'Potentiometer', icon: SlidersHorizontal, width: 40, height: 40,
    pins: [
        { name: 'Terminal 1', type: 'signal', position: { x: 5, y: 38 } },
        { name: 'Wiper', type: 'analog', position: { x: 20, y: 38 } },
        { name: 'Terminal 2', type: 'signal', position: { x: 35, y: 38 } },
    ],
    defaultProperties: { resistance: 10000, position: 0.5 },
  },
  {
    type: ComponentType.Capacitor, name: 'Capacitor', icon: Zap, width: 30, height: 50,
    pins: [
      { name: 'Positive', type: 'signal', position: { x: 8, y: 48 } },
      { name: 'Negative', type: 'signal', position: { x: 22, y: 48 } },
    ],
    defaultProperties: { capacitance: 100, unit: 'uF' },
  },
  {
    type: ComponentType.Diode, name: 'Diode', icon: Zap, width: 60, height: 20,
    pins: [
      { name: 'Anode', type: 'signal', position: { x: 2, y: 10 } },
      { name: 'Cathode', type: 'signal', position: { x: 58, y: 10 } },
    ],
    defaultProperties: { forwardVoltage: 0.7 },
  },
];

export const ComponentLibrary: React.FC = () => {
  const addComponent = useCircuitStore((s) => s.addComponent);
  const canvasState = useCircuitStore((s) => s.canvasState);
  
  const handleAddComponent = (template: ComponentTemplate) => {
    // Add component to the center of the current view
    const container = document.getElementById('circuit-canvas-container');
    if (!container) {
      addComponent(template, { x: 200, y: 200 });
      return;
    }

    const viewCenterX = (container.clientWidth / 2 - canvasState.offset.x) / canvasState.scale;
    const viewCenterY = (container.clientHeight / 2 - canvasState.offset.y) / canvasState.scale;
    addComponent(template, {x: viewCenterX, y: viewCenterY });
  };

  return (
    <div className="w-64 bg-gray-800 p-4 space-y-4 overflow-y-auto">
      <h2 className="text-xl font-bold text-gray-200">Components</h2>
      <div className="grid grid-cols-2 gap-4">
        {componentTemplates.map((template) => (
          <button
            key={template.type}
            onClick={() => handleAddComponent(template)}
            className="flex flex-col items-center p-2 bg-gray-700 rounded-lg hover:bg-gray-600 transition-colors"
          >
            <template.icon className="w-8 h-8 text-cyan-400 mb-2" />
            <span className="text-xs text-center text-gray-300">{template.name}</span>
          </button>
        ))}
      </div>
    </div>
  );
};