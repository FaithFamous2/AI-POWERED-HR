import React, { useState, useEffect } from 'react';
import { useAuth } from './auth-context';
import { getServerUrl, getAuthHeaders } from '../utils/supabase/client';
import { Card, CardContent, CardHeader, CardTitle } from './ui/card';
import { Badge } from './ui/badge';
import { Skeleton } from './ui/skeleton';
import { Progress } from './ui/progress';
import {
  TrendingUp,
  TrendingDown,
  Award,
  AlertTriangle,
  Users,
  Target,
  BarChart3,
  PieChart,
} from 'lucide-react';

interface AnalyticsData {
  totalCandidates: number;
  averageScore: number;
  scoreDistribution: {
    excellent: number;
    good: number;
    average: number;
    poor: number;
  };
  topSkills: { skill: string; count: number }[];
  commonStrengths: { strength: string; count: number }[];
  commonWeaknesses: { weakness: string; count: number }[];
  statusBreakdown: { status: string; count: number }[];
  trends: {
    weeklyApplications: number;
    weeklyChange: number;
  };
}

interface AIAnalyticsProps {
  appliedRole?: string;
}

export function AIAnalytics({ appliedRole }: AIAnalyticsProps) {
  const { accessToken } = useAuth();
  const [analytics, setAnalytics] = useState<AnalyticsData | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    fetchAnalytics();
  }, [appliedRole]);

  async function fetchAnalytics() {
    try {
      const url = appliedRole
        ? getServerUrl(`/analytics?role=${encodeURIComponent(appliedRole)}`)
        : getServerUrl('/analytics');
        
      const response = await fetch(url, {
        headers: getAuthHeaders(accessToken || ''),
      });

      if (response.ok) {
        const data = await response.json();
        setAnalytics(data.analytics);
      }
    } catch (error) {
      console.error('Failed to fetch analytics:', error);
    } finally {
      setLoading(false);
    }
  }

  function getScoreColor(score: number) {
    if (score >= 80) return 'text-green-600';
    if (score >= 60) return 'text-yellow-600';
    return 'text-red-600';
  }

  if (loading) {
    return (
      <div className="space-y-6">
        {[1, 2, 3].map((i) => (
          <Skeleton key={i} className="h-48 w-full" />
        ))}
      </div>
    );
  }

  if (!analytics) {
    return (
      <Card>
        <CardContent className="py-12 text-center">
          <BarChart3 className="h-12 w-12 mx-auto mb-4 text-gray-300" />
          <p className="text-gray-600">No analytics data available</p>
        </CardContent>
      </Card>
    );
  }

  return (
    <div className="space-y-6">
      {/* Overview Cards */}
      <div className="grid grid-cols-4 gap-4">
        <Card>
          <CardContent className="p-6">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm text-gray-600 mb-1">Total Candidates</p>
                <p className="text-3xl">{analytics.totalCandidates}</p>
              </div>
              <Users className="h-8 w-8 text-blue-600" />
            </div>
            <div className="flex items-center gap-2 mt-4">
              {analytics.trends.weeklyChange >= 0 ? (
                <TrendingUp className="h-4 w-4 text-green-600" />
              ) : (
                <TrendingDown className="h-4 w-4 text-red-600" />
              )}
              <span className={`text-sm ${
                analytics.trends.weeklyChange >= 0 ? 'text-green-600' : 'text-red-600'
              }`}>
                {Math.abs(analytics.trends.weeklyChange)}% this week
              </span>
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardContent className="p-6">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm text-gray-600 mb-1">Average Score</p>
                <p className={`text-3xl ${getScoreColor(analytics.averageScore)}`}>
                  {analytics.averageScore.toFixed(1)}
                </p>
              </div>
              <Target className="h-8 w-8 text-purple-600" />
            </div>
            <Progress value={analytics.averageScore} className="mt-4" />
          </CardContent>
        </Card>

        <Card>
          <CardContent className="p-6">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm text-gray-600 mb-1">High Performers</p>
                <p className="text-3xl text-green-600">
                  {analytics.scoreDistribution.excellent}
                </p>
              </div>
              <Award className="h-8 w-8 text-green-600" />
            </div>
            <p className="text-xs text-gray-500 mt-4">
              {((analytics.scoreDistribution.excellent / analytics.totalCandidates) * 100).toFixed(1)}%
              of total
            </p>
          </CardContent>
        </Card>

        <Card>
          <CardContent className="p-6">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm text-gray-600 mb-1">Need Review</p>
                <p className="text-3xl text-yellow-600">
                  {analytics.scoreDistribution.poor + analytics.scoreDistribution.average}
                </p>
              </div>
              <AlertTriangle className="h-8 w-8 text-yellow-600" />
            </div>
            <p className="text-xs text-gray-500 mt-4">
              Candidates below 60 score
            </p>
          </CardContent>
        </Card>
      </div>

      {/* Score Distribution */}
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <PieChart className="h-5 w-5" />
            Score Distribution
          </CardTitle>
        </CardHeader>
        <CardContent>
          <div className="space-y-4">
            <div>
              <div className="flex items-center justify-between mb-2">
                <div className="flex items-center gap-2">
                  <div className="w-3 h-3 rounded-full bg-green-600" />
                  <span className="text-sm">Excellent (80-100)</span>
                </div>
                <span className="font-medium">{analytics.scoreDistribution.excellent}</span>
              </div>
              <Progress
                value={(analytics.scoreDistribution.excellent / analytics.totalCandidates) * 100}
                className="h-2"
              />
            </div>

            <div>
              <div className="flex items-center justify-between mb-2">
                <div className="flex items-center gap-2">
                  <div className="w-3 h-3 rounded-full bg-blue-600" />
                  <span className="text-sm">Good (60-79)</span>
                </div>
                <span className="font-medium">{analytics.scoreDistribution.good}</span>
              </div>
              <Progress
                value={(analytics.scoreDistribution.good / analytics.totalCandidates) * 100}
                className="h-2"
              />
            </div>

            <div>
              <div className="flex items-center justify-between mb-2">
                <div className="flex items-center gap-2">
                  <div className="w-3 h-3 rounded-full bg-yellow-600" />
                  <span className="text-sm">Average (40-59)</span>
                </div>
                <span className="font-medium">{analytics.scoreDistribution.average}</span>
              </div>
              <Progress
                value={(analytics.scoreDistribution.average / analytics.totalCandidates) * 100}
                className="h-2"
              />
            </div>

            <div>
              <div className="flex items-center justify-between mb-2">
                <div className="flex items-center gap-2">
                  <div className="w-3 h-3 rounded-full bg-red-600" />
                  <span className="text-sm">Below Average (0-39)</span>
                </div>
                <span className="font-medium">{analytics.scoreDistribution.poor}</span>
              </div>
              <Progress
                value={(analytics.scoreDistribution.poor / analytics.totalCandidates) * 100}
                className="h-2"
              />
            </div>
          </div>
        </CardContent>
      </Card>

      <div className="grid grid-cols-2 gap-6">
        {/* Top Skills */}
        <Card>
          <CardHeader>
            <CardTitle>Most Common Skills</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="space-y-3">
              {analytics.topSkills.slice(0, 8).map((item, idx) => (
                <div key={idx} className="flex items-center justify-between">
                  <span className="text-sm">{item.skill}</span>
                  <div className="flex items-center gap-2">
                    <Badge variant="secondary">{item.count}</Badge>
                    <Progress
                      value={(item.count / analytics.totalCandidates) * 100}
                      className="w-24 h-2"
                    />
                  </div>
                </div>
              ))}
            </div>
          </CardContent>
        </Card>

        {/* Status Breakdown */}
        <Card>
          <CardHeader>
            <CardTitle>Pipeline Status</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="space-y-3">
              {analytics.statusBreakdown.map((item, idx) => (
                <div key={idx} className="flex items-center justify-between">
                  <span className="text-sm">{item.status}</span>
                  <div className="flex items-center gap-2">
                    <Badge variant="secondary">{item.count}</Badge>
                    <Progress
                      value={(item.count / analytics.totalCandidates) * 100}
                      className="w-24 h-2"
                    />
                  </div>
                </div>
              ))}
            </div>
          </CardContent>
        </Card>
      </div>

      {/* Common Patterns */}
      <div className="grid grid-cols-2 gap-6">
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <Award className="h-5 w-5 text-green-600" />
              Common Strengths
            </CardTitle>
          </CardHeader>
          <CardContent>
            <div className="space-y-2">
              {analytics.commonStrengths.slice(0, 6).map((item, idx) => (
                <div key={idx} className="flex items-center justify-between text-sm">
                  <span className="text-gray-700">{item.strength}</span>
                  <Badge variant="outline">{item.count}</Badge>
                </div>
              ))}
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <AlertTriangle className="h-5 w-5 text-yellow-600" />
              Common Gaps
            </CardTitle>
          </CardHeader>
          <CardContent>
            <div className="space-y-2">
              {analytics.commonWeaknesses.slice(0, 6).map((item, idx) => (
                <div key={idx} className="flex items-center justify-between text-sm">
                  <span className="text-gray-700">{item.weakness}</span>
                  <Badge variant="outline">{item.count}</Badge>
                </div>
              ))}
            </div>
          </CardContent>
        </Card>
      </div>
    </div>
  );
}
