import React, { useState, useEffect } from 'react';
import { useAuth } from './auth-context';
import { getServerUrl, getAuthHeaders } from '../utils/supabase/client';
import { Card, CardContent } from './ui/card';
import { Button } from './ui/button';
import { Badge } from './ui/badge';
import { ScrollArea } from './ui/scroll-area';
import { Input } from './ui/input';
import { Textarea } from './ui/textarea';
import { toast } from 'sonner@2.0.3';
import {
  ChevronLeft,
  ChevronRight,
  Maximize2,
  FileText,
  MessageSquare,
  Save,
  Star,
  Award,
  AlertCircle,
  Clock,
  User,
  Mail,
  Phone,
  Briefcase,
} from 'lucide-react';

interface Candidate {
  id: string;
  name: string;
  email: string;
  phone: string | null;
  applied_role: string;
  status: string;
  score: number | null;
  tags: string[];
  notes: string | null;
}

interface MeetingNote {
  timestamp: string;
  note: string;
  author: string;
}

interface MeetingModeProps {
  initialCandidateId?: string;
  onExit: () => void;
}

export function MeetingMode({ initialCandidateId, onExit }: MeetingModeProps) {
  const { accessToken, user } = useAuth();
  const [candidates, setCandidates] = useState<Candidate[]>([]);
  const [currentIndex, setCurrentIndex] = useState(0);
  const [currentCandidate, setCurrentCandidate] = useState<Candidate | null>(null);
  const [latestAnalysis, setLatestAnalysis] = useState<any>(null);
  const [meetingNotes, setMeetingNotes] = useState<MeetingNote[]>([]);
  const [currentNote, setCurrentNote] = useState('');
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    fetchCandidates();
  }, []);

  useEffect(() => {
    if (candidates.length > 0) {
      loadCandidateDetail(candidates[currentIndex].id);
    }
  }, [currentIndex, candidates]);

  async function fetchCandidates() {
    try {
      const response = await fetch(getServerUrl('/candidates'), {
        headers: getAuthHeaders(accessToken || ''),
      });

      if (response.ok) {
        const data = await response.json();
        const activeCandidates = data.candidates.filter(
          (c: Candidate) => ['Screening', 'Interview', 'Offer'].includes(c.status)
        );
        setCandidates(activeCandidates);
        
        // Set initial index if candidate ID provided
        if (initialCandidateId) {
          const idx = activeCandidates.findIndex((c: Candidate) => c.id === initialCandidateId);
          if (idx !== -1) setCurrentIndex(idx);
        }
      }
    } catch (error) {
      console.error('Failed to fetch candidates:', error);
    } finally {
      setLoading(false);
    }
  }

  async function loadCandidateDetail(candidateId: string) {
    try {
      const response = await fetch(getServerUrl(`/candidates/${candidateId}`), {
        headers: getAuthHeaders(accessToken || ''),
      });

      if (response.ok) {
        const data = await response.json();
        setCurrentCandidate(data.candidate);
        
        if (data.interactions && data.interactions.length > 0) {
          setLatestAnalysis(data.interactions[0].ai_response);
        } else {
          setLatestAnalysis(null);
        }
        
        // Load meeting notes from localStorage
        const savedNotes = localStorage.getItem(`meeting_notes_${candidateId}`);
        if (savedNotes) {
          setMeetingNotes(JSON.parse(savedNotes));
        } else {
          setMeetingNotes([]);
        }
      }
    } catch (error) {
      console.error('Failed to load candidate detail:', error);
    }
  }

  function addNote() {
    if (!currentNote.trim() || !currentCandidate) return;

    const newNote: MeetingNote = {
      timestamp: new Date().toISOString(),
      note: currentNote.trim(),
      author: user?.email || 'Unknown',
    };

    const updatedNotes = [...meetingNotes, newNote];
    setMeetingNotes(updatedNotes);
    
    // Save to localStorage
    localStorage.setItem(
      `meeting_notes_${currentCandidate.id}`,
      JSON.stringify(updatedNotes)
    );
    
    setCurrentNote('');
    toast.success('Note saved');
  }

  function navigateNext() {
    if (currentIndex < candidates.length - 1) {
      setCurrentIndex(currentIndex + 1);
    }
  }

  function navigatePrevious() {
    if (currentIndex > 0) {
      setCurrentIndex(currentIndex - 1);
    }
  }

  function getScoreColor(score: number) {
    if (score >= 80) return 'bg-green-100 text-green-700';
    if (score >= 60) return 'bg-yellow-100 text-yellow-700';
    return 'bg-red-100 text-red-700';
  }

  if (loading || !currentCandidate) {
    return (
      <div className="h-screen flex items-center justify-center">
        <div className="text-center">
          <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-blue-600 mx-auto mb-4" />
          <p className="text-gray-600">Loading meeting mode...</p>
        </div>
      </div>
    );
  }

  return (
    <div className="h-screen flex flex-col bg-gray-50">
      {/* Header */}
      <div className="bg-white border-b px-6 py-4">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-4">
            <Button variant="outline" size="icon" onClick={onExit}>
              <Maximize2 className="h-4 w-4" />
            </Button>
            <div>
              <h1 className="text-xl">Meeting Mode</h1>
              <p className="text-sm text-gray-600">
                Candidate {currentIndex + 1} of {candidates.length}
              </p>
            </div>
          </div>
          
          <div className="flex items-center gap-2">
            <Button
              variant="outline"
              onClick={navigatePrevious}
              disabled={currentIndex === 0}
            >
              <ChevronLeft className="h-4 w-4 mr-2" />
              Previous
            </Button>
            <Button
              variant="outline"
              onClick={navigateNext}
              disabled={currentIndex === candidates.length - 1}
            >
              Next
              <ChevronRight className="h-4 w-4 ml-2" />
            </Button>
          </div>
        </div>
      </div>

      <div className="flex-1 overflow-hidden">
        <div className="grid grid-cols-12 gap-6 p-6 h-full">
          {/* Main Content */}
          <div className="col-span-8 space-y-6 overflow-auto">
            {/* Candidate Header */}
            <Card>
              <CardContent className="p-6">
                <div className="flex items-start justify-between mb-4">
                  <div className="flex items-start gap-4">
                    <div className="w-20 h-20 rounded-full bg-gradient-to-br from-blue-500 to-purple-600 flex items-center justify-center text-white text-3xl">
                      {currentCandidate.name.charAt(0).toUpperCase()}
                    </div>
                    <div>
                      <h2 className="text-3xl mb-2">{currentCandidate.name}</h2>
                      <div className="space-y-1 text-gray-600">
                        <div className="flex items-center gap-2">
                          <Mail className="h-4 w-4" />
                          <span className="text-sm">{currentCandidate.email}</span>
                        </div>
                        {currentCandidate.phone && (
                          <div className="flex items-center gap-2">
                            <Phone className="h-4 w-4" />
                            <span className="text-sm">{currentCandidate.phone}</span>
                          </div>
                        )}
                        <div className="flex items-center gap-2">
                          <Briefcase className="h-4 w-4" />
                          <span className="text-sm">{currentCandidate.applied_role}</span>
                        </div>
                      </div>
                    </div>
                  </div>

                  {currentCandidate.score !== null && (
                    <div className="text-center px-8 py-4 border rounded-lg">
                      <div className="text-5xl mb-1">{currentCandidate.score}</div>
                      <p className="text-sm text-gray-600">AI Score</p>
                    </div>
                  )}
                </div>

                <div className="flex items-center gap-2">
                  <Badge className={getScoreColor(currentCandidate.score || 0)}>
                    {currentCandidate.status}
                  </Badge>
                  {currentCandidate.tags.map((tag, idx) => (
                    <Badge key={idx} variant="secondary">{tag}</Badge>
                  ))}
                </div>
              </CardContent>
            </Card>

            {/* AI Analysis */}
            {latestAnalysis && (
              <>
                {/* Summary */}
                <Card>
                  <CardContent className="p-6">
                    <div className="flex items-center gap-2 mb-4">
                      <FileText className="h-5 w-5 text-blue-600" />
                      <h3 className="font-medium">AI Analysis Summary</h3>
                    </div>
                    <p className="text-gray-700 leading-relaxed">{latestAnalysis.summary}</p>
                  </CardContent>
                </Card>

                <div className="grid grid-cols-2 gap-6">
                  {/* Strengths */}
                  <Card>
                    <CardContent className="p-6">
                      <div className="flex items-center gap-2 mb-4">
                        <Award className="h-5 w-5 text-green-600" />
                        <h3 className="font-medium">Key Strengths</h3>
                      </div>
                      <ul className="space-y-2">
                        {latestAnalysis.strengths?.slice(0, 6).map((strength: string, idx: number) => (
                          <li key={idx} className="flex items-start gap-2 text-sm">
                            <Star className="h-4 w-4 text-green-600 mt-0.5 flex-shrink-0" />
                            <span>{strength}</span>
                          </li>
                        ))}
                      </ul>
                    </CardContent>
                  </Card>

                  {/* Areas for Improvement */}
                  <Card>
                    <CardContent className="p-6">
                      <div className="flex items-center gap-2 mb-4">
                        <AlertCircle className="h-5 w-5 text-yellow-600" />
                        <h3 className="font-medium">Considerations</h3>
                      </div>
                      <ul className="space-y-2">
                        {latestAnalysis.weaknesses?.slice(0, 6).map((weakness: string, idx: number) => (
                          <li key={idx} className="flex items-start gap-2 text-sm">
                            <AlertCircle className="h-4 w-4 text-yellow-600 mt-0.5 flex-shrink-0" />
                            <span>{weakness}</span>
                          </li>
                        ))}
                      </ul>
                    </CardContent>
                  </Card>
                </div>

                {/* Skills */}
                {latestAnalysis.skills && latestAnalysis.skills.length > 0 && (
                  <Card>
                    <CardContent className="p-6">
                      <h3 className="font-medium mb-4">Technical Skills</h3>
                      <div className="flex flex-wrap gap-2">
                        {latestAnalysis.skills.map((skill: string, idx: number) => (
                          <Badge key={idx} variant="outline" className="px-3 py-1">
                            {skill}
                          </Badge>
                        ))}
                      </div>
                    </CardContent>
                  </Card>
                )}
              </>
            )}
          </div>

          {/* Notes Panel */}
          <div className="col-span-4">
            <Card className="h-full flex flex-col">
              <CardContent className="p-6 flex flex-col h-full">
                <div className="flex items-center gap-2 mb-4">
                  <MessageSquare className="h-5 w-5 text-blue-600" />
                  <h3 className="font-medium">Meeting Notes</h3>
                </div>

                {/* Existing Notes */}
                <ScrollArea className="flex-1 mb-4 -mx-2 px-2">
                  <div className="space-y-3">
                    {meetingNotes.map((note, idx) => (
                      <div key={idx} className="border rounded-lg p-3 bg-gray-50">
                        <div className="flex items-center gap-2 mb-2">
                          <Clock className="h-3 w-3 text-gray-400" />
                          <span className="text-xs text-gray-500">
                            {new Date(note.timestamp).toLocaleString()}
                          </span>
                        </div>
                        <p className="text-sm text-gray-700 mb-1">{note.note}</p>
                        <p className="text-xs text-gray-500">{note.author}</p>
                      </div>
                    ))}
                    {meetingNotes.length === 0 && (
                      <p className="text-sm text-gray-500 text-center py-8">
                        No notes yet. Add your first note below.
                      </p>
                    )}
                  </div>
                </ScrollArea>

                {/* Add Note */}
                <div className="space-y-2">
                  <Textarea
                    value={currentNote}
                    onChange={(e) => setCurrentNote(e.target.value)}
                    placeholder="Add a note about this candidate..."
                    className="min-h-[100px] resize-none"
                  />
                  <Button onClick={addNote} className="w-full" disabled={!currentNote.trim()}>
                    <Save className="h-4 w-4 mr-2" />
                    Save Note
                  </Button>
                </div>
              </CardContent>
            </Card>
          </div>
        </div>
      </div>
    </div>
  );
}
