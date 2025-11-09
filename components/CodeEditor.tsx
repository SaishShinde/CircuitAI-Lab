import React, { useRef, useEffect, useState } from 'react';
import Editor from '@monaco-editor/react';
import { useCircuitStore } from '../store/circuitStore';
import { useSimulationStore } from '../store/simulationStore';
import { FileCode, Upload, Download, Cpu } from 'lucide-react';
import { ComponentType } from '../types/circuit';

export const CodeEditor: React.FC = () => {
  const { components, selectedComponentId, updateComponentProperty } = useCircuitStore();
  const { isRunning, stopSimulation, startSimulation } = useSimulationStore();
  const fileInputRef = useRef<HTMLInputElement>(null);
  const [editorCode, setEditorCode] = useState<string>('');
  
  const selectedComponent = components.find(c => c.id === selectedComponentId);
  const isArduinoSelected = selectedComponent?.type === ComponentType.ArduinoUno;

  useEffect(() => {
    if (isArduinoSelected) {
      setEditorCode(selectedComponent.properties.code || '');
    }
  }, [selectedComponentId, isArduinoSelected, selectedComponent]);

  const handleEditorChange = (value: string | undefined) => {
    const newCode = value || '';
    setEditorCode(newCode);
    if (isArduinoSelected) {
        // Debounce or save on blur in a real app, but this is fine for now
        updateComponentProperty(selectedComponent.id, 'code', newCode);
        
        // If simulation is running, restart it to apply new code
        if (isRunning) {
            stopSimulation();
            // A short delay to allow state to update before restarting
            setTimeout(() => {
                startSimulation();
            }, 100);
        }
    }
  };

  const handleUploadClick = () => {
    fileInputRef.current?.click();
  };

  const handleFileChange = (event: React.ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    if (file && isArduinoSelected) {
      const reader = new FileReader();
      reader.onload = (e) => {
        const text = e.target?.result as string;
        handleEditorChange(text); // Use the same handler to update state and restart sim
      };
      reader.readAsText(file);
    }
    event.target.value = '';
  };

  const handleDownloadClick = () => {
    const blob = new Blob([editorCode], { type: 'text/plain;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = 'sketch.ino';
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    URL.revokeObjectURL(url);
  };

  return (
    <div className="flex-1 flex flex-col bg-[#1e1e1e] overflow-y-auto">
        <header className="flex justify-between items-center p-2 bg-gray-800 border-b border-gray-700">
            <h3 className="text-lg font-bold flex items-center"><FileCode className="w-5 h-5 mr-2" /> Code Editor</h3>
            <div className="flex items-center space-x-2">
                <input type="file" ref={fileInputRef} onChange={handleFileChange} accept=".ino, .cpp, .c, .h, .txt" style={{ display: 'none' }} />
                <button onClick={handleUploadClick} disabled={!isArduinoSelected} className="p-2 text-gray-300 hover:bg-gray-700 rounded-md disabled:text-gray-600 disabled:cursor-not-allowed" title="Upload .ino file">
                    <Upload size={18}/>
                </button>
                <button onClick={handleDownloadClick} disabled={!isArduinoSelected} className="p-2 text-gray-300 hover:bg-gray-700 rounded-md disabled:text-gray-600 disabled:cursor-not-allowed" title="Download .ino file">
                    <Download size={18} />
                </button>
            </div>
        </header>
        <div className="flex-1 h-full relative">
            {!isArduinoSelected && (
                 <div className="absolute inset-0 flex flex-col items-center justify-center bg-[#1e1e1e] z-10 text-gray-500">
                    <Cpu size={48} className="mb-4" />
                    <p className="text-lg">Select an Arduino</p>
                    <p className="text-sm">to view and edit its code.</p>
                </div>
            )}
            <Editor
                height="100%"
                language="cpp"
                theme="vs-dark"
                value={editorCode}
                onChange={handleEditorChange}
                options={{
                    readOnly: !isArduinoSelected,
                    minimap: { enabled: false },
                    fontSize: 14,
                    wordWrap: 'on',
                    automaticLayout: true,
                    scrollBeyondLastLine: false,
                }}
            />
        </div>
    </div>
  );
};