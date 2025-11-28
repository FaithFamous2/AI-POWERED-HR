import React, { useState, useEffect } from 'react';
import { useAuth } from './auth-context';
import { getServerUrl, getAuthHeaders } from '../utils/supabase/client';
import { Card, CardContent, CardHeader, CardTitle } from './ui/card';
import { Button } from './ui/button';
import { Badge } from './ui/badge';
import { ScrollArea } from './ui/scroll-area';
import { Skeleton } from './ui/skeleton';
import { toast } from 'sonner@2.0.3';
import {
  Lightbulb,
  Copy,
  RefreshCw,
  CheckCircle2,
  Target,
  Brain,
  TrendingUp,
} from 'lucide-react';

interface QuestionCategory {
  category: string;
  icon: any;
  color: string;
  questions: string[];
}

interface SmartQuestionsProps {
  candidateId: string;
  candidateName: string;
  appliedRole: string;
}

export function SmartQuestions({
  candidateId,
  candidateName,
  appliedRole,
}: SmartQuestionsProps) {
  const { accessToken } = useAuth();
  const [questions, setQuestions] = useState<QuestionCategory[]>([]);
  const [loading, setLoading] = useState(true);
  const [generating, setGenerating] = useState(false);

  useEffect(() => {
    generateQuestions();
  }, [candidateId]);

  async function generateQuestions() {
    setGenerating(true);
    try {
      const response = await fetch(
        getServerUrl(`/candidates/${candidateId}/generate-questions`),
        {
          method: 'POST',
          headers: getAuthHeaders(accessToken || ''),
        }
      );

      if (response.ok) {
        const data = await response.json();
        
        // Organize questions by category
        const categorized: QuestionCategory[] = [
          {
            category: 'Technical Skills',
            icon: Brain,
            color: 'text-blue-600',
            questions: data.questions.technical || [],
          },
          {
            category: 'Experience & Background',
            icon: TrendingUp,
            color: 'text-purple-600',
            questions: data.questions.experience || [],
          },
          {
            category: 'Problem Solving',
            icon: Lightbulb,
            color: 'text-yellow-600',
            questions: data.questions.problemSolving || [],
          },
          {
            category: 'Role-Specific',
            icon: Target,
            color: 'text-green-600',
            questions: data.questions.roleSpecific || [],
          },
        ];

        setQuestions(categorized.filter(cat => cat.questions.length > 0));
      }
    } catch (error) {
      console.error('Failed to generate questions:', error);
      toast.error('Failed to generate questions');
      
      // Fallback to generic questions
      setQuestions([
        {
          category: 'General',
          icon: Lightbulb,
          color: 'text-gray-600',
          questions: [
            'Tell me about your most challenging project and how you handled it.',
            'What interests you most about this role?',
            'How do you stay updated with industry trends?',
            'Describe a time when you had to learn a new technology quickly.',
            'What are your career goals for the next 3-5 years?',
          ],
        },
      ]);
    } finally {
      setLoading(false);
      setGenerating(false);
    }
  }

  function copyQuestion(question: string) {
    navigator.clipboard.writeText(question);
    toast.success('Question copied to clipboard');
  }

  if (loading) {
    return (
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <Lightbulb className="h-5 w-5" />
            AI-Generated Interview Questions
          </CardTitle>
        </CardHeader>
        <CardContent>
          <div className="space-y-4">
            {[1, 2, 3].map((i) => (
              <Skeleton key={i} className="h-20 w-full" />
            ))}
          </div>
        </CardContent>
      </Card>
    );
  }

  return (
    <Card>
      <CardHeader>
        <div className="flex items-center justify-between">
          <CardTitle className="flex items-center gap-2">
            <Lightbulb className="h-5 w-5 text-yellow-600" />
            AI-Generated Interview Questions
          </CardTitle>
          <Button
            variant="outline"
            size="sm"
            onClick={generateQuestions}
            disabled={generating}
          >
            <RefreshCw className={`h-4 w-4 mr-2 ${generating ? 'animate-spin' : ''}`} />
            Regenerate
          </Button>
        </div>
        <p className="text-sm text-gray-600">
          Tailored questions for {candidateName} based on CV analysis
        </p>
      </CardHeader>
      <CardContent>
        <ScrollArea className="h-[600px]">
          <div className="space-y-6">
            {questions.map((category, catIdx) => {
              const Icon = category.icon;
              return (
                <div key={catIdx}>
                  <div className="flex items-center gap-2 mb-3">
                    <Icon className={`h-5 w-5 ${category.color}`} />
                    <h3 className="font-medium">{category.category}</h3>
                    <Badge variant="secondary" className="ml-auto">
                      {category.questions.length}
                    </Badge>
                  </div>
                  <div className="space-y-3">
                    {category.questions.map((question, qIdx) => (
                      <div
                        key={qIdx}
                        className="border rounded-lg p-4 hover:bg-gray-50 transition-colors group"
                      >
                        <div className="flex items-start justify-between gap-3">
                          <div className="flex-1">
                            <div className="flex items-start gap-2">
                              <CheckCircle2 className="h-4 w-4 text-gray-400 mt-0.5 flex-shrink-0" />
                              <p className="text-sm text-gray-700">{question}</p>
                            </div>
                          </div>
                          <Button
                            variant="ghost"
                            size="icon"
                            onClick={() => copyQuestion(question)}
                            className="opacity-0 group-hover:opacity-100 transition-opacity"
                          >
                            <Copy className="h-4 w-4" />
                          </Button>
                        </div>
                      </div>
                    ))}
                  </div>
                </div>
              );
            })}
          </div>
        </ScrollArea>
      </CardContent>
    </Card>
  );
}
