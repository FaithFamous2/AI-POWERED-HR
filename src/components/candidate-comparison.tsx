import React, { useState, useEffect } from 'react';
import { useAuth } from './auth-context';
import { getServerUrl, getAuthHeaders } from '../utils/supabase/client';
import { Card, CardContent, CardHeader, CardTitle } from './ui/card';
import { Button } from './ui/button';
import { Badge } from './ui/badge';
import { Checkbox } from './ui/checkbox';
import { ScrollArea } from './ui/scroll-area';
import { Skeleton } from './ui/skeleton';
import { 
  X, 
  TrendingUp, 
  TrendingDown, 
  Award, 
  AlertCircle,
  CheckCircle2,
  Minus,
  FileText
} from 'lucide-react';

interface Candidate {
  id: string;
  name: string;
  email: string;
  applied_role: string;
  status: string;
  score: number | null;
  tags: string[];
}

interface ComparisonData {
  candidate: Candidate;
  skills: string[];
  strengths: string[];
  weaknesses: string[];
  experience: string;
  latestScore: number;
}

interface CandidateComparisonProps {
  onClose: () => void;
}

export function CandidateComparison({ onClose }: CandidateComparisonProps) {
  const { accessToken } = useAuth();
  const [allCandidates, setAllCandidates] = useState<Candidate[]>([]);
  const [selectedIds, setSelectedIds] = useState<string[]>([]);
  const [comparisonData, setComparisonData] = useState<ComparisonData[]>([]);
  const [loading, setLoading] = useState(true);
  const [comparing, setComparing] = useState(false);

  useEffect(() => {
    fetchCandidates();
  }, []);

  async function fetchCandidates() {
    try {
      const response = await fetch(getServerUrl('/candidates'), {
        headers: getAuthHeaders(accessToken || ''),
      });

      if (response.ok) {
        const data = await response.json();
        setAllCandidates(data.candidates);
      }
    } catch (error) {
      console.error('Failed to fetch candidates:', error);
    } finally {
      setLoading(false);
    }
  }

  async function loadComparisonData() {
    if (selectedIds.length < 2) return;
    
    setComparing(true);
    try {
      const promises = selectedIds.map(async (id) => {
        const response = await fetch(getServerUrl(`/candidates/${id}`), {
          headers: getAuthHeaders(accessToken || ''),
        });
        
        if (response.ok) {
          const data = await response.json();
          const latestInteraction = data.interactions?.[0];
          
          return {
            candidate: data.candidate,
            skills: latestInteraction?.ai_response?.skills || [],
            strengths: latestInteraction?.ai_response?.strengths || [],
            weaknesses: latestInteraction?.ai_response?.weaknesses || [],
            experience: latestInteraction?.ai_response?.experience || 'N/A',
            latestScore: latestInteraction?.score || data.candidate.score || 0,
          };
        }
        return null;
      });

      const results = await Promise.all(promises);
      setComparisonData(results.filter(Boolean) as ComparisonData[]);
    } catch (error) {
      console.error('Failed to load comparison data:', error);
    } finally {
      setComparing(false);
    }
  }

  useEffect(() => {
    if (selectedIds.length >= 2) {
      loadComparisonData();
    } else {
      setComparisonData([]);
    }
  }, [selectedIds]);

  function toggleCandidate(id: string) {
    setSelectedIds(prev => 
      prev.includes(id) 
        ? prev.filter(cId => cId !== id)
        : prev.length < 4 ? [...prev, id] : prev
    );
  }

  function getScoreColor(score: number) {
    if (score >= 80) return 'text-green-600';
    if (score >= 60) return 'text-yellow-600';
    return 'text-red-600';
  }

  function getScoreIcon(score: number) {
    if (score >= 80) return <TrendingUp className="h-5 w-5 text-green-600" />;
    if (score >= 60) return <Minus className="h-5 w-5 text-yellow-600" />;
    return <TrendingDown className="h-5 w-5 text-red-600" />;
  }

  // Aggregate all skills across selected candidates
  const allSkills = Array.from(new Set(
    comparisonData.flatMap(cd => cd.skills)
  ));

  return (
    <div className="fixed inset-0 bg-black/50 z-50 flex items-center justify-center p-4">
      <div className="bg-white rounded-lg shadow-2xl w-full max-w-7xl max-h-[90vh] flex flex-col">
        {/* Header */}
        <div className="flex items-center justify-between p-6 border-b">
          <div>
            <h2 className="text-2xl mb-1">Candidate Comparison</h2>
            <p className="text-sm text-gray-600">
              Select 2-4 candidates to compare side-by-side
            </p>
          </div>
          <Button variant="ghost" size="icon" onClick={onClose}>
            <X className="h-5 w-5" />
          </Button>
        </div>

        <div className="flex-1 overflow-hidden">
          <div className="grid grid-cols-12 h-full">
            {/* Candidate Selection Sidebar */}
            <div className="col-span-3 border-r p-4 overflow-auto">
              <h3 className="font-medium mb-4">Select Candidates</h3>
              {loading ? (
                <div className="space-y-2">
                  {[1, 2, 3].map(i => (
                    <Skeleton key={i} className="h-16 w-full" />
                  ))}
                </div>
              ) : (
                <ScrollArea className="h-full">
                  <div className="space-y-2">
                    {allCandidates.map(candidate => (
                      <div
                        key={candidate.id}
                        className={`p-3 border rounded-lg cursor-pointer transition-colors ${
                          selectedIds.includes(candidate.id)
                            ? 'border-blue-500 bg-blue-50'
                            : 'border-gray-200 hover:border-gray-300'
                        }`}
                        onClick={() => toggleCandidate(candidate.id)}
                      >
                        <div className="flex items-start gap-2">
                          <Checkbox
                            checked={selectedIds.includes(candidate.id)}
                            onCheckedChange={() => toggleCandidate(candidate.id)}
                            className="mt-1"
                          />
                          <div className="flex-1 min-w-0">
                            <p className="font-medium text-sm truncate">
                              {candidate.name}
                            </p>
                            <p className="text-xs text-gray-600 truncate">
                              {candidate.applied_role}
                            </p>
                            {candidate.score !== null && (
                              <Badge variant="secondary" className="mt-1 text-xs">
                                Score: {candidate.score}
                              </Badge>
                            )}
                          </div>
                        </div>
                      </div>
                    ))}
                  </div>
                </ScrollArea>
              )}
              <p className="text-xs text-gray-500 mt-4">
                {selectedIds.length} of 4 selected
              </p>
            </div>

            {/* Comparison View */}
            <div className="col-span-9 overflow-auto">
              {selectedIds.length < 2 ? (
                <div className="flex items-center justify-center h-full">
                  <div className="text-center">
                    <FileText className="h-16 w-16 mx-auto mb-4 text-gray-300" />
                    <p className="text-gray-600 mb-2">Select at least 2 candidates to compare</p>
                    <p className="text-sm text-gray-500">
                      Choose from the list on the left
                    </p>
                  </div>
                </div>
              ) : comparing ? (
                <div className="flex items-center justify-center h-full">
                  <div className="text-center">
                    <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-blue-600 mx-auto mb-4" />
                    <p className="text-gray-600">Loading comparison data...</p>
                  </div>
                </div>
              ) : (
                <div className="p-6">
                  {/* Score Comparison */}
                  <Card className="mb-6">
                    <CardHeader>
                      <CardTitle>Overall Scores</CardTitle>
                    </CardHeader>
                    <CardContent>
                      <div className="grid gap-4" style={{ gridTemplateColumns: `repeat(${comparisonData.length}, 1fr)` }}>
                        {comparisonData.map(cd => (
                          <div key={cd.candidate.id} className="text-center">
                            <div className="flex items-center justify-center mb-2">
                              {getScoreIcon(cd.latestScore)}
                            </div>
                            <div className={`text-4xl mb-2 ${getScoreColor(cd.latestScore)}`}>
                              {cd.latestScore}
                            </div>
                            <p className="font-medium text-sm">{cd.candidate.name}</p>
                            <p className="text-xs text-gray-500 mt-1">{cd.candidate.applied_role}</p>
                          </div>
                        ))}
                      </div>
                    </CardContent>
                  </Card>

                  {/* Skills Matrix */}
                  <Card className="mb-6">
                    <CardHeader>
                      <CardTitle>Skills Matrix</CardTitle>
                    </CardHeader>
                    <CardContent>
                      <div className="overflow-x-auto">
                        <table className="w-full">
                          <thead>
                            <tr className="border-b">
                              <th className="text-left p-2 text-sm font-medium text-gray-600">Skill</th>
                              {comparisonData.map(cd => (
                                <th key={cd.candidate.id} className="p-2 text-sm font-medium text-gray-600">
                                  {cd.candidate.name.split(' ')[0]}
                                </th>
                              ))}
                            </tr>
                          </thead>
                          <tbody>
                            {allSkills.map(skill => (
                              <tr key={skill} className="border-b">
                                <td className="p-2 text-sm">{skill}</td>
                                {comparisonData.map(cd => (
                                  <td key={cd.candidate.id} className="p-2 text-center">
                                    {cd.skills.includes(skill) ? (
                                      <CheckCircle2 className="h-5 w-5 text-green-600 mx-auto" />
                                    ) : (
                                      <X className="h-5 w-5 text-gray-300 mx-auto" />
                                    )}
                                  </td>
                                ))}
                              </tr>
                            ))}
                          </tbody>
                        </table>
                      </div>
                    </CardContent>
                  </Card>

                  {/* Strengths Comparison */}
                  <Card className="mb-6">
                    <CardHeader>
                      <CardTitle className="flex items-center gap-2">
                        <Award className="h-5 w-5 text-green-600" />
                        Key Strengths
                      </CardTitle>
                    </CardHeader>
                    <CardContent>
                      <div className="grid gap-4" style={{ gridTemplateColumns: `repeat(${comparisonData.length}, 1fr)` }}>
                        {comparisonData.map(cd => (
                          <div key={cd.candidate.id}>
                            <p className="font-medium text-sm mb-2">{cd.candidate.name}</p>
                            <ul className="space-y-1">
                              {cd.strengths.slice(0, 5).map((strength, idx) => (
                                <li key={idx} className="text-sm text-gray-700 flex items-start gap-2">
                                  <CheckCircle2 className="h-4 w-4 text-green-600 mt-0.5 flex-shrink-0" />
                                  <span>{strength}</span>
                                </li>
                              ))}
                            </ul>
                          </div>
                        ))}
                      </div>
                    </CardContent>
                  </Card>

                  {/* Areas for Improvement */}
                  <Card>
                    <CardHeader>
                      <CardTitle className="flex items-center gap-2">
                        <AlertCircle className="h-5 w-5 text-yellow-600" />
                        Areas for Consideration
                      </CardTitle>
                    </CardHeader>
                    <CardContent>
                      <div className="grid gap-4" style={{ gridTemplateColumns: `repeat(${comparisonData.length}, 1fr)` }}>
                        {comparisonData.map(cd => (
                          <div key={cd.candidate.id}>
                            <p className="font-medium text-sm mb-2">{cd.candidate.name}</p>
                            <ul className="space-y-1">
                              {cd.weaknesses.slice(0, 5).map((weakness, idx) => (
                                <li key={idx} className="text-sm text-gray-700 flex items-start gap-2">
                                  <AlertCircle className="h-4 w-4 text-yellow-600 mt-0.5 flex-shrink-0" />
                                  <span>{weakness}</span>
                                </li>
                              ))}
                            </ul>
                          </div>
                        ))}
                      </div>
                    </CardContent>
                  </Card>
                </div>
              )}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
