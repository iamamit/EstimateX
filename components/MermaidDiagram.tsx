import React, { useEffect, useRef, useState } from 'react';
import mermaid from 'mermaid';

interface MermaidDiagramProps {
  chart: string;
}

mermaid.initialize({
  startOnLoad: false,
  theme: 'default',
  securityLevel: 'loose',
  fontFamily: 'Inter'
});

const MermaidDiagram: React.FC<MermaidDiagramProps> = ({ chart }) => {
  const containerRef = useRef<HTMLDivElement>(null);
  const [svg, setSvg] = useState<string>('');
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    const renderChart = async () => {
      setError(null);
      if (containerRef.current && chart) {
        try {
          // Generate a unique ID for each render to avoid conflicts
          const id = `mermaid-${Math.random().toString(36).substr(2, 9)}`;
          const { svg } = await mermaid.render(id, chart);
          setSvg(svg);
        } catch (error) {
          console.error('Mermaid render error:', error);
          setError('Failed to render diagram. The generated syntax may be invalid.');
          setSvg(''); 
        }
      }
    };

    renderChart();
  }, [chart]);

  if (error) {
    return (
      <div className="w-full p-4 bg-red-50 border border-red-200 rounded-lg text-red-600 text-sm flex flex-col items-center">
        <p className="font-semibold mb-2">{error}</p>
        <details className="w-full max-w-md text-xs text-left font-mono whitespace-pre-wrap text-slate-500 bg-white p-2 rounded border border-slate-200">
          <summary className="cursor-pointer mb-1">Show Debug Info</summary>
          {chart}
        </details>
      </div>
    );
  }

  return (
    <div 
      className="w-full overflow-x-auto p-4 bg-white rounded-lg border border-slate-200 shadow-sm flex justify-center"
      ref={containerRef}
      dangerouslySetInnerHTML={{ __html: svg }}
    />
  );
};

export default MermaidDiagram;