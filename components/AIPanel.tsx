

import React, { useState } from 'react';
import { Sparkles, Loader } from 'lucide-react';
import { generateCircuitFromPrompt } from '../services/aiService';
import { useCircuitStore } from '../store/circuitStore';
import { componentTemplates } from './ComponentLibrary';
// Fix: Import LoadableComponent for correct type assertion.
import { ComponentType, CircuitComponent, LoadableComponent } from '../types/circuit';

export const AIPanel: React.FC = () => {
    const [prompt, setPrompt] = useState('A traffic light system');
    const [isGenerating, setIsGenerating] = useState(false);
    const [error, setError] = useState<string | null>(null);
    const loadCircuit = useCircuitStore(s => s.loadCircuit);
    
    // Create a map from ComponentType enum to the full template for quick lookups
    const templateMap = new Map(componentTemplates.map(t => [t.type, t]));

    const handleGenerate = async () => {
        if (!prompt) return;
        setIsGenerating(true);
        setError(null);
        try {
            const { components: aiComponents, wires: aiWires } = await generateCircuitFromPrompt(prompt);
            
            const fullComponents = aiComponents.map(comp => {
                const template = templateMap.get(comp.type);
                if (!template) {
                    console.warn(`Unknown component type from AI: ${comp.type}`);
                    return null;
                }
                
                // Merge default properties with AI-provided properties.
                // AI properties (like custom code or resistance) will override defaults.
                const mergedProperties = { ...template.defaultProperties, ...comp.properties };

                return {
                    // Start with the AI-provided data
                    ...comp,
                    // Add template data that AI doesn't provide
                    width: template.width,
                    height: template.height,
                    // Use template pins as the source of truth for pin structure
                    pins: template.pins,
                    // Use the merged properties
                    properties: mergedProperties,
                    rotation: 0,
                }
            }).filter(Boolean);

            // Fix: The type of `fullComponents` is now compatible with `LoadableComponent[]`.
            // By using the correct type for the `loadCircuit` function, we avoid type errors
            // downstream that were causing components to be treated as 'unknown'.
            loadCircuit({ components: fullComponents as LoadableComponent[], wires: aiWires });

        } catch (err) {
            setError(err instanceof Error ? err.message : 'An unknown error occurred');
        } finally {
            setIsGenerating(false);
        }
    };

    return (
        <div className="bg-gray-800 p-4 border-b border-gray-700">
            <h3 className="text-lg font-bold mb-2 flex items-center"><Sparkles className="w-5 h-5 mr-2 text-yellow-400" /> AI Circuit Generator</h3>
            <textarea
                value={prompt}
                onChange={(e) => setPrompt(e.target.value)}
                placeholder="e.g., A traffic light system"
                className="w-full h-24 p-2 bg-gray-900 border border-gray-600 rounded-md resize-none focus:outline-none focus:ring-2 focus:ring-cyan-500"
                disabled={isGenerating}
            />
            <button
                onClick={handleGenerate}
                disabled={isGenerating || !prompt}
                className="mt-2 w-full flex justify-center items-center px-4 py-2 bg-cyan-600 rounded-md hover:bg-cyan-500 disabled:bg-gray-600 disabled:cursor-not-allowed transition-colors font-semibold"
            >
                {isGenerating ? <Loader className="w-5 h-5 animate-spin" /> : 'Generate'}
            </button>
            {error && <p className="mt-2 text-sm text-red-400">{error}</p>}
        </div>
    );
};
