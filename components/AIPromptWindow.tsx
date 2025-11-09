import React, { useState, useEffect, useRef } from 'react';
import { X, Send, Sparkles, Loader2, AlertCircle, Plus, RefreshCw } from 'lucide-react';
import { useCircuitStore } from '../store/circuitStore';
import { startChat, sendMessage } from '../services/aiService';
import { componentTemplates } from './ComponentLibrary';
import { LoadableComponent } from '../types/circuit';

export interface Message {
  role: 'user' | 'model';
  content: string;
  grounding?: any[];
}

interface ConfirmDialogProps {
  isOpen: boolean;
  componentCount: number;
  onAdd: () => void;
  onReplace: () => void;
  onCancel: () => void;
}

const ConfirmDialog: React.FC<ConfirmDialogProps> = ({
  isOpen, componentCount, onAdd, onReplace, onCancel,
}) => {
  if (!isOpen) return null;
  return (
    <div className="confirm-dialog-overlay" onClick={onCancel}>
      <div className="confirm-dialog" onClick={(e) => e.stopPropagation()}>
        <div className="confirm-dialog-header">
          <AlertCircle size={20} className="text-yellow-400" />
          <h3>Existing Circuit Detected</h3>
        </div>
        <div className="confirm-dialog-content">
          <p>You have an existing circuit with <strong>{componentCount}</strong> component(s). What would you like to do?</p>
        </div>
        <div className="confirm-dialog-actions">
          <button className="confirm-button cancel" onClick={onCancel}><X size={16} />Cancel</button>
          <button className="confirm-button replace" onClick={onReplace}><RefreshCw size={16} />Replace</button>
          <button className="confirm-button add" onClick={onAdd}><Plus size={16} />Add to Circuit</button>
        </div>
      </div>
    </div>
  );
};

interface AIPromptWindowProps {
  isOpen: boolean;
  onClose: () => void;
  messages: Message[];
  setMessages: React.Dispatch<React.SetStateAction<Message[]>>;
}

export const AIPromptWindow: React.FC<AIPromptWindowProps> = ({ isOpen, onClose, messages, setMessages }) => {
  const [inputValue, setInputValue] = useState('');
  const [isGenerating, setIsGenerating] = useState(false);
  const [showConfirmDialog, setShowConfirmDialog] = useState(false);
  const [pendingCircuitData, setPendingCircuitData] = useState<{ components: LoadableComponent[], wires: any[] } | null>(null);

  const messagesEndRef = useRef<HTMLDivElement>(null);
  const { components, loadCircuit } = useCircuitStore();
  const templateMap = new Map(componentTemplates.map(t => [t.type, t]));

  useEffect(() => {
    if (isOpen) {
      startChat();
      // Only add the initial greeting message if the chat history is empty.
      if (messages.length === 0) {
        setMessages([{ role: 'model', content: "Hello! I'm your CircuitAI assistant. What project would you like to build today?" }]);
      }
    }
  }, [isOpen, messages.length, setMessages]);

  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages, isGenerating]);

  const handleSend = async () => {
    if (!inputValue.trim() || isGenerating) return;

    const userMessage: Message = { role: 'user', content: inputValue.trim() };
    setMessages(prev => [...prev, userMessage]);
    setInputValue('');
    setIsGenerating(true);

    try {
      const response = await sendMessage(userMessage.content);
      const grounding = response.candidates?.[0]?.groundingMetadata?.groundingChunks;
      const responseText = response.text.trim();
      
      const jsonMatch = responseText.match(/```json\n([\s\S]*?)\n```|({[\s\S]*})/);

      if (jsonMatch) {
        const jsonString = jsonMatch[1] || jsonMatch[2];
        try {
          const circuitJson = JSON.parse(jsonString.trim());
          if (circuitJson.components && circuitJson.wires) {
            const fullComponents = circuitJson.components.map((comp: any) => {
              const template = templateMap.get(comp.type);
              if (!template) return null;
              const mergedProperties = { ...template.defaultProperties, ...comp.properties };
              return { ...comp, width: template.width, height: template.height, pins: template.pins, properties: mergedProperties, rotation: 0 };
            }).filter(Boolean);

            const circuitData = { components: fullComponents as LoadableComponent[], wires: circuitJson.wires };

            if (components.length > 0) {
              setPendingCircuitData(circuitData);
              setShowConfirmDialog(true);
            } else {
              loadCircuit(circuitData, 'replace');
              setMessages(prev => [...prev, { role: 'model', content: "Here is the circuit I've designed for you." }]);
            }
          } else {
            // It's JSON but not a circuit, treat as text
            setMessages(prev => [...prev, { role: 'model', content: responseText, grounding }]);
          }
        } catch (e) {
          // It looked like JSON but failed to parse, treat as text
          setMessages(prev => [...prev, { role: 'model', content: responseText, grounding }]);
        }
      } else {
        // No JSON found, treat as a normal text message
        setMessages(prev => [...prev, { role: 'model', content: responseText, grounding }]);
      }
    } catch (err) {
      const errorMessage = err instanceof Error ? err.message : 'An unknown error occurred.';
      setMessages(prev => [...prev, { role: 'model', content: `Sorry, I encountered an error: ${errorMessage}` }]);
    } finally {
      setIsGenerating(false);
    }
  };

  const handleConfirmAction = (mode: 'add' | 'replace') => {
    if (pendingCircuitData) {
      loadCircuit(pendingCircuitData, mode);
      setMessages(prev => [...prev, { role: 'model', content: "Great! I've updated the circuit as you requested." }]);
    }
    setShowConfirmDialog(false);
    setPendingCircuitData(null);
  };

  if (!isOpen) return null;

  return (
    <>
      <div className="ai-chat-window">
        <div className="ai-chat-header">
          <div className="ai-chat-title"><Sparkles size={18} /><h3>AI Circuit Assistant</h3></div>
          <button className="ai-chat-close" onClick={onClose}><X size={16} /></button>
        </div>

        <div className="ai-chat-messages">
          {messages.map((msg, index) => (
            <div key={index} className={`message-bubble ${msg.role}`}>
              {msg.content}
              {msg.grounding && msg.grounding.length > 0 && (
                <div className="grounding-sources">
                    <p>Sources:</p>
                    <ol>{msg.grounding.map((chunk, i) => (
                        chunk.web && <li key={i}><a href={chunk.web.uri} target="_blank" rel="noopener noreferrer">{chunk.web.title}</a></li>
                    ))}</ol>
                </div>
              )}
            </div>
          ))}
          {isGenerating && (
            <div className="message-bubble model typing-indicator">
              <span /><span /><span />
            </div>
          )}
          <div ref={messagesEndRef} />
        </div>

        <div className="ai-chat-input-area">
          <div className="ai-chat-input-wrapper">
            <input
              className="ai-chat-input"
              placeholder="Describe your circuit..."
              value={inputValue}
              onChange={(e) => setInputValue(e.target.value)}
              onKeyDown={(e) => { if (e.key === 'Enter') { e.preventDefault(); handleSend(); } }}
              disabled={isGenerating}
            />
            <button
              className="ai-chat-send-button"
              onClick={handleSend}
              disabled={!inputValue.trim() || isGenerating}
            >
              <Send size={16} />
            </button>
          </div>
        </div>
      </div>
      <ConfirmDialog
        isOpen={showConfirmDialog}
        componentCount={components.length}
        onAdd={() => handleConfirmAction('add')}
        onReplace={() => handleConfirmAction('replace')}
        onCancel={() => { setShowConfirmDialog(false); setPendingCircuitData(null); }}
      />
    </>
  );
};