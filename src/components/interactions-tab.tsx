import React, { useState } from 'react';
import { useAuth } from './auth-context';
import { getServerUrl, getAuthHeaders } from '../utils/supabase/client';
import { Card, CardContent, CardHeader, CardTitle } from './ui/card';
import { Button } from './ui/button';
import { Badge } from './ui/badge';
import { ScrollArea } from './ui/scroll-area';
import { Skeleton } from './ui/skeleton';
import { toast } from 'sonner@2.0.3';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from './ui/select';
import { Sparkles, TrendingUp, TrendingDown, AlertCircle, CheckCircle } from 'lucide-react';

interface Interaction {
  id: string;
  template_name: string | null;
  ai_response: {
    summary: string;
    score: number;
    strengths: string[];
    weaknesses: string[];
    skills_matched: string[];
    skills_missing: string[];
    red_flags: string[];
    suggested_questions: string[];
    recommended_next_step: string;
  };
  score: number;
  created_at: string;
  user_id: string;
}

interface Template {
  id: string;
  name: string;
  description: string;
}

interface InteractionsTabProps {
  interactions: Interaction[];
  candidateId: string;
  onRefresh: () => void;
}

export function InteractionsTab({ interactions, candidateId, onRefresh }: InteractionsTabProps) {
  const { accessToken } = useAuth();
  const [templates, setTemplates] = useState<Template[]>([]);
  const [selectedTemplate, setSelectedTemplate] = useState('');
  const [running, setRunning] = useState(false);
  const [loadingTemplates, setLoadingTemplates] = useState(false);

  React.useEffect(() => {
    fetchTemplates();
  }, []);

  async function fetchTemplates() {
    setLoadingTemplates(true);
    try {
      const response = await fetch(getServerUrl('/templates'), {
        headers: getAuthHeaders(accessToken || ''),
      });

      if (response.ok) {
        const data = await response.json();
        setTemplates(data.templates);
      }
    } catch (error) {
      console.error('Failed to fetch templates:', error);
    } finally {
      setLoadingTemplates(false);
    }
  }

  async function runTemplate() {
    if (!selectedTemplate) {
      toast.error('Please select a template');
      return;
    }

    setRunning(true);

    try {
      const response = await fetch(getServerUrl(`/candidates/${candidateId}/interactions`), {
        method: 'POST',
        headers: getAuthHeaders(accessToken || ''),
        body: JSON.stringify({ template_id: selectedTemplate }),
      });

      if (!response.ok) {
        throw new Error('Failed to run template');
      }

      toast.success('Analysis complete');
      onRefresh();
      setSelectedTemplate('');
    } catch (error) {
      console.error('Run template error:', error);
      toast.error('Failed to run analysis');
    } finally {
      setRunning(false);
    }
  }

  function getScoreColor(score: number) {
    if (score >= 80) return 'text-green-600';
    if (score >= 60) return 'text-yellow-600';
    return 'text-red-600';
  }

  return (
    <div className="space-y-6">
      {/* Run Template Card */}
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <Sparkles className="h-5 w-5 text-blue-500" />
            Run AI Analysis
          </CardTitle>
        </CardHeader>
        <CardContent>
          <div className="flex gap-3">
            <Select value={selectedTemplate} onValueChange={setSelectedTemplate}>
              <SelectTrigger className="flex-1">
                <SelectValue placeholder="Select a template..." />
              </SelectTrigger>
              <SelectContent>
                {loadingTemplates ? (
                  <div className="p-2">Loading templates...</div>
                ) : templates.length === 0 ? (
                  <div className="p-2 text-sm text-gray-500">
                    No templates available. Create one first.
                  </div>
                ) : (
                  templates.map((template) => (
                    <SelectItem key={template.id} value={template.id}>
                      {template.name}
                    </SelectItem>
                  ))
                )}
              </SelectContent>
            </Select>
            <Button onClick={runTemplate} disabled={running || !selectedTemplate}>
              {running ? 'Running...' : 'Run Analysis'}
            </Button>
          </div>
        </CardContent>
      </Card>

      {/* Interactions List */}
      {interactions.length === 0 ? (
        <Card>
          <CardContent className="py-12 text-center text-gray-500">
            <Sparkles className="h-12 w-12 mx-auto mb-4 opacity-50" />
            <p>No AI interactions yet</p>
            <p className="text-sm mt-2">Run a template analysis to get started</p>
          </CardContent>
        </Card>
      ) : (
        <div className="space-y-4">
          {interactions.map((interaction) => (
            <Card key={interaction.id}>
              <CardHeader>
                <div className="flex items-start justify-between">
                  <div>
                    <CardTitle className="text-lg">
                      {interaction.template_name || 'Custom Analysis'}
                    </CardTitle>
                    <p className="text-sm text-gray-500 mt-1">
                      {new Date(interaction.created_at).toLocaleString()}
                    </p>
                  </div>
                  <div className="text-right">
                    <div className={`text-3xl ${getScoreColor(interaction.score)}`}>
                      {interaction.score}
                    </div>
                    <p className="text-xs text-gray-500">Score</p>
                  </div>
                </div>
              </CardHeader>
              <CardContent className="space-y-4">
                {/* Summary */}
                <div>
                  <h4 className="font-medium mb-2">Summary</h4>
                  <p className="text-sm text-gray-700">{interaction.ai_response.summary}</p>
                </div>

                {/* Strengths */}
                {interaction.ai_response.strengths?.length > 0 && (
                  <div>
                    <h4 className="font-medium mb-2 flex items-center gap-2">
                      <TrendingUp className="h-4 w-4 text-green-600" />
                      Strengths
                    </h4>
                    <ul className="space-y-1">
                      {interaction.ai_response.strengths.map((strength, idx) => (
                        <li key={idx} className="text-sm text-gray-700 flex items-start gap-2">
                          <CheckCircle className="h-4 w-4 text-green-600 mt-0.5 flex-shrink-0" />
                          {strength}
                        </li>
                      ))}
                    </ul>
                  </div>
                )}

                {/* Weaknesses */}
                {interaction.ai_response.weaknesses?.length > 0 && (
                  <div>
                    <h4 className="font-medium mb-2 flex items-center gap-2">
                      <TrendingDown className="h-4 w-4 text-orange-600" />
                      Areas for Consideration
                    </h4>
                    <ul className="space-y-1">
                      {interaction.ai_response.weaknesses.map((weakness, idx) => (
                        <li key={idx} className="text-sm text-gray-700 flex items-start gap-2">
                          <AlertCircle className="h-4 w-4 text-orange-600 mt-0.5 flex-shrink-0" />
                          {weakness}
                        </li>
                      ))}
                    </ul>
                  </div>
                )}

                {/* Skills */}
                <div className="grid grid-cols-2 gap-4">
                  <div>
                    <h4 className="font-medium mb-2 text-sm">Skills Matched</h4>
                    <div className="flex flex-wrap gap-2">
                      {interaction.ai_response.skills_matched?.map((skill, idx) => (
                        <Badge key={idx} variant="secondary" className="bg-green-100 text-green-700">
                          {skill}
                        </Badge>
                      ))}
                    </div>
                  </div>
                  <div>
                    <h4 className="font-medium mb-2 text-sm">Skills Missing</h4>
                    <div className="flex flex-wrap gap-2">
                      {interaction.ai_response.skills_missing?.map((skill, idx) => (
                        <Badge key={idx} variant="secondary" className="bg-gray-100 text-gray-600">
                          {skill}
                        </Badge>
                      ))}
                    </div>
                  </div>
                </div>

                {/* Red Flags */}
                {interaction.ai_response.red_flags?.length > 0 && (
                  <div className="bg-red-50 border border-red-200 rounded-lg p-4">
                    <h4 className="font-medium mb-2 flex items-center gap-2 text-red-800">
                      <AlertCircle className="h-4 w-4" />
                      Red Flags
                    </h4>
                    <ul className="space-y-1">
                      {interaction.ai_response.red_flags.map((flag, idx) => (
                        <li key={idx} className="text-sm text-red-700">
                          • {flag}
                        </li>
                      ))}
                    </ul>
                  </div>
                )}

                {/* Suggested Questions */}
                {interaction.ai_response.suggested_questions?.length > 0 && (
                  <div>
                    <h4 className="font-medium mb-2">Suggested Interview Questions</h4>
                    <ol className="space-y-2">
                      {interaction.ai_response.suggested_questions.map((question, idx) => (
                        <li key={idx} className="text-sm text-gray-700">
                          {idx + 1}. {question}
                        </li>
                      ))}
                    </ol>
                  </div>
                )}

                {/* Next Step */}
                {interaction.ai_response.recommended_next_step && (
                  <div className="bg-blue-50 border border-blue-200 rounded-lg p-4">
                    <h4 className="font-medium mb-1 text-blue-800">Recommended Next Step</h4>
                    <p className="text-sm text-blue-700">
                      {interaction.ai_response.recommended_next_step}
                    </p>
                  </div>
                )}
              </CardContent>
            </Card>
          ))}
        </div>
      )}
    </div>
  );
}
