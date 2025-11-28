import React, { useState, useEffect } from 'react';
import { useAuth } from './auth-context';
import { getServerUrl, getAuthHeaders } from '../utils/supabase/client';
import { Card, CardContent } from './ui/card';
import { Button } from './ui/button';
import { Input } from './ui/input';
import { Badge } from './ui/badge';
import { ScrollArea } from './ui/scroll-area';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from './ui/select';
import { Skeleton } from './ui/skeleton';
import { toast } from 'sonner@2.0.3';
import { Send, Minimize2, User, Bot, FileText } from 'lucide-react';

interface Candidate {
  id: string;
  name: string;
  email: string;
  applied_role: string;
  score: number | null;
}

interface Interaction {
  id: string;
  ai_response: any;
  created_at: string;
}

interface Message {
  id: string;
  role: 'user' | 'assistant';
  content: string;
  timestamp: string;
}

interface InterviewModeProps {
  onExit: () => void;
}

export function InterviewMode({ onExit }: InterviewModeProps) {
  const { accessToken } = useAuth();
  const [candidates, setCandidates] = useState<Candidate[]>([]);
  const [selectedCandidate, setSelectedCandidate] = useState<string>('');
  const [candidateData, setCandidateData] = useState<Candidate | null>(null);
  const [interactions, setInteractions] = useState<Interaction[]>([]);
  const [messages, setMessages] = useState<Message[]>([]);
  const [input, setInput] = useState('');
  const [loading, setLoading] = useState(false);
  const [notesVisible, setNotesVisible] = useState(true);

  useEffect(() => {
    fetchCandidates();
  }, []);

  useEffect(() => {
    if (selectedCandidate) {
      fetchCandidateData();
    }
  }, [selectedCandidate]);

  async function fetchCandidates() {
    try {
      const response = await fetch(getServerUrl('/candidates'), {
        headers: getAuthHeaders(accessToken || ''),
      });

      if (response.ok) {
        const data = await response.json();
        setCandidates(data.candidates.filter((c: Candidate) => 
          ['Screening', 'Interview'].includes(c.status)
        ));
      }
    } catch (error) {
      console.error('Failed to fetch candidates:', error);
    }
  }

  async function fetchCandidateData() {
    try {
      const response = await fetch(getServerUrl(`/candidates/${selectedCandidate}`), {
        headers: getAuthHeaders(accessToken || ''),
      });

      if (response.ok) {
        const data = await response.json();
        setCandidateData(data.candidate);
        setInteractions(data.interactions || []);
        
        // Initialize with a welcome message
        setMessages([
          {
            id: '1',
            role: 'assistant',
            content: `Welcome to the interview for ${data.candidate.name}. I have access to their CV and previous analyses. Feel free to ask any questions about the candidate.`,
            timestamp: new Date().toISOString(),
          },
        ]);
      }
    } catch (error) {
      console.error('Failed to fetch candidate data:', error);
    }
  }

  async function sendMessage() {
    if (!input.trim() || !selectedCandidate) return;

    const userMessage: Message = {
      id: Date.now().toString(),
      role: 'user',
      content: input,
      timestamp: new Date().toISOString(),
    };

    setMessages((prev) => [...prev, userMessage]);
    setInput('');
    setLoading(true);

    try {
      const response = await fetch(getServerUrl(`/candidates/${selectedCandidate}/interactions`), {
        method: 'POST',
        headers: getAuthHeaders(accessToken || ''),
        body: JSON.stringify({ message: input }),
      });

      if (!response.ok) {
        throw new Error('Failed to send message');
      }

      const data = await response.json();
      const aiResponse = data.interaction.ai_response;

      const assistantMessage: Message = {
        id: (Date.now() + 1).toString(),
        role: 'assistant',
        content: aiResponse.summary,
        timestamp: new Date().toISOString(),
      };

      setMessages((prev) => [...prev, assistantMessage]);
    } catch (error) {
      console.error('Send message error:', error);
      toast.error('Failed to get AI response');
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="p-8">
      {/* Header */}
      <div className="flex items-center justify-between mb-6">
        <div>
          <h1 className="text-3xl mb-2">Interview Mode</h1>
          <p className="text-gray-600">Real-time AI-assisted interviewing</p>
        </div>
        <div className="flex items-center gap-3">
          <Button
            variant="outline"
            onClick={() => setNotesVisible(!notesVisible)}
          >
            <Minimize2 className="mr-2 h-4 w-4" />
            {notesVisible ? 'Hide' : 'Show'} Notes
          </Button>
          <Button variant="outline" onClick={onExit}>
            Exit Interview Mode
          </Button>
        </div>
      </div>

      {/* Candidate Selector */}
      <div className="mb-6">
        <Select value={selectedCandidate} onValueChange={setSelectedCandidate}>
          <SelectTrigger className="max-w-md">
            <SelectValue placeholder="Select a candidate to interview..." />
          </SelectTrigger>
          <SelectContent>
            {candidates.length === 0 ? (
              <div className="p-2 text-sm text-gray-500">
                No candidates in interview stage
              </div>
            ) : (
              candidates.map((candidate) => (
                <SelectItem key={candidate.id} value={candidate.id}>
                  {candidate.name} - {candidate.applied_role}
                </SelectItem>
              ))
            )}
          </SelectContent>
        </Select>
      </div>

      {!selectedCandidate ? (
        <Card>
          <CardContent className="py-12 text-center text-gray-500">
            <User className="h-12 w-12 mx-auto mb-4 opacity-50" />
            <p>Select a candidate to start the interview</p>
          </CardContent>
        </Card>
      ) : (
        <div className="grid grid-cols-12 gap-6">
          {/* Chat Area */}
          <div className={`${notesVisible ? 'col-span-8' : 'col-span-12'}`}>
            <Card className="h-[600px] flex flex-col">
              {/* Candidate Header */}
              {candidateData && (
                <div className="p-4 border-b">
                  <div className="flex items-center justify-between">
                    <div>
                      <h3 className="font-medium">{candidateData.name}</h3>
                      <p className="text-sm text-gray-600">{candidateData.applied_role}</p>
                    </div>
                    {candidateData.score !== null && (
                      <div className="text-center px-4 py-2 border rounded">
                        <div className="text-2xl">{candidateData.score}</div>
                        <p className="text-xs text-gray-500">AI Score</p>
                      </div>
                    )}
                  </div>
                </div>
              )}

              {/* Messages */}
              <ScrollArea className="flex-1 p-4">
                <div className="space-y-4">
                  {messages.map((message) => (
                    <div
                      key={message.id}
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
                        <p className="text-sm whitespace-pre-wrap">{message.content}</p>
                        <p
                          className={`text-xs mt-1 ${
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
                  ))}
                  {loading && (
                    <div className="flex gap-3">
                      <div className="w-8 h-8 rounded-full bg-blue-100 flex items-center justify-center">
                        <Bot className="h-4 w-4 text-blue-600" />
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
              </ScrollArea>

              {/* Input */}
              <div className="p-4 border-t">
                <div className="flex gap-2">
                  <Input
                    value={input}
                    onChange={(e) => setInput(e.target.value)}
                    placeholder="Ask about the candidate..."
                    onKeyPress={(e) => e.key === 'Enter' && sendMessage()}
                    disabled={loading}
                  />
                  <Button onClick={sendMessage} disabled={loading || !input.trim()}>
                    <Send className="h-4 w-4" />
                  </Button>
                </div>
              </div>
            </Card>
          </div>

          {/* Notes Panel */}
          {notesVisible && (
            <div className="col-span-4">
              <Card className="h-[600px]">
                <CardContent className="p-4 h-full overflow-auto">
                  <h3 className="font-medium mb-4">Previous Analyses</h3>
                  {interactions.length === 0 ? (
                    <p className="text-sm text-gray-500">No previous analyses</p>
                  ) : (
                    <div className="space-y-4">
                      {interactions.slice(0, 3).map((interaction) => (
                        <div key={interaction.id} className="border rounded-lg p-3">
                          <div className="flex items-center justify-between mb-2">
                            <FileText className="h-4 w-4 text-gray-400" />
                            <Badge variant="secondary">
                              {interaction.ai_response.score}
                            </Badge>
                          </div>
                          <p className="text-xs text-gray-600 line-clamp-3">
                            {interaction.ai_response.summary}
                          </p>
                          <p className="text-xs text-gray-400 mt-2">
                            {new Date(interaction.created_at).toLocaleDateString()}
                          </p>
                        </div>
                      ))}
                    </div>
                  )}
                </CardContent>
              </Card>
            </div>
          )}
        </div>
      )}
    </div>
  );
}
