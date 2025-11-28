import React from 'react';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from './ui/card';
import { Badge } from './ui/badge';
import { Button } from './ui/button';
import { Input } from './ui/input';
import { Label } from './ui/label';
import { Separator } from './ui/separator';
import { Switch } from './ui/switch';
import { Settings as SettingsIcon, Database, Cpu, Shield, Bell } from 'lucide-react';

export function Settings() {
  return (
    <div className="p-8">
      {/* Header */}
      <div className="mb-6">
        <h1 className="text-3xl mb-2">Settings</h1>
        <p className="text-gray-600">Configure your HR platform</p>
      </div>

      <div className="space-y-6">
        {/* Supabase Configuration */}
        <Card>
          <CardHeader>
            <div className="flex items-center gap-2">
              <Database className="h-5 w-5 text-blue-500" />
              <div>
                <CardTitle>Database & Storage</CardTitle>
                <CardDescription>Supabase configuration (read-only)</CardDescription>
              </div>
            </div>
          </CardHeader>
          <CardContent className="space-y-4">
            <div className="space-y-2">
              <Label>Connection Status</Label>
              <div className="flex items-center gap-2">
                <Badge className="bg-green-100 text-green-700">Connected</Badge>
                <span className="text-sm text-gray-600">
                  Using Supabase for data storage and authentication
                </span>
              </div>
            </div>
            <div className="space-y-2">
              <Label>Storage</Label>
              <p className="text-sm text-gray-600">
                CV files are stored securely in Supabase Storage with signed URLs
              </p>
            </div>
            <div className="space-y-2">
              <Label>Key-Value Store</Label>
              <p className="text-sm text-gray-600">
                Candidate data, interactions, and templates stored in KV database
              </p>
            </div>
          </CardContent>
        </Card>

        {/* AI Configuration */}
        <Card>
          <CardHeader>
            <div className="flex items-center gap-2">
              <Cpu className="h-5 w-5 text-purple-500" />
              <div>
                <CardTitle>AI Models & Integration</CardTitle>
                <CardDescription>Configure AI analysis settings</CardDescription>
              </div>
            </div>
          </CardHeader>
          <CardContent className="space-y-4">
            <div className="space-y-2">
              <Label>Current Mode</Label>
              <Badge variant="secondary">Mock AI (Demo Mode)</Badge>
              <p className="text-sm text-gray-600 mt-1">
                Currently using simulated AI responses for demonstration. To use real AI:
              </p>
            </div>
            
            <Separator />
            
            <div className="space-y-4 bg-gray-50 p-4 rounded-lg">
              <h4 className="font-medium text-sm">To enable real AI analysis:</h4>
              <ol className="text-sm text-gray-600 space-y-2 list-decimal list-inside">
                <li>Choose your AI provider (OpenAI, Anthropic, Groq, etc.)</li>
                <li>Add API key handling in the server code</li>
                <li>Update the interaction endpoint to call the actual AI API</li>
                <li>Structure the response to match the expected format</li>
              </ol>
            </div>

            <div className="space-y-2">
              <Label>Supported Models</Label>
              <div className="flex flex-wrap gap-2">
                <Badge variant="outline">GPT-4</Badge>
                <Badge variant="outline">GPT-4 Turbo</Badge>
                <Badge variant="outline">Claude 3</Badge>
                <Badge variant="outline">Groq</Badge>
              </div>
            </div>
          </CardContent>
        </Card>

        {/* Security & Permissions */}
        <Card>
          <CardHeader>
            <div className="flex items-center gap-2">
              <Shield className="h-5 w-5 text-green-500" />
              <div>
                <CardTitle>Security & Access Control</CardTitle>
                <CardDescription>Authentication and role-based permissions</CardDescription>
              </div>
            </div>
          </CardHeader>
          <CardContent className="space-y-4">
            <div className="space-y-2">
              <Label>Authentication</Label>
              <Badge className="bg-green-100 text-green-700">Enabled</Badge>
              <p className="text-sm text-gray-600 mt-1">
                Supabase Auth with email/password
              </p>
            </div>
            
            <Separator />
            
            <div className="space-y-2">
              <Label>Roles & Permissions</Label>
              <div className="space-y-2 text-sm">
                <div className="flex items-center justify-between p-2 border rounded">
                  <div>
                    <span className="font-medium">Admin</span>
                    <p className="text-xs text-gray-500">Full system access</p>
                  </div>
                  <Badge>Active</Badge>
                </div>
                <div className="flex items-center justify-between p-2 border rounded">
                  <div>
                    <span className="font-medium">Recruiter</span>
                    <p className="text-xs text-gray-500">Manage candidates and run analyses</p>
                  </div>
                  <Badge>Active</Badge>
                </div>
                <div className="flex items-center justify-between p-2 border rounded">
                  <div>
                    <span className="font-medium">Interviewer</span>
                    <p className="text-xs text-gray-500">View candidates and use interview mode</p>
                  </div>
                  <Badge>Active</Badge>
                </div>
              </div>
            </div>
          </CardContent>
        </Card>

        {/* Notifications & Preferences */}
        <Card>
          <CardHeader>
            <div className="flex items-center gap-2">
              <Bell className="h-5 w-5 text-yellow-500" />
              <div>
                <CardTitle>Notifications & Preferences</CardTitle>
                <CardDescription>Customize your experience</CardDescription>
              </div>
            </div>
          </CardHeader>
          <CardContent className="space-y-4">
            <div className="flex items-center justify-between">
              <div className="space-y-1">
                <Label>New Candidate Notifications</Label>
                <p className="text-sm text-gray-500">Get notified when a candidate is added</p>
              </div>
              <Switch defaultChecked />
            </div>
            
            <Separator />
            
            <div className="flex items-center justify-between">
              <div className="space-y-1">
                <Label>AI Analysis Complete</Label>
                <p className="text-sm text-gray-500">Notification when AI finishes analysis</p>
              </div>
              <Switch defaultChecked />
            </div>
            
            <Separator />
            
            <div className="flex items-center justify-between">
              <div className="space-y-1">
                <Label>Status Changes</Label>
                <p className="text-sm text-gray-500">Track candidate status updates</p>
              </div>
              <Switch />
            </div>
          </CardContent>
        </Card>

        {/* Data & Privacy */}
        <Card>
          <CardHeader>
            <CardTitle>Data & Privacy</CardTitle>
            <CardDescription>Important information about data handling</CardDescription>
          </CardHeader>
          <CardContent className="space-y-4">
            <div className="bg-yellow-50 border border-yellow-200 rounded-lg p-4">
              <h4 className="font-medium text-sm text-yellow-800 mb-2">⚠️ Prototype Notice</h4>
              <p className="text-sm text-yellow-700">
                This is a prototype environment. Do not use for storing real PII (Personally Identifiable Information) or sensitive candidate data. For production use:
              </p>
              <ul className="text-sm text-yellow-700 mt-2 ml-4 list-disc space-y-1">
                <li>Implement proper GDPR/privacy compliance</li>
                <li>Add data encryption and secure key management</li>
                <li>Set up proper backup and retention policies</li>
                <li>Conduct security audits</li>
              </ul>
            </div>
            
            <div className="space-y-2">
              <Label>Data Retention</Label>
              <p className="text-sm text-gray-600">
                Activity logs kept for 90 days • CV files stored indefinitely until deleted
              </p>
            </div>
          </CardContent>
        </Card>
      </div>
    </div>
  );
}
