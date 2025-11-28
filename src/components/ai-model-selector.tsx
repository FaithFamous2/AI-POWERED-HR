import React, { useState, useEffect } from 'react';
import { useAuth } from './auth-context';
import { getServerUrl, getAuthHeaders } from '../utils/supabase/client';
import { Button } from './ui/button';
import { Badge } from './ui/badge';
import { 
  Sparkles,
  ChevronDown,
  Check,
  Brain,
  Zap,
  Shield,
} from 'lucide-react';
import { toast } from 'sonner@2.0.3';

interface AIModel {
  id: string;
  name: string;
  provider: 'huggingface' | 'groq';
  capabilities?: string[];
  description?: string;
}

interface AIModelSelectorProps {
  selectedModel: string;
  onModelChange: (modelId: string) => void;
  compact?: boolean;
}

export function AIModelSelector({ selectedModel, onModelChange, compact = false }: AIModelSelectorProps) {
  const { accessToken } = useAuth();
  const [models, setModels] = useState<AIModel[]>([]);
  const [isOpen, setIsOpen] = useState(false);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    fetchModels();
  }, []);

  async function fetchModels() {
    try {
      const response = await fetch(getServerUrl('/ai/models'), {
        headers: getAuthHeaders(accessToken || ''),
      });

      if (!response.ok) {
        throw new Error('Failed to fetch models');
      }

      const data = await response.json();
      setModels(data.models);
    } catch (error) {
      console.error('Fetch models error:', error);
      toast.error('Failed to load AI models');
    } finally {
      setLoading(false);
    }
  }

  const currentModel = models.find(m => m.id === selectedModel);

  function getProviderIcon(provider: string) {
    if (provider === 'groq') return <Zap className="h-3 w-3" />;
    if (provider === 'huggingface') return <Brain className="h-3 w-3" />;
    return <Sparkles className="h-3 w-3" />;
  }

  function getProviderColor(provider: string) {
    if (provider === 'groq') return 'bg-purple-100 text-purple-700 border-purple-200';
    if (provider === 'huggingface') return 'bg-yellow-100 text-yellow-700 border-yellow-200';
    return 'bg-blue-100 text-blue-700 border-blue-200';
  }

  if (loading) {
    return (
      <div className="flex items-center gap-2 px-3 py-2 rounded-lg bg-gray-100 animate-pulse">
        <Sparkles className="h-4 w-4 text-gray-400" />
        <span className="text-sm text-gray-400">Loading models...</span>
      </div>
    );
  }

  if (compact) {
    return (
      <div className="relative">
        <Button
          variant="outline"
          size="sm"
          onClick={() => setIsOpen(!isOpen)}
          className="h-7 text-xs gap-1"
        >
          {getProviderIcon(currentModel?.provider || 'groq')}
          <span className="max-w-[120px] truncate">{currentModel?.name || 'Select Model'}</span>
          <ChevronDown className="h-3 w-3 ml-1" />
        </Button>

        {isOpen && (
          <>
            <div 
              className="fixed inset-0 z-40" 
              onClick={() => setIsOpen(false)}
            />
            <div className="absolute right-0 top-8 z-50 w-[280px] bg-white rounded-lg shadow-xl border border-gray-200 max-h-[400px] overflow-y-auto">
              <div className="p-2 space-y-1">
                {models.map((model) => (
                  <button
                    key={model.id}
                    onClick={() => {
                      onModelChange(model.id);
                      setIsOpen(false);
                      toast.success(`Switched to ${model.name}`);
                    }}
                    className={`w-full text-left px-3 py-2 rounded-md text-xs transition-colors ${
                      selectedModel === model.id
                        ? 'bg-indigo-50 border border-indigo-200'
                        : 'hover:bg-gray-50'
                    }`}
                  >
                    <div className="flex items-start justify-between gap-2">
                      <div className="flex-1 min-w-0">
                        <div className="flex items-center gap-1.5 mb-0.5">
                          {getProviderIcon(model.provider)}
                          <span className="font-medium truncate">{model.name}</span>
                          {selectedModel === model.id && (
                            <Check className="h-3 w-3 text-indigo-600 flex-shrink-0" />
                          )}
                        </div>
                        {model.description && (
                          <p className="text-[10px] text-gray-500 line-clamp-2 mt-0.5">
                            {model.description}
                          </p>
                        )}
                        <div className="flex items-center gap-1 mt-1">
                          <Badge variant="outline" className={`text-[9px] h-4 px-1 ${getProviderColor(model.provider)}`}>
                            {model.provider}
                          </Badge>
                          {model.capabilities?.includes('vision') && (
                            <Badge variant="outline" className="text-[9px] h-4 px-1 bg-green-100 text-green-700 border-green-200">
                              Vision
                            </Badge>
                          )}
                          {model.capabilities?.includes('safety') && (
                            <Badge variant="outline" className="text-[9px] h-4 px-1 bg-orange-100 text-orange-700 border-orange-200">
                              Safety
                            </Badge>
                          )}
                        </div>
                      </div>
                    </div>
                  </button>
                ))}
              </div>
            </div>
          </>
        )}
      </div>
    );
  }

  return (
    <div className="space-y-3">
      <div className="flex items-center justify-between">
        <label className="text-sm font-medium text-gray-700">AI Model</label>
        {currentModel && (
          <Badge variant="outline" className={`text-xs ${getProviderColor(currentModel.provider)}`}>
            {currentModel.provider}
          </Badge>
        )}
      </div>

      <div className="relative">
        <Button
          variant="outline"
          onClick={() => setIsOpen(!isOpen)}
          className="w-full justify-between"
        >
          <div className="flex items-center gap-2">
            {getProviderIcon(currentModel?.provider || 'groq')}
            <span>{currentModel?.name || 'Select AI Model'}</span>
          </div>
          <ChevronDown className="h-4 w-4" />
        </Button>

        {isOpen && (
          <>
            <div 
              className="fixed inset-0 z-40" 
              onClick={() => setIsOpen(false)}
            />
            <div className="absolute top-full left-0 right-0 mt-2 z-50 bg-white rounded-lg shadow-xl border border-gray-200 max-h-[500px] overflow-y-auto">
              <div className="p-2 space-y-1">
                {models.map((model) => (
                  <button
                    key={model.id}
                    onClick={() => {
                      onModelChange(model.id);
                      setIsOpen(false);
                      toast.success(`Switched to ${model.name}`);
                    }}
                    className={`w-full text-left px-4 py-3 rounded-md transition-colors ${
                      selectedModel === model.id
                        ? 'bg-indigo-50 border border-indigo-200'
                        : 'hover:bg-gray-50'
                    }`}
                  >
                    <div className="flex items-start justify-between gap-3">
                      <div className="flex-1 min-w-0">
                        <div className="flex items-center gap-2 mb-1">
                          {getProviderIcon(model.provider)}
                          <span className="font-medium">{model.name}</span>
                          {selectedModel === model.id && (
                            <Check className="h-4 w-4 text-indigo-600" />
                          )}
                        </div>
                        {model.description && (
                          <p className="text-sm text-gray-600 mt-1">
                            {model.description}
                          </p>
                        )}
                        <div className="flex flex-wrap gap-1.5 mt-2">
                          <Badge variant="outline" className={`text-xs ${getProviderColor(model.provider)}`}>
                            {model.provider}
                          </Badge>
                          {model.capabilities?.includes('vision') && (
                            <Badge variant="outline" className="text-xs bg-green-100 text-green-700 border-green-200">
                              <Shield className="h-3 w-3 mr-1" />
                              Vision
                            </Badge>
                          )}
                          {model.capabilities?.includes('safety') && (
                            <Badge variant="outline" className="text-xs bg-orange-100 text-orange-700 border-orange-200">
                              <Shield className="h-3 w-3 mr-1" />
                              Safety
                            </Badge>
                          )}
                        </div>
                      </div>
                    </div>
                  </button>
                ))}
              </div>
            </div>
          </>
        )}
      </div>

      {currentModel?.description && (
        <p className="text-xs text-gray-500 mt-2">
          {currentModel.description}
        </p>
      )}
    </div>
  );
}
