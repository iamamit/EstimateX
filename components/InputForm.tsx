import React from 'react';
import { DomainType, UserInputData, FormField } from '../types';
import { DOMAIN_CONFIGS, GENERAL_FIELDS } from '../constants';

interface InputFormProps {
  domain: DomainType;
  formData: UserInputData;
  onChange: (field: string, value: string) => void;
  onSubmit: () => void;
  isGenerating: boolean;
}

const InputForm: React.FC<InputFormProps> = ({ domain, formData, onChange, onSubmit, isGenerating }) => {
  const domainConfig = DOMAIN_CONFIGS.find(d => d.key === domain);
  
  if (!domainConfig) return null;

  // Check if Retail domain is selected and "0 (Online Only)" is the value
  const isRetailOnlineOnly = domain === DomainType.RETAIL && 
    formData['storeLocationCount']?.toString().startsWith('0');

  // Strict Number Handler
  const handleNumberChange = (e: React.ChangeEvent<HTMLInputElement>, field: FormField) => {
    let value = e.target.value;

    // Allow empty value for UX (user clearing input)
    if (value === '') {
      onChange(field.id, value);
      return;
    }

    // Sanitize input just in case (e.g. paste)
    if (field.isInteger && value.includes('.')) {
      value = value.split('.')[0];
    }
    
    // Prevent negative if min is 0 or positive
    if (field.min !== undefined && field.min >= 0 && value.startsWith('-')) {
       value = value.replace('-', '');
    }

    onChange(field.id, value);
  };

  // Block invalid keys for numbers
  const handleNumberKeyDown = (e: React.KeyboardEvent<HTMLInputElement>, field: FormField) => {
    const invalidChars = ['e', 'E', '+'];
    
    // If integer only, block decimal point
    if (field.isInteger) {
      invalidChars.push('.');
    }
    
    // If positive only, block negative sign
    if (field.min !== undefined && field.min >= 0) {
      invalidChars.push('-');
    }

    if (invalidChars.includes(e.key)) {
      e.preventDefault();
    }
  };

  const renderField = (field: FormField) => {
    // If Online Only Retail, hide specific offline fields
    if (isRetailOnlineOnly) {
      if (['storeSize', 'posTerminals'].includes(field.id)) {
        return null;
      }
    }

    // Dynamic Label Override for Online Retail
    let label = field.label;
    if (isRetailOnlineOnly && field.id === 'peakHourCustomers') {
      label = "Peak Online Traffic (Concurrent Users)";
    }

    const commonClasses = "w-full p-2.5 bg-white border border-slate-300 rounded-lg text-sm focus:ring-2 focus:ring-indigo-500 focus:border-indigo-500 outline-none transition-colors";
    
    return (
      <div key={field.id} className="flex flex-col gap-1.5 animate-in fade-in slide-in-from-top-1">
        <label htmlFor={field.id} className="text-sm font-semibold text-slate-700">
          {label} {field.required && <span className="text-red-500">*</span>}
        </label>
        
        {field.type === 'select' ? (
          <select
            id={field.id}
            value={formData[field.id] || ''}
            onChange={(e) => onChange(field.id, e.target.value)}
            className={commonClasses}
          >
            <option value="" disabled>Select an option</option>
            {field.options?.map((opt: any) => {
              const isString = typeof opt === 'string';
              const value = isString ? opt : opt.value;
              const label = isString ? opt : opt.label;
              const title = isString ? undefined : opt.title;

              return (
                <option key={value} value={value} title={title}>
                  {label}
                </option>
              );
            })}
          </select>
        ) : field.type === 'textarea' ? (
          <textarea
            id={field.id}
            rows={4}
            value={formData[field.id] || ''}
            onChange={(e) => onChange(field.id, e.target.value)}
            placeholder={field.placeholder}
            className={commonClasses}
          />
        ) : field.type === 'number' ? (
          <input
            type="number"
            id={field.id}
            value={formData[field.id] || ''}
            onChange={(e) => handleNumberChange(e, field)}
            onKeyDown={(e) => handleNumberKeyDown(e, field)}
            placeholder={field.placeholder}
            min={field.min}
            max={field.max}
            step={field.step}
            className={commonClasses}
          />
        ) : (
          <input
            type={field.type}
            id={field.id}
            value={formData[field.id] || ''}
            onChange={(e) => onChange(field.id, e.target.value)}
            placeholder={field.placeholder}
            className={commonClasses}
          />
        )}
        {field.helperText && (
          <p className="text-xs text-slate-500">{field.helperText}</p>
        )}
      </div>
    );
  };

  return (
    <div className="bg-slate-50 p-6 rounded-2xl border border-slate-200 shadow-sm animate-fade-in">
      <h3 className="text-lg font-bold text-slate-800 mb-4 border-b border-slate-200 pb-2">
        {domainConfig.label} Details
      </h3>
      
      <div className="grid grid-cols-1 md:grid-cols-2 gap-6 mb-8">
        {/* General Fields First */}
        <div className="col-span-1 md:col-span-2 space-y-4">
           <h4 className="text-xs font-bold text-slate-400 uppercase tracking-wider">General Information</h4>
           <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
             {GENERAL_FIELDS.map(renderField)}
           </div>
        </div>

        {/* Domain Specific Fields */}
        <div className="col-span-1 md:col-span-2 space-y-4 pt-4 border-t border-slate-200">
          <h4 className="text-xs font-bold text-slate-400 uppercase tracking-wider">Specific Metrics</h4>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {domainConfig.fields.map(renderField)}
          </div>
        </div>
      </div>

      <div className="flex justify-end">
        <button
          onClick={onSubmit}
          disabled={isGenerating}
          className={`
            px-8 py-3 rounded-lg font-semibold text-white shadow-lg shadow-indigo-200
            transition-all duration-200
            ${isGenerating 
              ? 'bg-indigo-400 cursor-not-allowed' 
              : 'bg-indigo-600 hover:bg-indigo-700 hover:-translate-y-0.5'
            }
          `}
        >
          {isGenerating ? (
            <span className="flex items-center gap-2">
              <svg className="animate-spin h-5 w-5 text-white" xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24">
                <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4"></circle>
                <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"></path>
              </svg>
              Estimating...
            </span>
          ) : (
            "Generate Estimation"
          )}
        </button>
      </div>
    </div>
  );
};

export default InputForm;