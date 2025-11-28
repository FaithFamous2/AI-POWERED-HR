import React, { useState, useRef, useEffect } from 'react';
import { useAuth } from './auth-context';
import { getServerUrl, getAuthHeaders } from '../utils/supabase/client';
import { Button } from './ui/button';
import { Input } from './ui/input';
import { Badge } from './ui/badge';
import { Tabs, TabsContent, TabsList, TabsTrigger } from './ui/tabs';
import { AIModelSelector } from './ai-model-selector';
import { 
  X, 
  Send, 
  Sparkles, 
  User, 
  Bot, 
  Lightbulb,
  TrendingUp,
  AlertTriangle,
  Award,
  Copy,
  Download,
  RefreshCw,
} from 'lucide-react';
import { toast } from 'sonner@2.0.3';

interface Message {
  id: string;
  role: 'user' | 'assistant';
  content: string;
  timestamp: string;
  suggestions?: string[];
  metadata?: {
    score?: number;
    skills?: string[];
    strengths?: string[];
    weaknesses?: string[];
  };
}

interface AIChatProps {
  candidateId: string;
  candidateName: string;
  onClose: () => void;
  onInteractionCreated: () => void;
}

export function AIChat({
  candidateId,
  candidateName,
  onClose,
  onInteractionCreated,
}: AIChatProps) {
  const { accessToken } = useAuth();
  const [messages, setMessages] = useState<Message[]>([
    {
      id: '1',
      role: 'assistant',
      content: `Hi! I'm your advanced AI assistant. I can help you analyze ${candidateName}'s CV, ask follow-up questions, identify skills and gaps, suggest interview questions, and provide detailed insights. What would you like to explore?`,
      timestamp: new Date().toISOString(),
      suggestions: [
        'Scrutinize this CV for any red flags',
        'Extract all technical skills and experience',
        'Suggest tailored interview questions',
        'Compare against job requirements',
        'Identify skill gaps and training needs',
      ],
    },
  ]);
  const [input, setInput] = useState('');
  const [loading, setLoading] = useState(false);
  const [contextMode, setContextMode] = useState<'general' | 'deep' | 'compare'>('general');
  const [selectedModel, setSelectedModel] = useState('llama-3.3-70b-versatile');
  const scrollRef = useRef<HTMLDivElement>(null);

  const quickPrompts = {
    general: [
      'Scrutinize this CV for any red flags',
      'Extract all technical skills',
      'Suggest interview questions',
      'Evaluate culture fit',
      'Compare to job requirements',
    ],
    deep: [
      'Analyze career progression and growth potential',
      'Identify leadership and soft skills indicators',
      'Evaluate problem-solving capabilities from experience',
      'Assess adaptability and learning mindset',
      'Review work-life balance and stability patterns',
    ],
    strategic: [
      'How does this candidate fit our team dynamics?',
      'What training would maximize their potential?',
      'Predict retention risk factors',
      'Suggest optimal onboarding approach',
      'Compare with top performers in similar roles',
    ],
  };

  useEffect(() => {
    if (scrollRef.current) {
      scrollRef.current.scrollTop = scrollRef.current.scrollHeight;
    }
  }, [messages]);

  async function sendMessage(content: string) {
    if (!content.trim()) return;

    const userMessage: Message = {
      id: Date.now().toString(),
      role: 'user',
      content,
      timestamp: new Date().toISOString(),
    };

    setMessages((prev) => [...prev, userMessage]);
    setInput('');
    setLoading(true);

    try {
      const response = await fetch(getServerUrl(`/candidates/${candidateId}/interactions`), {
        method: 'POST',
        headers: getAuthHeaders(accessToken || ''),
        body: JSON.stringify({ 
          message: content,
          context: contextMode,
          conversationHistory: messages.slice(-5), // Send last 5 messages for context
          model: selectedModel,
        }),
      });

      if (!response.ok) {
        throw new Error('Failed to send message');
      }

      const data = await response.json();
      const aiResponse = data.interaction.ai_response;

      // Format the AI response with enhanced structure
      let responseText = aiResponse.summary;
      
      if (aiResponse.strengths?.length > 0) {
        responseText += '\n\n**✨ Key Strengths:**\n' + 
          aiResponse.strengths.map((s: string) => `• ${s}`).join('\n');
      }
      
      if (aiResponse.weaknesses?.length > 0) {
        responseText += '\n\n**⚠️ Areas for consideration:**\n' + 
          aiResponse.weaknesses.map((w: string) => `• ${w}`).join('\n');
      }

      if (aiResponse.recommendations?.length > 0) {
        responseText += '\n\n**💡 Recommendations:**\n' + 
          aiResponse.recommendations.map((r: string) => `• ${r}`).join('\n');
      }

      // Generate follow-up suggestions
      const suggestions = generateFollowUpSuggestions(content, aiResponse);

      const assistantMessage: Message = {
        id: (Date.now() + 1).toString(),
        role: 'assistant',
        content: responseText,
        timestamp: new Date().toISOString(),
        suggestions,
        metadata: {
          score: aiResponse.score,
          skills: aiResponse.skills,
          strengths: aiResponse.strengths,
          weaknesses: aiResponse.weaknesses,
        },
      };

      setMessages((prev) => [...prev, assistantMessage]);
      onInteractionCreated();
    } catch (error) {
      console.error('Send message error:', error);
      toast.error('Failed to get AI response');
      
      const errorMessage: Message = {
        id: (Date.now() + 1).toString(),
        role: 'assistant',
        content: 'Sorry, I encountered an error. Please try again.',
        timestamp: new Date().toISOString(),
      };
      setMessages((prev) => [...prev, errorMessage]);
    } finally {
      setLoading(false);
    }
  }

  function generateFollowUpSuggestions(userQuery: string, aiResponse: any): string[] {
    const suggestions: string[] = [];
    
    if (userQuery.toLowerCase().includes('skill')) {
      suggestions.push('What are the gaps in technical skills?');
      suggestions.push('Suggest training to bridge skill gaps');
    }
    
    if (userQuery.toLowerCase().includes('experience')) {
      suggestions.push('How does their experience align with our needs?');
      suggestions.push('What unique value does this experience bring?');
    }
    
    if (userQuery.toLowerCase().includes('interview')) {
      suggestions.push('Generate behavioral interview questions');
      suggestions.push('What red flags should I watch for in interview?');
    }
    
    if (aiResponse.weaknesses?.length > 0) {
      suggestions.push('How critical are these weaknesses for the role?');
      suggestions.push('Can these gaps be addressed with training?');
    }

    if (suggestions.length === 0) {
      suggestions.push('What questions should I ask in the interview?');
      suggestions.push('How does this candidate compare to others?');
      suggestions.push('What are the retention risk factors?');
    }
    
    return suggestions.slice(0, 3);
  }

  function copyToClipboard(text: string) {
    navigator.clipboard.writeText(text);
    toast.success('Copied to clipboard');
  }

  function exportConversation() {
    const text = messages
      .map(m => `[${new Date(m.timestamp).toLocaleString()}] ${m.role.toUpperCase()}: ${m.content}`)
      .join('\n\n');
    
    const blob = new Blob([text], { type: 'text/plain' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `ai-chat-${candidateName}-${Date.now()}.txt`;
    a.click();
    URL.revokeObjectURL(url);
    toast.success('Conversation exported');
  }

  function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    sendMessage(input);
  }

  return (
    <div className="fixed inset-y-0 right-0 w-[600px] bg-white shadow-2xl border-l border-gray-200 flex flex-col z-50">
      {/* Header */}
      <div className="p-4 border-b border-gray-200 space-y-3">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-2">
            <Sparkles className="h-5 w-5 text-blue-500" />
            <div>
              <h2 className="font-medium">Advanced AI Assistant</h2>
              <p className="text-sm text-gray-500">{candidateName}</p>
            </div>
          </div>
          <div className="flex items-center gap-2">
            <AIModelSelector 
              selectedModel={selectedModel}
              onModelChange={setSelectedModel}
              compact
            />
            <Button variant="ghost" size="icon" onClick={exportConversation} title="Export conversation">
              <Download className="h-4 w-4" />
            </Button>
            <Button variant="ghost" size="icon" onClick={onClose}>
              <X className="h-5 w-5" />
            </Button>
          </div>
        </div>
      </div>

      {/* Context Mode Tabs */}
      <div className="border-b bg-gray-50">
        <Tabs value={contextMode} onValueChange={(v) => setContextMode(v as any)} className="w-full">
          <TabsList className="w-full justify-start rounded-none border-b-0">
            <TabsTrigger value="general" className="text-xs">
              <Lightbulb className="h-3 w-3 mr-1" />
              General
            </TabsTrigger>
            <TabsTrigger value="deep" className="text-xs">
              <TrendingUp className="h-3 w-3 mr-1" />
              Deep Analysis
            </TabsTrigger>
            <TabsTrigger value="compare" className="text-xs">
              <Award className="h-3 w-3 mr-1" />
              Strategic
            </TabsTrigger>
          </TabsList>
        </Tabs>
      </div>

      {/* Quick Prompts */}
      <div className="p-4 border-b border-gray-200 bg-gray-50">
        <p className="text-xs text-gray-600 mb-2">Quick prompts:</p>
        <div className="flex flex-wrap gap-2">
          {(contextMode === 'general' ? quickPrompts.general :
            contextMode === 'deep' ? quickPrompts.deep : 
            quickPrompts.strategic).map((prompt, idx) => (
            <Button
              key={idx}
              variant="outline"
              size="sm"
              onClick={() => sendMessage(prompt)}
              disabled={loading}
              className="text-xs"
            >
              {prompt}
            </Button>
          ))}
        </div>
      </div>

      {/* Messages */}
      <div className="flex-1 overflow-y-auto p-4 scroll-smooth" ref={scrollRef}>
        <div className="space-y-4">
          {messages.map((message) => (
            <div key={message.id}>
              <div
                className={`flex gap-3 ${
                  message.role === 'user' ? 'justify-end' : 'justify-start'
                }`}
              >
                {message.role === 'assistant' && (
                  <div className="w-8 h-8 rounded-full bg-blue-100 flex items-center justify-center flex-shrink-0">
                    <Bot className="h-4 w-4 text-blue-600" />
                  </div>
                )}
                <div
                  className={`max-w-[80%] rounded-lg p-3 ${
                    message.role === 'user'
                      ? 'bg-blue-600 text-white'
                      : 'bg-gray-100 text-gray-900'
                  }`}
                >
                  <div className="flex items-start justify-between gap-2 mb-1">
                    <p className="text-sm whitespace-pre-wrap flex-1">{message.content}</p>
                    {message.role === 'assistant' && (
                      <Button
                        variant="ghost"
                        size="icon"
                        className="h-6 w-6 -mt-1"
                        onClick={() => copyToClipboard(message.content)}
                      >
                        <Copy className="h-3 w-3" />
                      </Button>
                    )}
                  </div>
                  
                  {/* Metadata badges */}
                  {message.metadata && (
                    <div className="flex flex-wrap gap-1 mt-2">
                      {message.metadata.score !== undefined && (
                        <Badge variant="secondary" className="text-xs">
                          Score: {message.metadata.score}
                        </Badge>
                      )}
                      {message.metadata.skills && message.metadata.skills.length > 0 && (
                        <Badge variant="secondary" className="text-xs">
                          {message.metadata.skills.length} skills found
                        </Badge>
                      )}
                    </div>
                  )}
                  
                  <p
                    className={`text-xs mt-2 ${
                      message.role === 'user' ? 'text-blue-200' : 'text-gray-500'
                    }`}
                  >
                    {new Date(message.timestamp).toLocaleTimeString()}
                  </p>
                </div>
                {message.role === 'user' && (
                  <div className="w-8 h-8 rounded-full bg-gray-200 flex items-center justify-center flex-shrink-0">
                    <User className="h-4 w-4 text-gray-600" />
                  </div>
                )}
              </div>
              
              {/* Follow-up suggestions */}
              {message.role === 'assistant' && message.suggestions && message.suggestions.length > 0 && (
                <div className="ml-11 mt-2 space-y-1">
                  <p className="text-xs text-gray-500 mb-1">💡 Follow-up questions:</p>
                  {message.suggestions.map((suggestion, idx) => (
                    <Button
                      key={idx}
                      variant="ghost"
                      size="sm"
                      onClick={() => sendMessage(suggestion)}
                      disabled={loading}
                      className="text-xs h-7 w-full justify-start text-left bg-blue-50 hover:bg-blue-100"
                    >
                      {suggestion}
                    </Button>
                  ))}
                </div>
              )}
            </div>
          ))}
          {loading && (
            <div className="flex gap-3">
              <div className="w-8 h-8 rounded-full bg-blue-100 flex items-center justify-center">
                <Bot className="h-4 w-4 text-blue-600 animate-pulse" />
              </div>
              <div className="bg-gray-100 rounded-lg p-3">
                <div className="flex gap-1">
                  <div className="w-2 h-2 bg-gray-400 rounded-full animate-bounce" />
                  <div className="w-2 h-2 bg-gray-400 rounded-full animate-bounce delay-100" />
                  <div className="w-2 h-2 bg-gray-400 rounded-full animate-bounce delay-200" />
                </div>
              </div>
            </div>
          )}
        </div>
      </div>

      {/* Input */}
      <form onSubmit={handleSubmit} className="p-4 border-t border-gray-200">
        <div className="flex gap-2">
          <Input
            value={input}
            onChange={(e) => setInput(e.target.value)}
            placeholder="Ask about this candidate..."
            disabled={loading}
          />
          <Button type="submit" disabled={loading || !input.trim()}>
            <Send className="h-4 w-4" />
          </Button>
        </div>
      </form>
    </div>
  );
}
