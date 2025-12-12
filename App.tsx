import React, { useState } from 'react';
import { DomainType, UserInputData, BoEResponse } from './types';
import { generateBoEAnalysis } from './services/geminiService';
import { DOMAIN_CONFIGS, GENERAL_FIELDS } from './constants';
import DomainSelector from './components/DomainSelector';
import InputForm from './components/InputForm';
import ResultsView from './components/ResultsView';
import { Calculator } from 'lucide-react';

const App: React.FC = () => {
  const [selectedDomain, setSelectedDomain] = useState<DomainType | null>(null);
  const [formData, setFormData] = useState<UserInputData>({} as UserInputData);
  const [isGenerating, setIsGenerating] = useState(false);
  const [results, setResults] = useState<BoEResponse | null>(null);
  const [error, setError] = useState<string | null>(null);

  const handleDomainSelect = (domain: DomainType) => {
    setSelectedDomain(domain);
    
    // Initialize form data with domain and any default values from config
    const domainConfig = DOMAIN_CONFIGS.find(d => d.key === domain);
    const initialData: Partial<UserInputData> = { domain };
    
    if (domainConfig) {
      domainConfig.fields.forEach(field => {
        if (field.defaultValue !== undefined) {
          initialData[field.id] = field.defaultValue;
        }
      });
    }
    
    setFormData(initialData as UserInputData);
    setError(null);
  };

  const handleFormChange = (field: string, value: string) => {
    setFormData(prev => ({ ...prev, [field]: value }));
  };

  const handleSubmit = async () => {
    if (!selectedDomain) return;
    
    setError(null);
    const missingFields: string[] = [];

    // Validate General Fields
    GENERAL_FIELDS.forEach(field => {
      if (field.required && !formData[field.id]) {
        missingFields.push(field.label);
      }
    });

    // Validate Domain Specific Fields
    const domainConfig = DOMAIN_CONFIGS.find(d => d.key === selectedDomain);
    if (domainConfig) {
      domainConfig.fields.forEach(field => {
        if (field.required && !formData[field.id]) {
          missingFields.push(field.label);
        }
      });
    }

    if (missingFields.length > 0) {
      setError(`Please fill in the following required fields: ${missingFields.join(', ')}`);
      return;
    }

    setIsGenerating(true);
    
    try {
      const boeResults = await generateBoEAnalysis(formData);
      setResults(boeResults);
    } catch (err) {
      setError("An error occurred while generating the estimation. Please try again.");
      console.error(err);
    } finally {
      setIsGenerating(false);
    }
  };

  const handleReset = () => {
    setResults(null);
    setSelectedDomain(null);
    setFormData({} as UserInputData);
    setError(null);
  };

  const handleEdit = () => {
    setResults(null);
    // We do not clear formData or selectedDomain here, allowing the user to edit their existing inputs.
    setError(null);
  };

  return (
    <div className="min-h-screen bg-slate-50 text-slate-900 pb-20">
      {/* Header */}
      <header className="bg-white border-b border-slate-200 sticky top-0 z-10">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 h-16 flex items-center justify-between">
          <div className="flex items-center gap-3">
            <div className="p-2 bg-indigo-600 rounded-lg text-white">
              <Calculator size={24} />
            </div>
            <h1 className="text-xl font-bold tracking-tight text-slate-800">
              Estimate<span className="text-indigo-600">X</span>
            </h1>
          </div>
          <div className="text-sm text-slate-500 hidden sm:block">
            Powered by Gemini 3 Pro (Google AI)
          </div>
        </div>
      </header>

      <main className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-10">
        
        {/* Intro */}
        {!results && (
          <div className="text-center mb-10 max-w-2xl mx-auto">
            <h2 className="text-3xl font-bold text-slate-900 mb-4">Estimate Anything.</h2>
            <p className="text-slate-600 text-lg">
              AI-powered back-of-envelope estimation for costs, resources, and architecture — across industries.
            </p>
            <p className="text-slate-500 text-xs mt-3 font-medium uppercase tracking-wider">
              Architecture • Cost • Scale • Risk — in seconds
            </p>
          </div>
        )}

        {/* Error Message */}
        {error && (
          <div className="mb-8 p-4 bg-red-50 border border-red-200 text-red-700 rounded-lg text-sm text-center font-medium animate-pulse">
            {error}
          </div>
        )}

        {/* View 1: Selection & Input */}
        {!results && (
          <div className="space-y-8">
            <DomainSelector 
              selectedDomain={selectedDomain} 
              onSelect={handleDomainSelect} 
            />

            {selectedDomain && (
              <div className="animate-in fade-in slide-in-from-bottom-4 duration-500">
                 <InputForm 
                   domain={selectedDomain}
                   formData={formData}
                   onChange={handleFormChange}
                   onSubmit={handleSubmit}
                   isGenerating={isGenerating}
                 />
              </div>
            )}
          </div>
        )}

        {/* View 2: Results */}
        {results && (
          <ResultsView 
            data={results} 
            inputs={formData} 
            onReset={handleReset} 
            onEdit={handleEdit} 
          />
        )}

      </main>
    </div>
  );
};

export default App;