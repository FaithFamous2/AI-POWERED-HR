import React from 'react';
import { Card, CardContent, CardHeader, CardTitle } from './ui/card';
import { Badge } from './ui/badge';
import { ScrollArea } from './ui/scroll-area';
import {
  FileText,
  MessageSquare,
  Upload,
  UserPlus,
  Edit,
  Star,
  Clock,
  CheckCircle2,
} from 'lucide-react';

interface TimelineEvent {
  id: string;
  type: 'cv_upload' | 'interaction' | 'status_change' | 'note' | 'created' | 'score';
  title: string;
  description: string;
  timestamp: string;
  metadata?: any;
  user?: string;
}

interface CandidateTimelineProps {
  events: TimelineEvent[];
}

export function CandidateTimeline({ events }: CandidateTimelineProps) {
  function getEventIcon(type: string) {
    switch (type) {
      case 'cv_upload':
        return <Upload className="h-4 w-4" />;
      case 'interaction':
        return <MessageSquare className="h-4 w-4" />;
      case 'status_change':
        return <CheckCircle2 className="h-4 w-4" />;
      case 'note':
        return <Edit className="h-4 w-4" />;
      case 'score':
        return <Star className="h-4 w-4" />;
      case 'created':
        return <UserPlus className="h-4 w-4" />;
      default:
        return <Clock className="h-4 w-4" />;
    }
  }

  function getEventColor(type: string) {
    switch (type) {
      case 'cv_upload':
        return 'bg-blue-100 text-blue-600';
      case 'interaction':
        return 'bg-purple-100 text-purple-600';
      case 'status_change':
        return 'bg-green-100 text-green-600';
      case 'note':
        return 'bg-yellow-100 text-yellow-600';
      case 'score':
        return 'bg-orange-100 text-orange-600';
      case 'created':
        return 'bg-gray-100 text-gray-600';
      default:
        return 'bg-gray-100 text-gray-600';
    }
  }

  const sortedEvents = [...events].sort(
    (a, b) => new Date(b.timestamp).getTime() - new Date(a.timestamp).getTime()
  );

  return (
    <Card>
      <CardHeader>
        <CardTitle className="flex items-center gap-2">
          <Clock className="h-5 w-5" />
          Activity Timeline
        </CardTitle>
      </CardHeader>
      <CardContent>
        <ScrollArea className="h-[500px] pr-4">
          <div className="relative">
            {/* Timeline Line */}
            <div className="absolute left-6 top-0 bottom-0 w-0.5 bg-gray-200" />

            {/* Events */}
            <div className="space-y-6">
              {sortedEvents.map((event, idx) => (
                <div key={event.id} className="relative pl-14">
                  {/* Icon */}
                  <div
                    className={`absolute left-0 w-12 h-12 rounded-full flex items-center justify-center ${getEventColor(
                      event.type
                    )}`}
                  >
                    {getEventIcon(event.type)}
                  </div>

                  {/* Content */}
                  <div className="bg-gray-50 rounded-lg p-4 border">
                    <div className="flex items-start justify-between mb-2">
                      <div>
                        <h4 className="font-medium text-sm">{event.title}</h4>
                        <p className="text-xs text-gray-500 mt-1">
                          {new Date(event.timestamp).toLocaleString()}
                        </p>
                      </div>
                      {event.user && (
                        <Badge variant="secondary" className="text-xs">
                          {event.user}
                        </Badge>
                      )}
                    </div>
                    <p className="text-sm text-gray-700">{event.description}</p>

                    {/* Metadata */}
                    {event.metadata && (
                      <div className="mt-3 pt-3 border-t">
                        {event.metadata.score && (
                          <div className="flex items-center gap-2">
                            <Star className="h-3 w-3 text-yellow-600" />
                            <span className="text-xs text-gray-600">
                              Score: {event.metadata.score}
                            </span>
                          </div>
                        )}
                        {event.metadata.from && event.metadata.to && (
                          <div className="flex items-center gap-2 text-xs text-gray-600">
                            <Badge variant="outline" className="text-xs">
                              {event.metadata.from}
                            </Badge>
                            <span>→</span>
                            <Badge variant="outline" className="text-xs">
                              {event.metadata.to}
                            </Badge>
                          </div>
                        )}
                      </div>
                    )}
                  </div>
                </div>
              ))}

              {sortedEvents.length === 0 && (
                <div className="text-center py-12">
                  <Clock className="h-12 w-12 mx-auto mb-4 text-gray-300" />
                  <p className="text-gray-600">No activity yet</p>
                </div>
              )}
            </div>
          </div>
        </ScrollArea>
      </CardContent>
    </Card>
  );
}
