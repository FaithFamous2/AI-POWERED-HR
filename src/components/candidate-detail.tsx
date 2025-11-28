import React, { useState, useEffect } from 'react';
import { useAuth } from './auth-context';
import { getServerUrl, getAuthHeaders } from '../utils/supabase/client';
import { Card, CardContent, CardHeader, CardTitle } from './ui/card';
import { Button } from './ui/button';
import { Badge } from './ui/badge';
import { Tabs, TabsContent, TabsList, TabsTrigger } from './ui/tabs';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from './ui/select';
import { Skeleton } from './ui/skeleton';
import { toast } from 'sonner@2.0.3';
import {
  ArrowLeft,
  Upload,
  MessageSquare,
  FileText,
  Clock,
  Star,
  User,
  Mail,
  Phone,
  Briefcase,
} from 'lucide-react';
import { CVViewer } from './cv-viewer';
import { AIChat } from './ai-chat';
import { InteractionsTab } from './interactions-tab';
import { SmartQuestions } from './smart-questions';
import { CandidateTimeline } from './candidate-timeline';
import { AIChatSidebar } from './ai-chat-sidebar';

interface Candidate {
  id: string;
  name: string;
  email: string;
  phone: string | null;
  applied_role: string;
  status: string;
  score: number | null;
  tags: string[];
  source: string | null;
  notes: string | null;
  created_at: string;
}

interface CV {
  id: string;
  file_url: string;
  file_name: string;
  file_size: number;
  file_type: string;
  uploaded_at: string;
}

interface Interaction {
  id: string;
  template_name: string | null;
  ai_response: any;
  score: number;
  created_at: string;
  user_id: string;
}

interface CandidateDetailProps {
  candidateId: string;
  onNavigate: (page: string) => void;
}

export function CandidateDetail({ candidateId, onNavigate }: CandidateDetailProps) {
  const { accessToken } = useAuth();
  const [candidate, setCandidate] = useState<Candidate | null>(null);
  const [cv, setCV] = useState<CV | null>(null);
  const [interactions, setInteractions] = useState<Interaction[]>([]);
  const [loading, setLoading] = useState(true);
  const [uploading, setUploading] = useState(false);
  const [chatOpen, setChatOpen] = useState(false);
  const [aiSidebarOpen, setAiSidebarOpen] = useState(false);
  const [activeTab, setActiveTab] = useState('overview');

  useEffect(() => {
    fetchCandidateData();
  }, [candidateId]);

  async function fetchCandidateData() {
    try {
      const response = await fetch(getServerUrl(`/candidates/${candidateId}`), {
        headers: getAuthHeaders(accessToken || ''),
      });

      if (response.ok) {
        const data = await response.json();
        setCandidate(data.candidate);
        setCV(data.cv);
        setInteractions(data.interactions || []);
      }
    } catch (error) {
      console.error('Failed to fetch candidate:', error);
    } finally {
      setLoading(false);
    }
  }

  async function handleCVUpload(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    if (!file) return;

    setUploading(true);

    try {
      const formData = new FormData();
      formData.append('file', file);

      const response = await fetch(getServerUrl(`/candidates/${candidateId}/cv`), {
        method: 'POST',
        headers: {
          Authorization: `Bearer ${accessToken}`,
        },
        body: formData,
      });

      if (!response.ok) {
        throw new Error('Failed to upload CV');
      }

      const data = await response.json();
      setCV(data.cv);
      toast.success('CV uploaded successfully');
      
      // Refresh data
      await fetchCandidateData();
    } catch (error) {
      console.error('Upload CV error:', error);
      toast.error('Failed to upload CV');
    } finally {
      setUploading(false);
    }
  }

  async function handleStatusChange(newStatus: string) {
    try {
      const response = await fetch(getServerUrl(`/candidates/${candidateId}`), {
        method: 'PUT',
        headers: getAuthHeaders(accessToken || ''),
        body: JSON.stringify({ status: newStatus }),
      });

      if (response.ok) {
        const data = await response.json();
        setCandidate(data.candidate);
        toast.success('Status updated');
      }
    } catch (error) {
      console.error('Update status error:', error);
      toast.error('Failed to update status');
    }
  }

  function getStatusColor(status: string) {
    const colors: Record<string, string> = {
      'New': 'bg-blue-100 text-blue-700',
      'Screening': 'bg-yellow-100 text-yellow-700',
      'Interview': 'bg-purple-100 text-purple-700',
      'Offer': 'bg-green-100 text-green-700',
      'Rejected': 'bg-red-100 text-red-700',
      'Hired': 'bg-emerald-100 text-emerald-700',
    };
    return colors[status] || 'bg-gray-100 text-gray-700';
  }

  function formatFileSize(bytes: number) {
    if (bytes < 1024) return bytes + ' B';
    if (bytes < 1024 * 1024) return (bytes / 1024).toFixed(1) + ' KB';
    return (bytes / (1024 * 1024)).toFixed(1) + ' MB';
  }

  if (loading) {
    return (
      <div className="p-8">
        <Skeleton className="h-10 w-64 mb-6" />
        <Skeleton className="h-96" />
      </div>
    );
  }

  if (!candidate) {
    return (
      <div className="p-8">
        <Button variant="ghost" onClick={() => onNavigate('candidates')}>
          <ArrowLeft className="mr-2 h-4 w-4" />
          Back to Candidates
        </Button>
        <div className="text-center py-12">
          <p className="text-gray-500">Candidate not found</p>
        </div>
      </div>
    );
  }

  return (
    <div className="p-8">
      {/* Header */}
      <div className="mb-6">
        <Button variant="ghost" onClick={() => onNavigate('candidates')} className="mb-4">
          <ArrowLeft className="mr-2 h-4 w-4" />
          Back to Candidates
        </Button>

        <div className="flex items-start justify-between">
          <div className="flex items-start gap-4">
            <div className="w-20 h-20 rounded-full bg-gradient-to-br from-blue-500 to-purple-600 flex items-center justify-center text-white text-2xl">
              {candidate.name.charAt(0).toUpperCase()}
            </div>
            <div>
              <h1 className="text-3xl mb-2">{candidate.name}</h1>
              <div className="flex items-center gap-4 text-gray-600 mb-2">
                <span className="flex items-center gap-1">
                  <Mail className="h-4 w-4" />
                  {candidate.email}
                </span>
                {candidate.phone && (
                  <span className="flex items-center gap-1">
                    <Phone className="h-4 w-4" />
                    {candidate.phone}
                  </span>
                )}
              </div>
              <div className="flex items-center gap-2">
                <Briefcase className="h-4 w-4 text-gray-500" />
                <span className="text-gray-700">{candidate.applied_role}</span>
              </div>
            </div>
          </div>

          <div className="flex items-center gap-3">
            {candidate.score !== null && (
              <div className="text-center px-6 py-3 border-2 border-indigo-200 rounded-xl bg-gradient-to-br from-indigo-50 to-purple-50">
                <div className="text-3xl bg-gradient-to-r from-indigo-600 to-purple-600 bg-clip-text text-transparent">
                  {candidate.score}
                </div>
                <p className="text-xs text-gray-600">AI Score</p>
              </div>
            )}
            <Select value={candidate.status} onValueChange={handleStatusChange}>
              <SelectTrigger className="w-48 border-indigo-200 focus:ring-indigo-500">
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="New">New</SelectItem>
                <SelectItem value="Screening">Screening</SelectItem>
                <SelectItem value="Interview">Interview</SelectItem>
                <SelectItem value="Offer">Offer</SelectItem>
                <SelectItem value="Rejected">Rejected</SelectItem>
                <SelectItem value="Hired">Hired</SelectItem>
              </SelectContent>
            </Select>
            <Button 
              onClick={() => setAiSidebarOpen(true)}
              className="bg-gradient-to-r from-emerald-500 to-teal-600 hover:from-emerald-600 hover:to-teal-700"
            >
              <MessageSquare className="mr-2 h-4 w-4" />
              AI Assistant
            </Button>
          </div>
        </div>
      </div>

      {/* Tabs */}
      <Tabs value={activeTab} onValueChange={setActiveTab}>
        <TabsList>
          <TabsTrigger value="overview">Overview</TabsTrigger>
          <TabsTrigger value="cv">CV</TabsTrigger>
          <TabsTrigger value="interactions">
            AI Interactions
            {interactions.length > 0 && (
              <Badge variant="secondary" className="ml-2">
                {interactions.length}
              </Badge>
            )}
          </TabsTrigger>
          <TabsTrigger value="questions">Smart Questions</TabsTrigger>
          <TabsTrigger value="timeline">Timeline</TabsTrigger>
        </TabsList>

        <TabsContent value="overview" className="mt-6">
          <div className="grid grid-cols-2 gap-6">
            <Card>
              <CardHeader>
                <CardTitle>Candidate Information</CardTitle>
              </CardHeader>
              <CardContent className="space-y-4">
                <div>
                  <p className="text-sm text-gray-500 mb-1">Status</p>
                  <Badge className={getStatusColor(candidate.status)}>
                    {candidate.status}
                  </Badge>
                </div>
                <div>
                  <p className="text-sm text-gray-500 mb-1">Applied Role</p>
                  <p>{candidate.applied_role}</p>
                </div>
                {candidate.source && (
                  <div>
                    <p className="text-sm text-gray-500 mb-1">Source</p>
                    <p>{candidate.source}</p>
                  </div>
                )}
                <div>
                  <p className="text-sm text-gray-500 mb-1">Date Added</p>
                  <p>{new Date(candidate.created_at).toLocaleDateString()}</p>
                </div>
                {candidate.notes && (
                  <div>
                    <p className="text-sm text-gray-500 mb-1">Notes</p>
                    <p className="text-sm">{candidate.notes}</p>
                  </div>
                )}
              </CardContent>
            </Card>

            <Card>
              <CardHeader>
                <CardTitle>CV Upload</CardTitle>
              </CardHeader>
              <CardContent>
                {cv ? (
                  <div className="space-y-4">
                    <div className="flex items-center gap-3 p-4 border rounded-lg">
                      <FileText className="h-8 w-8 text-blue-500" />
                      <div className="flex-1">
                        <p className="font-medium">{cv.file_name}</p>
                        <p className="text-sm text-gray-500">
                          {formatFileSize(cv.file_size)} • Uploaded{' '}
                          {new Date(cv.uploaded_at).toLocaleDateString()}
                        </p>
                      </div>
                    </div>
                    <Button variant="outline" className="w-full" asChild>
                      <label>
                        <Upload className="mr-2 h-4 w-4" />
                        Replace CV
                        <input
                          type="file"
                          accept=".pdf,.doc,.docx"
                          className="hidden"
                          onChange={handleCVUpload}
                          disabled={uploading}
                        />
                      </label>
                    </Button>
                  </div>
                ) : (
                  <div className="text-center py-8">
                    <FileText className="h-12 w-12 mx-auto mb-4 text-gray-400" />
                    <p className="text-gray-600 mb-4">No CV uploaded yet</p>
                    <Button asChild>
                      <label>
                        <Upload className="mr-2 h-4 w-4" />
                        {uploading ? 'Uploading...' : 'Upload CV'}
                        <input
                          type="file"
                          accept=".pdf,.doc,.docx"
                          className="hidden"
                          onChange={handleCVUpload}
                          disabled={uploading}
                        />
                      </label>
                    </Button>
                  </div>
                )}
              </CardContent>
            </Card>
          </div>
        </TabsContent>

        <TabsContent value="cv" className="mt-6">
          <CVViewer cv={cv} />
        </TabsContent>

        <TabsContent value="interactions" className="mt-6">
          <InteractionsTab
            interactions={interactions}
            candidateId={candidateId}
            onRefresh={fetchCandidateData}
          />
        </TabsContent>

        <TabsContent value="questions" className="mt-6">
          <SmartQuestions
            candidateId={candidateId}
            candidateName={candidate.name}
            appliedRole={candidate.applied_role}
          />
        </TabsContent>

        <TabsContent value="timeline" className="mt-6">
          <CandidateTimeline
            events={[
              {
                id: '1',
                type: 'created',
                title: 'Candidate Added',
                description: `${candidate.name} was added to the system`,
                timestamp: candidate.created_at,
              },
              ...(cv ? [{
                id: '2',
                type: 'cv_upload' as const,
                title: 'CV Uploaded',
                description: `CV uploaded: ${cv.file_name}`,
                timestamp: cv.uploaded_at,
              }] : []),
              ...interactions.map((int, idx) => ({
                id: `int-${idx}`,
                type: 'interaction' as const,
                title: 'AI Analysis',
                description: int.template_name || 'General AI interaction',
                timestamp: int.created_at,
                metadata: { score: int.score },
                user: int.user_id,
              })),
            ]}
          />
        </TabsContent>
      </Tabs>

      {/* AI Chat Slide-over */}
      {chatOpen && (
        <AIChat
          candidateId={candidateId}
          candidateName={candidate.name}
          onClose={() => setChatOpen(false)}
          onInteractionCreated={fetchCandidateData}
        />
      )}

      {/* AI Chat Sidebar */}
      {aiSidebarOpen && (
        <AIChatSidebar
          onClose={() => setAiSidebarOpen(false)}
          candidateId={candidateId}
          candidateName={candidate.name}
        />
      )}
    </div>
  );
}
