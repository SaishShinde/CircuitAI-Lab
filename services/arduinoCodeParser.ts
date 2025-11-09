export interface ParsedInstruction {
  type: 'digitalWrite' | 'delay';
  pin?: number;
  value?: 'HIGH' | 'LOW';
  duration?: number;
  line: number;
}

export interface ParsedCode {
  pinModes: Map<number, 'INPUT' | 'OUTPUT'>;
  loop: ParsedInstruction[];
}

// Pre-processes the code to replace #define macros with their values.
// This allows the simple parser to understand code that uses constants.
function preprocessDefines(code: string): string {
  const defines = new Map<string, string>();
  const defineRegex = /#define\s+([a-zA-Z0-9_]+)\s+([^\n\r]+)/g;
  
  // First, extract all define macros into a map.
  let match;
  while ((match = defineRegex.exec(code)) !== null) {
    defines.set(match[1], match[2].trim());
  }

  // Create a new version of the code with #define lines removed.
  let processedCode = code.replace(/#define[^\n\r]*/g, '');

  // Replace all occurrences of the defined tokens with their literal values.
  defines.forEach((value, key) => {
    // The \b ensures we only replace whole words, preventing "PIN" in "pinMode" from being replaced.
    const replaceRegex = new RegExp(`\\b${key}\\b`, 'g');
    processedCode = processedCode.replace(replaceRegex, value);
  });
  
  return processedCode;
}


// Very simple regex-based parser. Not a full C++ parser.
// It finds specific function calls sequentially.
export function parseArduinoCode(code: string): ParsedCode {
    const processedCode = preprocessDefines(code);
    const pinModes = new Map<number, 'INPUT' | 'OUTPUT'>();
    const loop: ParsedInstruction[] = [];

    // Find setup() block and parse pinModes
    const setupBodyMatch = processedCode.match(/void\s+setup\s*\(\s*\)\s*\{([\s\S]*?)\}/);
    if (setupBodyMatch && setupBodyMatch[1]) {
        const pinModeRegex = /pinMode\s*\(\s*(\d+)\s*,\s*(OUTPUT|INPUT|INPUT_PULLUP)\s*\);/g;
        let match;
        while((match = pinModeRegex.exec(setupBodyMatch[1])) !== null) {
            const mode = match[2] === 'INPUT' || match[2] === 'INPUT_PULLUP' ? 'INPUT' : 'OUTPUT';
            pinModes.set(parseInt(match[1]), mode);
        }
    }

    // Find loop() block and parse instructions
    const loopBodyMatch = processedCode.match(/void\s+loop\s*\(\s*\)\s*\{([\s\S]*?)\}/);
    if (loopBodyMatch && loopBodyMatch[1]) {
        const instructionsRegex = /(digitalWrite|delay)\s*\(([^)]+)\);/g;
        let match;
        
        while((match = instructionsRegex.exec(loopBodyMatch[1])) !== null) {
            const command = match[1];
            const args = match[2].split(',').map(s => s.trim());
            const line = processedCode.substring(0, match.index).split('\n').length;

            if (command === 'digitalWrite' && args.length === 2) {
                const pin = parseInt(args[0]);
                const value = args[1];
                if (!isNaN(pin) && (value === 'HIGH' || value === 'LOW')) {
                    loop.push({ type: 'digitalWrite', pin, value, line });
                }
            } else if (command === 'delay' && args.length === 1) {
                const duration = parseInt(args[0]);
                if (!isNaN(duration)) {
                    loop.push({ type: 'delay', duration, line });
                }
            }
        }
    }
    
    // Sort instructions by line number to maintain order
    loop.sort((a, b) => a.line - b.line);

    return { pinModes, loop };
}