import React, { useState } from 'react';
import { createClient } from '../utils/supabase/client';
import { Button } from './ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from './ui/card';
import { Badge } from './ui/badge';
import { AlertCircle, CheckCircle, Info } from 'lucide-react';
import { Alert, AlertDescription } from './ui/alert';

export function AuthTest() {
  const [testResults, setTestResults] = useState<any[]>([]);
  const [testing, setTesting] = useState(false);
  const supabase = createClient();

  async function runTests() {
    setTesting(true);
    const results: any[] = [];

    // Test 1: Check Supabase connection
    try {
      const { data, error } = await supabase.auth.getSession();
      results.push({
        name: 'Supabase Connection',
        success: !error,
        message: error ? error.message : 'Connected successfully',
        data: data,
      });
    } catch (err: any) {
      results.push({
        name: 'Supabase Connection',
        success: false,
        message: err.message,
      });
    }

    // Test 2: Check if we can reach the backend
    try {
      const response = await fetch(
        `https://btiuuxvjycdpnuxarwkt.supabase.co/functions/v1/make-server-ae8df9b0/health`
      );
      const data = await response.json();
      results.push({
        name: 'Backend Health Check',
        success: response.ok,
        message: response.ok ? 'Backend is reachable' : 'Backend unreachable',
        data: data,
      });
    } catch (err: any) {
      results.push({
        name: 'Backend Health Check',
        success: false,
        message: err.message,
      });
    }

    // Test 3: Try to get user list (to see if any users exist)
    try {
      const { data: session } = await supabase.auth.getSession();
      if (session?.session?.access_token) {
        const response = await fetch(
          `https://btiuuxvjycdpnuxarwkt.supabase.co/functions/v1/make-server-ae8df9b0/staff`,
          {
            headers: {
              'Authorization': `Bearer ${session.session.access_token}`,
              'Content-Type': 'application/json',
            },
          }
        );
        const data = await response.json();
        results.push({
          name: 'User Count',
          success: response.ok,
          message: response.ok ? `Found ${data.staff?.length || 0} users` : 'Could not fetch users',
          data: data,
        });
      } else {
        results.push({
          name: 'User Count',
          success: false,
          message: 'No active session - cannot check users',
        });
      }
    } catch (err: any) {
      results.push({
        name: 'User Count',
        success: false,
        message: err.message,
      });
    }

    setTestResults(results);
    setTesting(false);
  }

  return (
    <Card className="w-full max-w-2xl">
      <CardHeader>
        <CardTitle>Authentication Diagnostics</CardTitle>
        <CardDescription>
          Run tests to diagnose authentication issues
        </CardDescription>
      </CardHeader>
      <CardContent className="space-y-4">
        <Button onClick={runTests} disabled={testing} className="w-full">
          {testing ? 'Running Tests...' : 'Run Diagnostics'}
        </Button>

        {testResults.length > 0 && (
          <div className="space-y-3">
            {testResults.map((result, index) => (
              <Alert key={index} variant={result.success ? 'default' : 'destructive'}>
                <div className="flex items-start gap-3">
                  {result.success ? (
                    <CheckCircle className="h-5 w-5 text-green-600" />
                  ) : (
                    <AlertCircle className="h-5 w-5" />
                  )}
                  <div className="flex-1">
                    <div className="flex items-center gap-2 mb-1">
                      <span className="font-medium">{result.name}</span>
                      <Badge variant={result.success ? 'default' : 'destructive'}>
                        {result.success ? 'Pass' : 'Fail'}
                      </Badge>
                    </div>
                    <AlertDescription>{result.message}</AlertDescription>
                    {result.data && (
                      <details className="mt-2 text-xs">
                        <summary className="cursor-pointer text-muted-foreground">
                          Show details
                        </summary>
                        <pre className="mt-2 p-2 bg-muted rounded overflow-auto">
                          {JSON.stringify(result.data, null, 2)}
                        </pre>
                      </details>
                    )}
                  </div>
                </div>
              </Alert>
            ))}
          </div>
        )}

        <Alert>
          <Info className="h-4 w-4" />
          <AlertDescription>
            <strong>Common Issues:</strong>
            <ul className="mt-2 space-y-1 text-sm">
              <li>• No users created yet - try signing up first</li>
              <li>• Wrong email/password combination</li>
              <li>• Google OAuth not configured - follow setup instructions</li>
              <li>• Backend server not responding</li>
            </ul>
          </AlertDescription>
        </Alert>
      </CardContent>
    </Card>
  );
}
