

import React, { useRef, useState, useEffect, useCallback } from 'react';
import { Stage, Layer, Rect, Circle, Line, Text, Group, Shape } from 'react-konva';
import Konva from 'konva';
import { useCircuitStore } from '../store/circuitStore';
import { useSimulationStore } from '../store/simulationStore';
import { CircuitComponent, ComponentPin, ComponentType } from '../types/circuit';

const GRID_SIZE = 20;

const getPinVoltageColor = (voltage: number | undefined): string => {
    if (voltage === undefined) return 'gray';
    if (voltage > 3) return '#22c55e'; // green-500
    if (voltage > 0.1) return '#facc15'; // yellow-400
    if (voltage <= 0.1) return '#3b82f6'; // blue-500
    return 'gray';
};

export const CircuitCanvas: React.FC = () => {
    const { components, wires, canvasState, setCanvasState, selectComponent, addWire, updateComponent, selectedComponentId, updateComponentProperty } = useCircuitStore();
    const { isRunning, simulationState } = useSimulationStore();
    const stageRef = useRef<Konva.Stage>(null);
    const [size, setSize] = useState({ width: 0, height: 0 });
    
    const [connectingWire, setConnectingWire] = useState<{ pin: { componentId: string; pinId: string; }; fromPos: { x: number; y: number; }; } | null>(null);
    const [mousePos, setMousePos] = useState({ x: 0, y: 0 });
    const [hoveredPin, setHoveredPin] = useState<string | null>(null);

    useEffect(() => {
        const container = document.getElementById('circuit-canvas-container');
        if (!container) return;
    
        // Use ResizeObserver for more efficient and precise container size detection.
        // This helps prevent the "ResizeObserver loop" error by avoiding chains of resize events.
        const observer = new ResizeObserver(entries => {
            const entry = entries[0];
            if (entry) {
                const { width, height } = entry.contentRect;
                setSize(currentSize => {
                    if (currentSize.width !== width || currentSize.height !== height) {
                        return { width, height };
                    }
                    return currentSize;
                });
            }
        });
    
        observer.observe(container);
    
        // Clean up the observer when the component unmounts.
        return () => observer.disconnect();
    }, []);

    const handleWheel = (e: Konva.KonvaEventObject<WheelEvent>) => {
        e.evt.preventDefault();
        const stage = stageRef.current;
        if (!stage) return;

        const oldScale = stage.scaleX();
        const pointer = stage.getPointerPosition();
        if (!pointer) return;
        
        const mousePointTo = {
            x: (pointer.x - stage.x()) / oldScale,
            y: (pointer.y - stage.y()) / oldScale,
        };

        const newScale = e.evt.deltaY > 0 ? oldScale * 0.95 : oldScale * 1.05;
        
        setCanvasState({
            scale: newScale,
            offset: {
                x: pointer.x - mousePointTo.x * newScale,
                y: pointer.y - mousePointTo.y * newScale,
            }
        });
    };

    const handleMouseMove = (e: Konva.KonvaEventObject<MouseEvent>) => {
        const stage = e.target.getStage();
        if (stage && connectingWire) {
            const pointer = stage.getPointerPosition();
            if(pointer) {
                setMousePos({
                    x: (pointer.x - stage.x()) / stage.scaleX(),
                    y: (pointer.y - stage.y()) / stage.scaleY(),
                });
            }
        }
    };
    
    const handleStageClick = (e: Konva.KonvaEventObject<MouseEvent>) => {
      // If the direct click target is the Stage itself, it's a background click.
      if (e.target.getClassName() === 'Stage') {
        selectComponent(null);
        setConnectingWire(null); // Cancel wire connection
      }
    };

    const allComponents = useCircuitStore(s => s.components);
    const componentMap = React.useMemo(() => new Map<string, CircuitComponent>(allComponents.map(c => [c.id, c])), [allComponents]);
    
    const ComponentRenderer: React.FC<{ component: CircuitComponent }> = ({ component }) => {
        const isSelected = selectedComponentId === component.id;
        const compState = simulationState.componentStates.get(component.id);

        const handlePinMouseDown = (e: Konva.KonvaEventObject<MouseEvent>, pin: ComponentPin) => {
            e.cancelBubble = true;
            const { id: componentId } = component;
            const { id: pinId } = pin;

            if (connectingWire) {
                if (connectingWire.pin.componentId !== componentId || connectingWire.pin.pinId !== pinId) {
                    addWire({ from: connectingWire.pin, to: { componentId, pinId }});
                }
                setConnectingWire(null);
            } else {
                const stage = e.target.getStage();
                if (!stage) return;
                const fromPos = {
                    x: component.position.x + pin.position.x,
                    y: component.position.y + pin.position.y,
                };
                setConnectingWire({ pin: { componentId, pinId }, fromPos });
                const pointer = stage.getPointerPosition();
                 if(pointer) {
                    setMousePos({
                        x: (pointer.x - stage.x()) / stage.scaleX(),
                        y: (pointer.y - stage.y()) / stage.scaleY(),
                    });
                }
            }
        };

        const renderComponentShape = () => {
            switch (component.type) {
                case ComponentType.ArduinoUno:
                    const d13State = isRunning && compState?.pinStates?.get(13);
                    return <Group>
                      {/* Main PCB */}
                      <Rect width={140} height={90} fill="#1e3a8a" cornerRadius={8} shadowColor="black" shadowBlur={5} shadowOpacity={0.3} />
                      
                      {/* Mounting holes */}
                      <Circle x={5} y={5} radius={3} fill="#fbbf24" />
                      <Circle x={135} y={5} radius={3} fill="#fbbf24" />
                      <Circle x={5} y={85} radius={3} fill="#fbbf24" />
                      <Circle x={135} y={85} radius={3} fill="#fbbf24" />
                      
                      {/* USB connector */}
                      <Rect x={-5} y={30} width={15} height={30} fill="#9ca3af" cornerRadius={2} />
                      <Rect x={-3} y={32} width={11} height={26} fill="#1a1a1a" />
                      
                      {/* Barrel Jack */}
                      <Rect x={15} y={65} width={15} height={15} fill="#6b7280" cornerRadius={2}/>
                      <Circle x={22.5} y={72.5} radius={5} fill="#1a1a1a" />
                      
                      {/* Reset button */}
                      <Circle x={15} y={15} radius={4} fill="#ef4444" />
                      
                      {/* Power LED */}
                      <Circle x={105} y={60} radius={2} fill="#10b981" />
                      
                      {/* L LED */}
                      <Circle x={38} y={15} radius={2} fill="#10b981" fillEnabled={!d13State} />
                      {d13State && (
                        <Circle x={38} y={15} radius={3} fill="#10b981" opacity={0.8} shadowColor="#10b981" shadowBlur={8} />
                      )}

                      {/* ATmega328P microcontroller */}
                      <Rect x={45} y={40} width={50} height={18} fill="#1a1a1a" stroke="#374151" strokeWidth={0.5} />
                      
                      {/* Digital pins header */}
                      <Rect y={20} width={140} height={15} fill="#1a1a1a" />
                      <Text x={8} y={21} text="SCL SDA AREF GND 13 12 11 10" fontSize={7} fill="#fff" letterSpacing={-0.2}/>
                      <Text x={78} y={28} text="9  8  7  6  5  4  3  2" fontSize={7} fill="#fff" letterSpacing={2}/>
                      
                      {/* Power/Analog pins header */}
                      <Rect y={75} width={140} height={15} fill="#1a1a1a" />
                      <Text x={8} y={76} text="IOREF RST 3.3V 5V GND GND Vin" fontSize={7} fill="#fff" letterSpacing={-0.2} width={80}/>
                      <Text x={92} y={83} text="A0 A1 A2 A3 A4 A5" fontSize={7} fill="#fff" letterSpacing={1.2}/>
                      
                      {/* Support components */}
                      <Rect x={15} y={30} width={8} height={3} fill="#6b7280" />
                      <Rect x={25} y={35} width={6} height={2} fill="#6b7280" />
                      <Circle x={30} y={65} radius={5} fill="#9ca3af" />
                      <Circle x={40} y={70} radius={5} fill="#9ca3af" />
                      <Rect x={12} y={50} width={12} height={4} fill="#cbd5e1" />
                      
                      {/* Board labels */}
                      <Text x={35} y={2} text="ARDUINO" fontSize={10} fontStyle="bold" fill="#fff" />
                      <Text x={95} y={4} text="UNO" fontSize={8} fill="#fff" />
                      <Text y={35} x={40} text="DIGITAL (PWM~)" fontSize={7} fill="#9ca3af" />
                      <Text y={91} x={25} text="POWER" fontSize={7} fill="#9ca3af" />
                      <Text y={91} x={100} text="ANALOG IN" fontSize={7} fill="#9ca3af" />
                      <Text y={45} x={115} text="TX >" fill="#9ca3af" fontSize={6} />
                      <Text y={55} x={115} text="RX <" fill="#9ca3af" fontSize={6} />
                    </Group>;
                case ComponentType.Breadboard:
                  return (
                    <Group>
                      {/* Main board */}
                      <Rect width={400} height={300} fill="#f3f4f6" stroke="#4b5563" strokeWidth={2} cornerRadius={5} shadowColor="black" shadowBlur={5} shadowOpacity={0.2} />
                      <Rect x={10} y={40} width={380} height={220} fill="#e5e7eb" />
                      
                      {/* Power rails */}
                      <Line points={[10, 15, 390, 15]} stroke="#ef4444" strokeWidth={3} />
                      <Line points={[10, 25, 390, 25]} stroke="#3b82f6" strokeWidth={3} />
                      <Line points={[10, 275, 390, 275]} stroke="#3b82f6" strokeWidth={3} />
                      <Line points={[10, 285, 390, 285]} stroke="#ef4444" strokeWidth={3} />

                      {/* Terminal strips - Holes */}
                      {Array.from({ length: 30 }).map((_, col) => (
                        <React.Fragment key={`col-${col}`}>
                          {/* Top section */}
                          {Array.from({ length: 5 }).map((_, row) => (
                            <Circle key={`hole-top-${col}-${row}`} x={20 + col * 12} y={50 + row * 20} radius={2.5} fill="#1f2937" />
                          ))}
                          {/* Bottom section */}
                           {Array.from({ length: 5 }).map((_, row) => (
                            <Circle key={`hole-bot-${col}-${row}`} x={20 + col * 12} y={160 + row * 20} radius={2.5} fill="#1f2937" />
                          ))}
                        </React.Fragment>
                      ))}
                       {/* Power rail holes */}
                       {Array.from({ length: 60 }).map((_, i) => (
                          <React.Fragment key={`pwr-hole-${i}`}>
                             <Circle x={20 + i * 6.1} y={15} radius={2} fill="#1f2937" />
                             <Circle x={20 + i * 6.1} y={25} radius={2} fill="#1f2937" />
                             <Circle x={20 + i * 6.1} y={275} radius={2} fill="#1f2937" />
                             <Circle x={20 + i * 6.1} y={285} radius={2} fill="#1f2937" />
                           </React.Fragment>
                       ))}
                      
                      {/* Labels */}
                      {Array.from({ length: 6 }).map((_, i) => (
                          <Text key={`num-${i}`} text={`${i * 5 + 1}`} x={16 + (i*5) * 12} y={38} fontSize={8} fill="#6b7280" />
                      ))}
                       {['A', 'B', 'C', 'D', 'E'].map((letter, i) => (
                           <Text key={`row-top-${i}`} text={letter} x={3} y={46 + i * 20} fontSize={8} fill="#6b7280" />
                       ))}
                       {['F', 'G', 'H', 'I', 'J'].map((letter, i) => (
                           <Text key={`row-bot-${i}`} text={letter} x={3} y={156 + i * 20} fontSize={8} fill="#6b7280" />
                       ))}
                    </Group>
                  );
                case ComponentType.LED:
                    const ledOn = isRunning && compState?.on;
                    const ledColor = component.properties.color || '#ef4444';
                    return <Group>
                        <Line points={[10, 58, 10, 40]} stroke="#9ca3af" strokeWidth={2} />
                        <Line points={[30, 58, 30, 40]} stroke="#9ca3af" strokeWidth={2} />
                        <Rect x={5} y={35} width={30} height={10} fill="#6b7280" cornerRadius={[0,0,5,5]}/>
                        <Circle x={20} y={20} radius={18} fill={ledOn ? ledColor : '#374151'} stroke={ledOn ? ledColor : '#4b5563'} strokeWidth={1}
                            shadowColor={ledOn ? ledColor : undefined} shadowBlur={ledOn ? 25 : 0} shadowOpacity={ledOn ? 1 : 0}
                        />
                        <Circle x={20} y={20} radius={18} fill="rgba(255,255,255,0.2)" listening={false} />
                    </Group>;
                case ComponentType.Resistor:
                    return <Group>
                        <Line points={[0, 10, 15, 10]} stroke="#9ca3af" strokeWidth={1.5} />
                        <Rect x={15} y={2} width={50} height={16} fill="#bfb393" stroke="#a99d80" strokeWidth={0.5} cornerRadius={8}/>
                        <Rect x={25} y={2} width={4} height={16} fill="#a52a2a" />
                        <Rect x={35} y={2} width={4} height={16} fill="#000" />
                        <Rect x={45} y={2} width={4} height={16} fill="#ff0000" />
                        <Rect x={55} y={2} width={4} height={16} fill="#c9b037" />
                        <Line points={[65, 10, 80, 10]} stroke="#9ca3af" strokeWidth={1.5} />
                    </Group>;
                case ComponentType.Button:
                    const pressed = compState?.pressed;
                    return <Group
                        onClick={() => updateComponentProperty(component.id, 'pressed', !pressed)}
                        onTap={() => updateComponentProperty(component.id, 'pressed', !pressed)}
                    >
                        <Rect width={30} height={30} fill="#1a1a1a" cornerRadius={3} />
                        <Line points={[5, 2, 5, 28]} stroke="#6b7280" strokeWidth={1.5} />
                        <Line points={[25, 2, 25, 28]} stroke="#6b7280" strokeWidth={1.5} />
                        <Circle x={15} y={15} radius={10} fill={pressed ? "#ef4444" : "#4b5563"} 
                           shadowColor={pressed ? "#ef4444" : undefined} shadowBlur={pressed ? 8 : 0}
                        />
                    </Group>;
                case ComponentType.Capacitor:
                     return <Group>
                        <Line points={[8, 48, 8, 30]} stroke="#9ca3af" strokeWidth={1.5} />
                        <Line points={[22, 48, 22, 30]} stroke="#9ca3af" strokeWidth={1.5} />
                        <Rect x={2} y={2} width={26} height={30} fill="#1a1a1a" cornerRadius={13} />
                        <Rect x={2} y={2} width={10} height={30} fill="#6b7280" cornerRadius={[13,0,0,13]} />
                        <Text x={15} y={12} text="+" fill="#e5e7eb" fontSize={10} fontStyle="bold" />
                    </Group>;
                case ComponentType.Diode:
                    return <Group>
                        <Line points={[0, 10, 10, 10]} stroke="#9ca3af" strokeWidth={1.5} />
                        <Rect x={10} y={4} width={40} height={12} fill="#1a1a1a" cornerRadius={6}/>
                        <Rect x={42} y={4} width={5} height={12} fill="#cbd5e1" cornerRadius={[0,6,6,0]}/>
                        <Line points={[50, 10, 60, 10]} stroke="#9ca3af" strokeWidth={1.5} />
                    </Group>;
                case ComponentType.DHT22:
                    const temp = (isRunning && compState?.temperature !== undefined) ? compState.temperature : component.properties.temperature || 25;
                    const humidity = (isRunning && compState?.humidity !== undefined) ? compState.humidity : component.properties.humidity || 50;
                    return <>
                        <Line points={[5, 48, 5, 40]} stroke="#888" strokeWidth={1.5} />
                        <Line points={[15, 48, 15, 40]} stroke="#888" strokeWidth={1.5} />
                        <Line points={[25, 48, 25, 40]} stroke="#888" strokeWidth={1.5} />
                        <Line points={[35, 48, 35, 40]} stroke="#888" strokeWidth={1.5} />
                        <Rect width={40} height={40} fill="#fff" cornerRadius={5} />
                        <Rect x={5} y={5} width={30} height={20} fill="#ddd" />
                        <Text x={8} y={28} text="DHT22" fill="#333" fontSize={10}/>
                        {isRunning && <Text x={2} y={2} text={`${temp.toFixed(1)}°C ${humidity.toFixed(0)}%`} fill="#333" fontSize={8} />}
                    </>;
                case ComponentType.UltrasonicSensor:
                    const distance = (isRunning && compState?.distance !== undefined) ? compState.distance : component.properties.distance || 50;
                    return <>
                        <Rect width={70} height={38} fill="#0077c2" cornerRadius={5} />
                        <Circle x={20} y={15} radius={12} fill="#333" />
                        <Circle x={50} y={15} radius={12} fill="#333" />
                        <Text x={25} y={28} text="HC-SR04" fill="white" fontSize={8} />
                        {isRunning && <Text x={25} y={2} text={`${distance.toFixed(0)} cm`} fill="white" fontSize={8} />}
                    </>;
                case ComponentType.Servo:
                    const currentAngle = (isRunning && compState?.angle !== undefined)
                        ? compState.angle
                        : component.properties.angle || 90;
                    const angleRad = (currentAngle || 0) * (Math.PI / 180);
                    return <>
                        <Rect width={50} height={38} fill="#0077c2" cornerRadius={3} />
                        <Rect x={15} y={10} width={20} height={10} fill="#fff" />
                        <Line points={[25, 15, 25 + Math.cos(angleRad) * 25, 15 - Math.sin(angleRad) * 25]} stroke="#eee" strokeWidth={5} lineCap='round' />
                        {isRunning && <Text x={18} y={2} text={`${currentAngle.toFixed(0)}°`} fill="white" fontSize={8} />}
                    </>;
                case ComponentType.Buzzer:
                     return <>
                        <Line points={[5, 28, 5, 20]} stroke="#888" strokeWidth={1.5} />
                        <Line points={[25, 28, 25, 20]} stroke="#888" strokeWidth={1.5} />
                        <Circle x={15} y={15} radius={14} fill={compState?.active ? "#444" : "#222"} stroke="#666" strokeWidth={2} 
                            shadowColor={compState?.active ? 'white' : undefined} shadowBlur={compState?.active ? 10 : 0}
                        />
                        <Circle x={15} y={15} radius={4} fill="#111" />
                        {compState?.active && <Text x={3} y={10} text="BEEP" fill="white" fontSize={8} />}
                    </>;
                case ComponentType.LDR:
                    const lightLevel = (isRunning && compState?.lightLevel !== undefined) ? compState.lightLevel : component.properties.lightLevel || 50;
                    return <>
                        <Line points={[5, 38, 5, 25]} stroke="#888" strokeWidth={1.5} />
                        <Line points={[15, 38, 15, 25]} stroke="#888" strokeWidth={1.5} />
                        <Line points={[25, 38, 25, 25]} stroke="#888" strokeWidth={1.5} />
                        <Rect width={30} height={30} fill="#333" cornerRadius={3} />
                        <Circle x={15} y={15} radius={10} fill="#ffd700" />
                         <Shape sceneFunc={(context, shape) => {
                            context.beginPath();
                            context.moveTo(5, 15); context.lineTo(25, 15);
                            context.moveTo(10, 10); context.lineTo(20, 20);
                            context.moveTo(10, 20); context.lineTo(20, 10);
                            context.strokeShape(shape);
                        }} stroke="#333" strokeWidth={1} />
                        {isRunning && <Text x={2} y={2} text={`L: ${lightLevel.toFixed(0)}%`} fill="white" fontSize={8} />}
                    </>;
                case ComponentType.Potentiometer:
                    const potAngle = (component.properties.position - 0.5) * 270 * (Math.PI / 180);
                    return <>
                        <Rect width={40} height={38} fill="#0077c2" cornerRadius={3} />
                        <Circle x={20} y={15} radius={12} fill="#ddd" />
                        <Line points={[20, 15, 20 + Math.cos(potAngle) * 10, 15 + Math.sin(potAngle) * 10]} stroke="black" strokeWidth={2} />
                    </>;
                case ComponentType.TMP36:
                    return <Rect width={40} height={30} fill="#333" cornerRadius={5} />;
                case ComponentType.Battery:
                    return <>
                        <Rect width={50} height={80} fill="#444" cornerRadius={5} />
                        <Rect x={15} y={-5} width={20} height={5} fill="#666" cornerRadius={[2,2,0,0]} />
                    </>;
                default:
                    return <Rect width={component.width} height={component.height} fill="purple" />;
            }
        };

        return (
            <Group
                x={component.position.x}
                y={component.position.y}
                draggable
                onDragStart={(e) => {
                  e.cancelBubble = true; // Prevents stage from dragging
                }}
                onDragEnd={(e) => {
                  updateComponent(component.id, { position: e.target.position() });
                }}
                onClick={(e) => {
                  e.cancelBubble = true;
                  selectComponent(component.id);
                }}
                onTap={() => selectComponent(component.id)}
            >
                {renderComponentShape()}
                {isSelected && <Rect width={component.width} height={component.height} stroke="#0ea5e9" strokeWidth={2 / useCircuitStore.getState().canvasState.scale} cornerRadius={10} listening={false} />}
                {component.pins.map(pin => {
                    const voltage = simulationState.voltages.get(pin.id);
                    const isConnecting = connectingWire?.pin.pinId === pin.id;
                    const isHovered = hoveredPin === pin.id;
                    return (
                        <Circle 
                            key={pin.id} x={pin.position.x} y={pin.position.y} 
                            radius={(isHovered || isConnecting) ? 6 : 4} 
                            fill={getPinVoltageColor(voltage)}
                            stroke={isConnecting ? 'white' : (isHovered ? '#0ea5e9' : undefined)}
                            strokeWidth={isConnecting || isHovered ? 2 / canvasState.scale : 0}
                            onMouseEnter={(e) => {
                                e.target.getStage()!.container().style.cursor = 'crosshair';
                                setHoveredPin(pin.id);
                            }}
                            onMouseLeave={(e) => {
                                e.target.getStage()!.container().style.cursor = 'default';
                                setHoveredPin(null);
                            }}
                            onMouseDown={(e) => handlePinMouseDown(e, pin)}
                        />
                    )
                })}
            </Group>
        );
    };

    return (
        <div id="circuit-canvas-container" className="flex-1 h-full bg-gray-900 overflow-hidden">
            <Stage
                width={size.width}
                height={size.height}
                scaleX={canvasState.scale}
                scaleY={canvasState.scale}
                x={canvasState.offset.x}
                y={canvasState.offset.y}
                onWheel={handleWheel}
                draggable
                onDragEnd={(e) => setCanvasState({ offset: e.target.position() })}
                ref={stageRef}
                onClick={handleStageClick}
                onMouseMove={handleMouseMove}
            >
                <Layer>
                    <Rect x={-10000} y={-10000} width={20000} height={20000} fill="#1a202c" />
                    {Array.from({ length: 1000 }).map((_, i) => (
                        <React.Fragment key={i}>
                            <Line points={[-10000, i * GRID_SIZE - 10000, 10000, i * GRID_SIZE - 10000]} stroke="#2d3748" strokeWidth={0.5} />
                            <Line points={[i * GRID_SIZE - 10000, -10000, i * GRID_SIZE - 10000, 10000]} stroke="#2d3748" strokeWidth={0.5} />
                        </React.Fragment>
                    ))}
                </Layer>
                <Layer>
                    {wires.map(wire => {
                        const fromComp = componentMap.get(wire.from.componentId);
                        const toComp = componentMap.get(wire.to.componentId);
                        if (!fromComp || !toComp) return null;

                        const fromPin = fromComp.pins.find(p => p.id === wire.from.pinId);
                        const toPin = toComp.pins.find(p => p.id === wire.to.pinId);
                        if (!fromPin || !toPin) return null;

                        const fromVoltage = simulationState.voltages.get(wire.from.pinId);
                        const toVoltage = simulationState.voltages.get(wire.to.pinId);
                        const avgVoltage = (fromVoltage !== undefined && toVoltage !== undefined) ? (fromVoltage + toVoltage) / 2 : undefined;
                        
                        const color = isRunning ? getPinVoltageColor(avgVoltage) : '#A0AEC0';

                        return <Line key={wire.id}
                            points={[
                                fromComp.position.x + fromPin.position.x,
                                fromComp.position.y + fromPin.position.y,
                                toComp.position.x + toPin.position.x,
                                toComp.position.y + toPin.position.y,
                            ]}
                            stroke={color} strokeWidth={2} lineCap="round"
                        />
                    })}
                    {connectingWire && (
                        <Line
                            points={[
                                connectingWire.fromPos.x,
                                connectingWire.fromPos.y,
                                mousePos.x,
                                mousePos.y
                            ]}
                            stroke="#60a5fa"
                            strokeWidth={2 / canvasState.scale}
                            dash={[5, 5]}
                            listening={false}
                        />
                    )}
                    {components.map(component => (
                        <ComponentRenderer key={component.id} component={component} />
                    ))}
                </Layer>
            </Stage>
        </div>
    );
};
