import React from 'react';
import { DomainType } from '../types';
import { DOMAIN_CONFIGS } from '../constants';
import * as Icons from 'lucide-react';

interface DomainSelectorProps {
  selectedDomain: DomainType | null;
  onSelect: (domain: DomainType) => void;
}

const DomainSelector: React.FC<DomainSelectorProps> = ({ selectedDomain, onSelect }) => {
  return (
    <div className="grid grid-cols-2 md:grid-cols-4 gap-4 mb-8">
      {DOMAIN_CONFIGS.map((config) => {
        // Dynamically get icon component
        const IconComponent = (Icons as any)[config.icon] || Icons.HelpCircle;
        
        const isSelected = selectedDomain === config.key;

        return (
          <button
            key={config.key}
            onClick={() => onSelect(config.key)}
            className={`
              flex flex-col items-center justify-center p-4 rounded-xl transition-all duration-200 border-2
              ${isSelected 
                ? 'border-indigo-600 bg-indigo-50 text-indigo-700 shadow-md transform scale-[1.02]' 
                : 'border-slate-200 bg-white text-slate-600 hover:border-indigo-300 hover:bg-slate-50'
              }
            `}
          >
            <IconComponent className={`w-8 h-8 mb-3 ${isSelected ? 'text-indigo-600' : 'text-slate-400'}`} />
            <span className="text-sm font-medium text-center">{config.label}</span>
          </button>
        );
      })}
    </div>
  );
};

export default DomainSelector;
