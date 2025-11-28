import React, { useState, useEffect } from 'react';
import { useAuth } from './auth-context';
import { getServerUrl, getAuthHeaders } from '../utils/supabase/client';
import { Card, CardContent } from './ui/card';
import { Badge } from './ui/badge';
import { Button } from './ui/button';
import { Skeleton } from './ui/skeleton';
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from './ui/table';
import {
  Activity as ActivityIcon,
  UserPlus,
  FileText,
  Upload,
  MessageSquare,
  Edit,
  Trash2,
  Download,
} from 'lucide-react';

interface Activity {
  id: string;
  actor_id: string;
  verb: string;
  object_type: string;
  object_id: string;
  metadata: any;
  created_at: string;
}

export function ActivityLog() {
  const { accessToken } = useAuth();
  const [activities, setActivities] = useState<Activity[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    fetchActivities();
  }, []);

  async function fetchActivities() {
    try {
      const response = await fetch(getServerUrl('/activities?limit=100'), {
        headers: getAuthHeaders(accessToken || ''),
      });

      if (response.ok) {
        const data = await response.json();
        setActivities(data.activities);
      }
    } catch (error) {
      console.error('Failed to fetch activities:', error);
    } finally {
      setLoading(false);
    }
  }

  function getActivityIcon(verb: string, objectType: string) {
    if (verb === 'created' && objectType === 'user') return UserPlus;
    if (verb === 'created' && objectType === 'candidate') return UserPlus;
    if (verb === 'created' && objectType === 'template') return FileText;
    if (verb === 'created' && objectType === 'interaction') return MessageSquare;
    if (verb === 'uploaded') return Upload;
    if (verb === 'updated') return Edit;
    if (verb === 'deleted') return Trash2;
    return ActivityIcon;
  }

  function getActivityColor(verb: string) {
    const colors: Record<string, string> = {
      'created': 'text-green-600 bg-green-50',
      'updated': 'text-blue-600 bg-blue-50',
      'deleted': 'text-red-600 bg-red-50',
      'uploaded': 'text-purple-600 bg-purple-50',
    };
    return colors[verb] || 'text-gray-600 bg-gray-50';
  }

  function formatActivity(activity: Activity): string {
    const { verb, object_type, metadata } = activity;
    
    if (verb === 'created' && object_type === 'candidate') {
      return `Created candidate ${metadata.name} for ${metadata.applied_role}`;
    }
    if (verb === 'created' && object_type === 'template') {
      return `Created template "${metadata.name}"`;
    }
    if (verb === 'created' && object_type === 'interaction') {
      return `Ran AI analysis on candidate`;
    }
    if (verb === 'uploaded' && object_type === 'cv') {
      return `Uploaded CV ${metadata.file_name}`;
    }
    if (verb === 'updated' && object_type === 'candidate') {
      return `Updated candidate details`;
    }
    if (verb === 'deleted' && object_type === 'template') {
      return `Deleted template "${metadata.name}"`;
    }
    
    return `${verb} ${object_type}`;
  }

  async function exportActivities() {
    const csv = [
      ['Timestamp', 'Action', 'Type', 'Details'].join(','),
      ...activities.map(activity => [
        new Date(activity.created_at).toISOString(),
        activity.verb,
        activity.object_type,
        formatActivity(activity).replace(/,/g, ';')
      ].join(','))
    ].join('\n');

    const blob = new Blob([csv], { type: 'text/csv' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `activity-log-${new Date().toISOString().split('T')[0]}.csv`;
    a.click();
    URL.revokeObjectURL(url);
  }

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
          <h1 className="text-3xl mb-2">Activity & Audit Log</h1>
          <p className="text-gray-600">
            Complete audit trail of all actions • {activities.length} activities
          </p>
        </div>
        <Button variant="outline" onClick={exportActivities}>
          <Download className="mr-2 h-4 w-4" />
          Export CSV
        </Button>
      </div>

      {/* Activity Table */}
      <Card>
        <CardContent className="p-0">
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Activity</TableHead>
                <TableHead>Type</TableHead>
                <TableHead>Action</TableHead>
                <TableHead>Timestamp</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {activities.length === 0 ? (
                <TableRow>
                  <TableCell colSpan={4} className="text-center py-12 text-gray-500">
                    <ActivityIcon className="h-12 w-12 mx-auto mb-4 opacity-50" />
                    <p>No activities yet</p>
                  </TableCell>
                </TableRow>
              ) : (
                activities.map((activity) => {
                  const Icon = getActivityIcon(activity.verb, activity.object_type);
                  const colorClass = getActivityColor(activity.verb);
                  
                  return (
                    <TableRow key={activity.id}>
                      <TableCell>
                        <div className="flex items-center gap-3">
                          <div className={`w-8 h-8 rounded-full flex items-center justify-center ${colorClass}`}>
                            <Icon className="h-4 w-4" />
                          </div>
                          <span className="text-sm">{formatActivity(activity)}</span>
                        </div>
                      </TableCell>
                      <TableCell>
                        <Badge variant="secondary" className="capitalize">
                          {activity.object_type}
                        </Badge>
                      </TableCell>
                      <TableCell>
                        <Badge variant="outline" className="capitalize">
                          {activity.verb}
                        </Badge>
                      </TableCell>
                      <TableCell className="text-gray-600">
                        <div>
                          {new Date(activity.created_at).toLocaleDateString()}
                        </div>
                        <div className="text-xs text-gray-400">
                          {new Date(activity.created_at).toLocaleTimeString()}
                        </div>
                      </TableCell>
                    </TableRow>
                  );
                })
              )}
            </TableBody>
          </Table>
        </CardContent>
      </Card>
    </div>
  );
}
