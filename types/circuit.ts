
import React from 'react';
import { Icon } from "lucide-react";

export enum ComponentType {
  ArduinoUno = 'arduino-uno',
  LED = 'led',
  Resistor = 'resistor',
  TMP36 = 'tmp36',
  Button = 'button',
  Battery = 'battery',
  // New Components
  Breadboard = 'breadboard',
  DHT22 = 'dht22',
  UltrasonicSensor = 'ultrasonic-sensor',
  Servo = 'servo',
  Buzzer = 'buzzer',
  LDR = 'ldr',
  Potentiometer = 'potentiometer',
  Capacitor = 'capacitor',
  Diode = 'diode',
}

export interface ComponentPin {
  id: string;
  name: string;
  type: 'power' | 'ground' | 'digital' | 'analog' | 'signal';
  position: { x: number; y: number };
}

export interface CircuitComponent {
  id: string;
  type: ComponentType;
  name: string;
  position: { x: number; y: number };
  rotation: number;
  pins: ComponentPin[];
  properties: Record<string, any>;
  width: number;
  height: number;
}

// Fix: Define a type for components loaded from the AI before they have generated IDs.
export type LoadableComponent = Omit<CircuitComponent, 'id' | 'pins'> & {
  pins: Omit<ComponentPin, 'id'>[];
};

export interface Wire {
  id:string;
  from: { componentId: string; pinId: string };
  to: { componentId: string; pinId: string };
  color?: string;
}

export interface ComponentTemplate {
  type: ComponentType;
  name: string;
  icon: React.ElementType;
  width: number;
  height: number;
  pins: Omit<ComponentPin, 'id'>[];
  defaultProperties: Record<string, any>;
}


export interface SimulationState {
  voltages: Map<string, number>; // pinId -> voltage
  currents: Map<string, number>; // wireId -> current
  componentStates: Map<string, any>; // componentId -> state
  time: number;
}
