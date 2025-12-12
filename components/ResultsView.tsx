
import React, { useEffect, useState } from 'react';
import { BoEResponse, UserInputData } from '../types';
import MermaidDiagram from './MermaidDiagram';
import { generateFollowUpQuestions, generateFollowUpAnswer } from '../services/geminiService';
import { CheckCircle2, Cpu, DollarSign, Layers, Activity, ArrowLeft, Lightbulb, MessageSquare, ChevronRight, Users, Server, Box } from 'lucide-react';

interface ResultsViewProps {
  data: BoEResponse;
  inputs: UserInputData;
  onReset: () => void;
  onEdit: () => void;
}

const ResultsView: React.FC<ResultsViewProps> = ({ data, inputs, onReset, onEdit }) => {
  const [questions, setQuestions] = useState<string[]>([]);
  const [selectedQuestion, setSelectedQuestion] = useState<string | null>(null);
  const [answer, setAnswer] = useState<string[]>([]);
  const [loadingQuestions, setLoadingQuestions] = useState(false);
  const [loadingAnswer, setLoadingAnswer] = useState(false);

  useEffect(() => {
    // Reset state when data changes
    setQuestions([]);
    setSelectedQuestion(null);
    setAnswer([]);
    
    const fetchQuestions = async () => {
      setLoadingQuestions(true);
      try {
        const qs = await generateFollowUpQuestions(inputs, data);
        setQuestions(qs);
      } catch (e) {
        console.error("Failed to load follow up questions", e);
      } finally {
        setLoadingQuestions(false);
      }
    };

    fetchQuestions();
  }, [data, inputs]);

  const handleQuestionClick = async (q: string) => {
    if (q === selectedQuestion && answer.length > 0) return;
    
    setSelectedQuestion(q);
    setAnswer([]);
    setLoadingAnswer(true);
    
    try {
      const ans = await generateFollowUpAnswer(inputs, data, q);
      setAnswer(ans);
    } catch (e) {
      console.error("Failed to answer question", e);
    } finally {
      setLoadingAnswer(false);
    }
  };

  const getCategoryIcon = (category: string) => {
    const lower = category.toLowerCase();
    if (lower.includes('staff') || lower.includes('human') || lower.includes('labor') || lower.includes('people')) return Users;
    if (lower.includes('hardware') || lower.includes('server') || lower.includes('equipment') || lower.includes('machine')) return Server;
    return Box;
  };

  // Helper to determine badge color based on business type
  const getBadgeStyles = (type: string = '') => {
    const t = type.toUpperCase();
    if (t.includes('ONLINE')) return 'bg-cyan-50 text-cyan-700 border-cyan-200';
    if (t.includes('OFFLINE')) return 'bg-orange-50 text-orange-700 border-orange-200';
    return 'bg-purple-50 text-purple-700 border-purple-200'; // Hybrid or default
  };

  return (
    <div className="space-y-8 animate-fade-in-up">
      {/* 1. Executive Summary */}
      <div className="bg-white rounded-2xl p-6 shadow-sm border border-slate-100">
        <div className="flex items-start gap-4">
           <div className="p-3 bg-blue-100 rounded-lg text-blue-600">
             <Activity size={24} />
           </div>
           <div className="flex-1">
             <div className="flex flex-wrap items-center gap-2 mb-2">
               <h2 className="text-xl font-bold text-slate-800">Executive Summary</h2>
               {data.businessType && (
                 <span className={`px-3 py-1 rounded-full text-xs font-bold border ${getBadgeStyles(data.businessType)}`}>
                   {data.businessType}
                 </span>
               )}
             </div>
             <p className="text-slate-600 leading-relaxed">{data.summary}</p>
           </div>
        </div>
      </div>

      {/* 2. Operational Workflow */}
      <div className="bg-white rounded-2xl p-6 shadow-sm border border-slate-100">
        <h3 className="text-lg font-bold text-slate-800 mb-4 flex items-center gap-2">
          <Layers className="text-indigo-500" size={20} />
          Operational Workflow
        </h3>
        <ul className="grid grid-cols-1 md:grid-cols-2 gap-x-8 gap-y-3">
          {data.highLevelDesign.map((step, idx) => (
            <li key={idx} className="flex gap-3 text-slate-600 text-sm">
              <span className="flex-shrink-0 w-6 h-6 bg-indigo-50 text-indigo-600 rounded-full flex items-center justify-center text-xs font-bold">
                {idx + 1}
              </span>
              <span>{step}</span>
            </li>
          ))}
        </ul>
      </div>

      {/* 3. System Architecture / Process Map (Full Width) */}
      <div className="bg-white rounded-2xl p-6 shadow-sm border border-slate-100 w-full overflow-hidden">
        <h3 className="text-lg font-bold text-slate-800 mb-4 flex items-center gap-2">
          <Activity className="text-indigo-500" size={20} />
          System Architecture / Process Map
        </h3>
        <div className="w-full">
           <MermaidDiagram chart={data.mermaidDiagram} />
        </div>
      </div>

      {/* 4. Recommended Tech/Tools */}
      <div className="bg-slate-800 text-white rounded-2xl p-6 shadow-lg">
         <h3 className="text-lg font-bold mb-4 flex items-center gap-2">
           <Cpu className="text-emerald-400" size={20} />
           Recommended Tech/Tools
         </h3>
         <div className="flex flex-wrap gap-2">
           {data.techStack.map((tech, idx) => (
             <span key={idx} className="px-3 py-1 bg-slate-700 rounded-full text-xs font-medium border border-slate-600">
               {tech}
             </span>
           ))}
         </div>
      </div>

      {/* 5. Resource Estimation */}
      <div className="bg-white rounded-2xl p-6 shadow-sm border border-slate-100">
        <h3 className="text-lg font-bold text-slate-800 mb-4 flex items-center gap-2">
          <DollarSign className="text-green-600" size={20} />
          Resource Estimation
        </h3>
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
          {data.estimations.map((est, idx) => {
            const CategoryIcon = getCategoryIcon(est.category);
            return (
              <div key={idx} className="p-3 bg-slate-50 rounded-lg border border-slate-200 h-full">
                <div className="flex justify-between items-start mb-1">
                  <div className="flex items-center gap-2">
                    <CategoryIcon size={14} className="text-indigo-400" />
                    <span className="text-xs font-bold text-indigo-600 uppercase">{est.category}</span>
                  </div>
                  <span className="text-sm font-bold text-slate-800">{est.estimatedCost}</span>
                </div>
                <div className="font-medium text-slate-700">{est.item}</div>
                <div className="text-xs text-slate-500 mt-1">Qty: {est.quantity}</div>
                {est.notes && <div className="text-xs text-slate-400 mt-2 italic border-t border-slate-200 pt-1">{est.notes}</div>}
              </div>
            );
          })}
        </div>
      </div>

      {/* 6. AI Strategic Analysis */}
      <div className="bg-gradient-to-br from-indigo-50 to-purple-50 rounded-2xl p-8 border border-indigo-100 shadow-sm">
        <div className="flex items-center gap-3 mb-6">
          <div className="p-2 bg-indigo-600 rounded-lg text-white">
            <Lightbulb size={24} />
          </div>
          <div>
            <h3 className="text-xl font-bold text-slate-900">AI Strategic Analysis</h3>
            <p className="text-slate-600 text-sm">Deep dive into risks, bottlenecks, and scaling opportunities.</p>
          </div>
        </div>

        {loadingQuestions && (
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4 animate-pulse">
             {[1,2,3,4,5].map(i => (
               <div key={i} className="h-16 bg-white/50 rounded-xl border border-indigo-100"></div>
             ))}
          </div>
        )}

        {!loadingQuestions && questions.length > 0 && (
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {questions.map((q, idx) => {
              const isActive = selectedQuestion === q;
              return (
                <div key={idx} className={`${isActive ? 'md:col-span-2' : ''} transition-all duration-300`}>
                  <button
                    onClick={() => handleQuestionClick(q)}
                    className={`
                      w-full text-left p-4 rounded-xl border transition-all duration-200 flex items-center justify-between group
                      ${isActive 
                        ? 'bg-indigo-600 border-indigo-600 text-white shadow-md' 
                        : 'bg-white border-indigo-100 text-slate-700 hover:border-indigo-300 hover:shadow-sm'
                      }
                    `}
                  >
                    <span className="font-medium pr-4">{q}</span>
                    <ChevronRight size={18} className={`transition-transform duration-200 ${isActive ? 'rotate-90 text-indigo-200' : 'text-slate-300 group-hover:text-indigo-400'}`} />
                  </button>
                  
                  {isActive && (
                    <div className="mt-4 ml-2 pl-6 border-l-2 border-indigo-300 animate-in fade-in slide-in-from-top-2">
                       {loadingAnswer ? (
                         <div className="flex items-center gap-2 text-indigo-600 py-4">
                           <div className="animate-spin h-4 w-4 border-2 border-indigo-600 border-t-transparent rounded-full"></div>
                           <span className="text-sm font-medium">Analyzing scenario...</span>
                         </div>
                       ) : (
                         <div className="bg-white p-6 rounded-xl border border-slate-200 shadow-sm">
                            <h4 className="text-sm font-bold text-slate-400 uppercase tracking-wider mb-3">AI Insight</h4>
                            <ul className="space-y-3">
                              {answer.map((point, i) => (
                                <li key={i} className="flex gap-3 text-slate-700">
                                  <MessageSquare size={16} className="mt-1 text-indigo-500 flex-shrink-0" />
                                  <span className="leading-relaxed">{point}</span>
                                </li>
                              ))}
                            </ul>
                         </div>
                       )}
                    </div>
                  )}
                </div>
              );
            })}
          </div>
        )}
      </div>

      {/* Buttons */}
      <div className="flex flex-col sm:flex-row justify-center pt-8 gap-4">
        <button
          onClick={onEdit}
          className="px-6 py-3 rounded-full border border-slate-300 bg-white text-slate-700 hover:bg-slate-50 transition-colors font-medium flex items-center justify-center gap-2"
        >
          <ArrowLeft size={18} />
          Edit Inputs
        </button>
        <button
          onClick={onReset}
          className="px-6 py-3 rounded-full bg-indigo-600 text-white hover:bg-indigo-700 transition-colors font-medium flex items-center justify-center gap-2 shadow-md shadow-indigo-100"
        >
          <CheckCircle2 size={18} />
          Start New Estimation
        </button>
      </div>
    </div>
  );
};

export default ResultsView;
