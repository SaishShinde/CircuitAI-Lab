

import React from 'react';
import { Settings, Trash2 } from 'lucide-react';
import { useCircuitStore } from '../store/circuitStore';
import { CircuitComponent } from '../types/circuit';

const PropertyInput: React.FC<{ label: string, value: any, onChange: (value: any) => void }> = ({ label, value, onChange }) => {
    const handleChange = (e: React.ChangeEvent<HTMLInputElement>) => {
        const val = e.target.value;
        onChange(typeof value === 'number' ? parseFloat(val) || 0 : val);
    };

    return (
        <div>
            <label className="text-xs text-gray-400">{label}</label>
            <input
                type={typeof value === 'number' ? 'number' : 'text'}
                value={value}
                onChange={handleChange}
                className="w-full p-1 bg-gray-900 border border-gray-600 rounded-md text-sm"
            />
        </div>
    );
};


export const PropertyPanel: React.FC = () => {
    const { selectedComponentId, components, updateComponentProperty, removeComponent } = useCircuitStore();
    const selectedComponent = components.find(c => c.id === selectedComponentId);
    
    const handleRemove = () => {
        if(selectedComponentId) {
            removeComponent(selectedComponentId);
        }
    }

    if (!selectedComponent) {
        return (
            <div className="flex-1 bg-gray-800 p-4 flex items-center justify-center text-gray-500">
                <p>Select a component to see its properties.</p>
            </div>
        );
    }
    
    return (
        <div className="flex-1 bg-gray-800 p-4 overflow-y-auto">
            <div className="flex justify-between items-center mb-4">
                 <h3 className="text-lg font-bold flex items-center"><Settings className="w-5 h-5 mr-2" /> Properties</h3>
                 <button onClick={handleRemove} className="p-1 text-red-400 hover:text-red-300 hover:bg-red-900 rounded">
                    <Trash2 size={18}/>
                 </button>
            </div>
           
            <div className="space-y-4">
                <div>
                    <p className="text-xs text-gray-400">Component</p>
                    <p className="font-semibold">{selectedComponent.name}</p>
                </div>
                <div>
                    <p className="text-xs text-gray-400">Type</p>
                    <p>{selectedComponent.type}</p>
                </div>
                {Object.entries(selectedComponent.properties)
                    .filter(([key]) => key !== 'code')
                    .map(([key, value]) => {
                        const valueType = typeof value;

                        // Handle primitive types with a dedicated input component
                        if (valueType === 'string' || valueType === 'number' || valueType === 'boolean') {
                            return (
                                <PropertyInput
                                    key={key}
                                    label={key.charAt(0).toUpperCase() + key.slice(1)}
                                    value={value}
                                    onChange={(newValue) => updateComponentProperty(selectedComponent.id, key, newValue)}
                                />
                            );
                        }
                        
                        // Handle complex types (objects, arrays) by displaying them as JSON
                        if (value !== null && value !== undefined) {
                            return (
                                <div key={key}>
                                    <label className="text-xs text-gray-400">{key.charAt(0).toUpperCase() + key.slice(1)}</label>
                                    <pre className="mt-1 w-full p-2 bg-gray-900 border border-gray-600 rounded-md text-xs text-yellow-300 overflow-x-auto">
                                        {JSON.stringify(value, null, 2)}
                                    </pre>
                                </div>
                            );
                        }

                        // Don't render anything for null or undefined properties
                        return null;
                 })}
                
                <h4 className="text-md font-bold pt-4 border-t border-gray-700">Pins</h4>
                <ul className="text-sm space-y-1">
                    {selectedComponent.pins.map(pin => (
                        <li key={pin.id} className="flex justify-between items-center">
                            <span className="text-gray-300">{pin.name}</span>
                            <span className="text-xs bg-gray-700 px-2 py-0.5 rounded-full">{pin.type}</span>
                        </li>
                    ))}
                </ul>
            </div>
        </div>
    );
};
