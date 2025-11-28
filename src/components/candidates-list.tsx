import React, { useState, useEffect } from 'react';
import { useAuth } from './auth-context';
import { getServerUrl, getAuthHeaders } from '../utils/supabase/client';
import { Card, CardContent, CardHeader, CardTitle } from './ui/card';
import { Button } from './ui/button';
import { Input } from './ui/input';
import { Badge } from './ui/badge';
import { Tabs, TabsContent, TabsList, TabsTrigger } from './ui/tabs';
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from './ui/table';
import { Search, Plus, LayoutGrid, List, Filter, GitCompare } from 'lucide-react';
import { Skeleton } from './ui/skeleton';
import { CandidateComparison } from './candidate-comparison';

interface Candidate {
  id: string;
  name: string;
  email: string;
  phone: string | null;
  applied_role: string;
  status: string;
  score: number | null;
  tags: string[];
  created_at: string;
}

interface CandidatesListProps {
  onNavigate: (page: string, candidateId?: string) => void;
  onCreateCandidate: () => void;
}

export function CandidatesList({ onNavigate, onCreateCandidate }: CandidatesListProps) {
  const { accessToken } = useAuth();
  const [candidates, setCandidates] = useState<Candidate[]>([]);
  const [loading, setLoading] = useState(true);
  const [searchQuery, setSearchQuery] = useState('');
  const [viewMode, setViewMode] = useState<'table' | 'kanban'>('table');
  const [filterStatus, setFilterStatus] = useState<string>('all');
  const [comparisonOpen, setComparisonOpen] = useState(false);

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
        setCandidates(data.candidates);
      }
    } catch (error) {
      console.error('Failed to fetch candidates:', error);
    } finally {
      setLoading(false);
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

  const filteredCandidates = candidates.filter((candidate) => {
    const matchesSearch =
      candidate.name.toLowerCase().includes(searchQuery.toLowerCase()) ||
      candidate.email.toLowerCase().includes(searchQuery.toLowerCase()) ||
      candidate.applied_role.toLowerCase().includes(searchQuery.toLowerCase());

    const matchesFilter =
      filterStatus === 'all' || candidate.status === filterStatus;

    return matchesSearch && matchesFilter;
  });

  const statuses = ['New', 'Screening', 'Interview', 'Offer', 'Rejected', 'Hired'];
  const groupedByStatus = statuses.reduce((acc, status) => {
    acc[status] = filteredCandidates.filter((c) => c.status === status);
    return acc;
  }, {} as Record<string, Candidate[]>);

  if (loading) {
    return (
      <div className="p-8">
        <Skeleton className="h-10 w-64 mb-6" />
        <Skeleton className="h-96" />
      </div>
    );
  }

  return (
    <div className="p-8">
      {/* Header */}
      <div className="flex items-center justify-between mb-6">
        <div>
          <h1 className="text-3xl mb-2">Candidates</h1>
          <p className="text-gray-600">{candidates.length} total candidates</p>
        </div>
        <div className="flex items-center gap-2">
          <Button variant="outline" onClick={() => setComparisonOpen(true)}>
            <GitCompare className="mr-2 h-4 w-4" />
            Compare Candidates
          </Button>
          <Button onClick={onCreateCandidate}>
            <Plus className="mr-2 h-4 w-4" />
            Add Candidate
          </Button>
        </div>
      </div>

      {/* Search and Filters */}
      <div className="flex gap-4 mb-6">
        <div className="flex-1 relative">
          <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 h-4 w-4 text-gray-400" />
          <Input
            placeholder="Search candidates..."
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            className="pl-10"
          />
        </div>
        <div className="flex gap-2">
          <Button
            variant={viewMode === 'table' ? 'default' : 'outline'}
            size="icon"
            onClick={() => setViewMode('table')}
          >
            <List className="h-4 w-4" />
          </Button>
          <Button
            variant={viewMode === 'kanban' ? 'default' : 'outline'}
            size="icon"
            onClick={() => setViewMode('kanban')}
          >
            <LayoutGrid className="h-4 w-4" />
          </Button>
        </div>
      </div>

      {/* Status Filter */}
      <Tabs value={filterStatus} onValueChange={setFilterStatus} className="mb-6">
        <TabsList>
          <TabsTrigger value="all">All</TabsTrigger>
          {statuses.map((status) => (
            <TabsTrigger key={status} value={status}>
              {status}
            </TabsTrigger>
          ))}
        </TabsList>
      </Tabs>

      {/* Table View */}
      {viewMode === 'table' && (
        <Card>
          <CardContent className="p-0">
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Name</TableHead>
                  <TableHead>Applied Role</TableHead>
                  <TableHead>Status</TableHead>
                  <TableHead>Score</TableHead>
                  <TableHead>Date Added</TableHead>
                  <TableHead>Actions</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {filteredCandidates.length === 0 ? (
                  <TableRow>
                    <TableCell colSpan={6} className="text-center py-12 text-gray-500">
                      No candidates found
                    </TableCell>
                  </TableRow>
                ) : (
                  filteredCandidates.map((candidate) => (
                    <TableRow key={candidate.id} className="cursor-pointer hover:bg-gray-50">
                      <TableCell>
                        <div>
                          <div>{candidate.name}</div>
                          <div className="text-sm text-gray-500">{candidate.email}</div>
                        </div>
                      </TableCell>
                      <TableCell>{candidate.applied_role}</TableCell>
                      <TableCell>
                        <Badge className={getStatusColor(candidate.status)}>
                          {candidate.status}
                        </Badge>
                      </TableCell>
                      <TableCell>
                        {candidate.score !== null ? (
                          <span className="font-medium">{candidate.score}</span>
                        ) : (
                          <span className="text-gray-400">--</span>
                        )}
                      </TableCell>
                      <TableCell>
                        {new Date(candidate.created_at).toLocaleDateString()}
                      </TableCell>
                      <TableCell>
                        <Button
                          size="sm"
                          variant="ghost"
                          onClick={() => onNavigate('candidate-detail', candidate.id)}
                        >
                          View
                        </Button>
                      </TableCell>
                    </TableRow>
                  ))
                )}
              </TableBody>
            </Table>
          </CardContent>
        </Card>
      )}

      {/* Kanban View */}
      {viewMode === 'kanban' && (
        <div className="grid grid-cols-6 gap-4">
          {statuses.map((status) => (
            <Card key={status}>
              <CardHeader className="pb-3">
                <CardTitle className="text-sm flex items-center justify-between">
                  <span>{status}</span>
                  <Badge variant="secondary">{groupedByStatus[status].length}</Badge>
                </CardTitle>
              </CardHeader>
              <CardContent className="space-y-3">
                {groupedByStatus[status].map((candidate) => (
                  <div
                    key={candidate.id}
                    className="p-3 border rounded-lg cursor-pointer hover:shadow-md transition-shadow bg-white"
                    onClick={() => onNavigate('candidate-detail', candidate.id)}
                  >
                    <h4 className="font-medium mb-1">{candidate.name}</h4>
                    <p className="text-xs text-gray-600 mb-2">{candidate.applied_role}</p>
                    {candidate.score !== null && (
                      <div className="flex items-center justify-between text-xs">
                        <span className="text-gray-500">Score</span>
                        <span className="font-medium">{candidate.score}</span>
                      </div>
                    )}
                  </div>
                ))}
              </CardContent>
            </Card>
          ))}
        </div>
      )}

      {/* Comparison Modal */}
      {comparisonOpen && (
        <CandidateComparison onClose={() => setComparisonOpen(false)} />
      )}
    </div>
  );
}
