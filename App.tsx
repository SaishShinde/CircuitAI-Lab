import React, { useEffect, useMemo, useState } from 'react';
import { Play, Pause, Trash, Code, Settings, Sparkles, Zap, ArrowRight } from 'lucide-react';
import { ComponentLibrary } from './components/ComponentLibrary';
import { CircuitCanvas } from './components/CircuitCanvas';
import { PropertyPanel } from './components/PropertyPanel';
import { useCircuitStore } from './store/circuitStore';
import { useSimulationStore } from './store/simulationStore';
import { SimulationEngine } from './services/simulationEngine';
import { CodeEditor } from './components/CodeEditor';
import { AIPromptWindow, Message } from './components/AIPromptWindow';

type RightPanelTab = 'properties' | 'code';

const App: React.FC = () => {
    const { components, wires, clearCircuit } = useCircuitStore();
    const { isRunning, startSimulation, stopSimulation, simulationSpeed, setSpeed } = useSimulationStore();
    
    const [showWorkspace, setShowWorkspace] = useState(false);
    const [showAIPrompt, setShowAIPrompt] = useState(false);
    const [chatMessages, setChatMessages] = useState<Message[]>([]);
    
    const [activeTab, setActiveTab] = useState<RightPanelTab>('properties');

    // By creating the engine with a stable function that calls `getState`, we ensure
    // that there is only ONE instance of the SimulationEngine for the lifetime of the component.
    // The empty dependency array `[]` is crucial.
    const simulationEngine = useMemo(() => new SimulationEngine(
        (state) => useSimulationStore.getState().setSimulationState(state)
    ), []);


    // This effect handles starting the simulation declaratively based on the isRunning flag.
    useEffect(() => {
        if (isRunning) {
            simulationEngine.initialize(components, wires);
            simulationEngine.start();
        }
        // Stopping is handled imperatively in the click handlers (toggleSimulation, handleClear)
        // to prevent race conditions. The effect's cleanup function handles stopping when
        // dependencies change or the component unmounts.
        return () => {
            simulationEngine.stop();
        };
    }, [isRunning, components, wires, simulationEngine]);

    // Separate effect for speed to avoid re-triggering the main lifecycle effect.
    useEffect(() => {
        simulationEngine.setSpeed(simulationSpeed);
    }, [simulationSpeed, simulationEngine]);

    const toggleSimulation = () => {
        if (isRunning) {
            // Stop the engine directly first. This is a synchronous call that will
            // immediately cancel the animation frame and push a cleared state to the UI.
            simulationEngine.stop();
            // Then, update the global state to reflect that the simulation is no longer running.
            stopSimulation();
        } else {
            startSimulation();
        }
    };
    
    const handleClear = () => {
      if(isRunning) {
        // Follow the same robust pattern: stop the engine first, then update the store.
        simulationEngine.stop();
        stopSimulation();
      }
      clearCircuit();
    }

    const Toolbar: React.FC = () => (
         <div className="bg-gray-800 border-b border-gray-700 p-2 flex items-center justify-between z-10">
            <div/>
            <div className="flex items-center space-x-4">
                <button onClick={toggleSimulation} className={`px-4 py-2 rounded-md flex items-center space-x-2 font-semibold ${isRunning ? 'bg-red-600 hover:bg-red-500' : 'bg-green-600 hover:bg-green-500'} transition-colors`}>
                    {isRunning ? <Pause size={18} /> : <Play size={18} />}
                    <span>{isRunning ? 'Stop' : 'Simulate'}</span>
                </button>
                <div className="flex items-center space-x-2">
                    <span className="text-sm">Speed:</span>
                    <input
                        type="range"
                        min="0.1" max="5" step="0.1"
                        value={simulationSpeed}
                        onChange={(e) => setSpeed(parseFloat(e.target.value))}
                        className="w-32"
                    />
                    <span className="text-sm w-10 text-right">{simulationSpeed.toFixed(1)}x</span>
                </div>
                 <button onClick={handleClear} className="p-2 text-gray-300 hover:bg-gray-700 rounded-md" title="Clear Circuit">
                    <Trash size={18} />
                </button>
            </div>
        </div>
    );

    return (
        <div className="app">
             <header className="app-header">
                <div className="logo">
                  <Zap className="logo-icon" />
                  <h1 className="logo-text">CircuitAI Lab</h1>
                </div>
                <div className="header-right">
                  <button className="header-button">Login / Register</button>
                </div>
            </header>

            {!showWorkspace ? (
                 <section className="hero">
                    <svg className="hero-bg" viewBox="0 0 1440 800" fill="none" xmlns="http://www.w3.org/2000/svg">
                      <path d="M1330 800C1330 523.858 1106.14 300 830 300C553.858 300 330 523.858 330 800" stroke="url(#paint0_linear_1_2)" strokeWidth="2" strokeOpacity="0.5"/>
                      <path d="M-110 0C-110 276.142 113.858 500 390 500C666.142 500 890 276.142 890 0" stroke="url(#paint1_linear_1_2)" strokeWidth="2" strokeOpacity="0.5"/>
                      <circle cx="950" cy="200" r="10" fill="#4c1d95" opacity="0.5"/>
                      <circle cx="550" cy="150" r="6" fill="#4c1d95" opacity="0.5"/>
                      <defs>
                        <linearGradient id="paint0_linear_1_2" x1="830" y1="300" x2="830" y2="800" gradientUnits="userSpaceOnUse">
                          <stop stopColor="white" stopOpacity="0.5"/>
                          <stop offset="1" stopColor="white" stopOpacity="0"/>
                        </linearGradient>
                        <linearGradient id="paint1_linear_1_2" x1="390" y1="500" x2="390" y2="0" gradientUnits="userSpaceOnUse">
                          <stop stopColor="white" stopOpacity="0.5"/>
                          <stop offset="1" stopColor="white" stopOpacity="0"/>
                        </linearGradient>
                      </defs>
                    </svg>
                    <div className="hero-content">
                        <div className="hero-text">
                            <h1 className="hero-title">
                                CircuitAI Lab
                            </h1>
                            <p className="hero-subtitle">
                                Leverage generative AI to design, prototype, and simulate complex electronic circuits with unprecedented speed and ease. From concept to simulation in seconds.
                            </p>
                            <button
                                className="hero-button-start"
                                onClick={() => { setShowWorkspace(true); setShowAIPrompt(true); }}
                            >
                                Get Started <ArrowRight size={18} />
                            </button>
                        </div>
                    </div>
                </section>
            ) : (
                <div className="flex flex-col flex-1 overflow-hidden">
                    <Toolbar />
                    <main className="flex flex-1 overflow-hidden">
                        <ComponentLibrary />
                        <CircuitCanvas />
                        <div className="w-80 bg-gray-800 flex flex-col">
                            <div className="border-b border-gray-700 flex">
                                <button 
                                    onClick={() => setActiveTab('properties')}
                                    className={`flex-1 p-2 text-sm flex items-center justify-center space-x-2 transition-colors ${activeTab === 'properties' ? 'bg-gray-800 text-white' : 'bg-gray-700 text-gray-400 hover:bg-gray-600'}`}
                                >
                                    <Settings size={16} />
                                    <span>Properties</span>
                                </button>
                                <button
                                    onClick={() => setActiveTab('code')}
                                    className={`flex-1 p-2 text-sm flex items-center justify-center space-x-2 transition-colors ${activeTab === 'code' ? 'bg-gray-800 text-white' : 'bg-gray-700 text-gray-400 hover:bg-gray-600'}`}
                                >
                                    <Code size={16} />
                                    <span>Code</span>
                                </button>
                            </div>
                            {activeTab === 'properties' && <PropertyPanel />}
                            {activeTab === 'code' && <CodeEditor />}
                        </div>
                    </main>
                </div>
            )}
            
            {showWorkspace && (
              <>
                <AIPromptWindow 
                    isOpen={showAIPrompt}
                    onClose={() => setShowAIPrompt(false)}
                    messages={chatMessages}
                    setMessages={setChatMessages}
                  />

                  {!showAIPrompt && (
                    <button 
                      className="ai-float-button"
                      onClick={() => setShowAIPrompt(true)}
                      title="Open AI Assistant"
                    >
                      <Sparkles size={24} />
                      <span className="ai-button-badge">AI</span>
                    </button>
                  )}
              </>
            )}
        </div>
    );
};

export default App;