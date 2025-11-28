import React, { useState, useEffect } from 'react';
import { useAuth } from './auth-context';
import { getServerUrl, getAuthHeaders } from '../utils/supabase/client';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from './ui/card';
import { Button } from './ui/button';
import { Input } from './ui/input';
import { Label } from './ui/label';
import { Textarea } from './ui/textarea';
import { Badge } from './ui/badge';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from './ui/dialog';
import { Skeleton } from './ui/skeleton';
import { toast } from 'sonner@2.0.3';
import { Plus, Edit, Trash2, Copy, FileText } from 'lucide-react';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from './ui/select';
import { Switch } from './ui/switch';

interface Template {
  id: string;
  name: string;
  description: string;
  model: string;
  prompt_template: string;
  parameters: {
    temperature: number;
  };
  auto_run: boolean;
  created_at: string;
}

export function TemplatesManager() {
  const { accessToken } = useAuth();
  const [templates, setTemplates] = useState<Template[]>([]);
  const [loading, setLoading] = useState(true);
  const [editingTemplate, setEditingTemplate] = useState<Template | null>(null);
  const [dialogOpen, setDialogOpen] = useState(false);
  const [formData, setFormData] = useState({
    name: '',
    description: '',
    model: 'gpt-4',
    prompt_template: '',
    temperature: 0.7,
    auto_run: false,
  });

  useEffect(() => {
    fetchTemplates();
  }, []);

  async function fetchTemplates() {
    try {
      const response = await fetch(getServerUrl('/templates'), {
        headers: getAuthHeaders(accessToken || ''),
      });

      if (response.ok) {
        const data = await response.json();
        setTemplates(data.templates);
      }
    } catch (error) {
      console.error('Failed to fetch templates:', error);
    } finally {
      setLoading(false);
    }
  }

  function openCreateDialog() {
    setEditingTemplate(null);
    setFormData({
      name: '',
      description: '',
      model: 'gpt-4',
      prompt_template: '',
      temperature: 0.7,
      auto_run: false,
    });
    setDialogOpen(true);
  }

  function openEditDialog(template: Template) {
    setEditingTemplate(template);
    setFormData({
      name: template.name,
      description: template.description,
      model: template.model,
      prompt_template: template.prompt_template,
      temperature: template.parameters.temperature,
      auto_run: template.auto_run,
    });
    setDialogOpen(true);
  }

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();

    try {
      const url = editingTemplate
        ? getServerUrl(`/templates/${editingTemplate.id}`)
        : getServerUrl('/templates');

      const response = await fetch(url, {
        method: editingTemplate ? 'PUT' : 'POST',
        headers: getAuthHeaders(accessToken || ''),
        body: JSON.stringify({
          ...formData,
          parameters: { temperature: formData.temperature },
        }),
      });

      if (!response.ok) {
        throw new Error('Failed to save template');
      }

      toast.success(editingTemplate ? 'Template updated' : 'Template created');
      setDialogOpen(false);
      fetchTemplates();
    } catch (error) {
      console.error('Save template error:', error);
      toast.error('Failed to save template');
    }
  }

  async function handleDelete(templateId: string) {
    if (!confirm('Are you sure you want to delete this template?')) return;

    try {
      const response = await fetch(getServerUrl(`/templates/${templateId}`), {
        method: 'DELETE',
        headers: getAuthHeaders(accessToken || ''),
      });

      if (!response.ok) {
        throw new Error('Failed to delete template');
      }

      toast.success('Template deleted');
      fetchTemplates();
    } catch (error) {
      console.error('Delete template error:', error);
      toast.error('Failed to delete template');
    }
  }

  async function handleClone(template: Template) {
    setEditingTemplate(null);
    setFormData({
      name: `${template.name} (Copy)`,
      description: template.description,
      model: template.model,
      prompt_template: template.prompt_template,
      temperature: template.parameters.temperature,
      auto_run: false,
    });
    setDialogOpen(true);
  }

  const defaultTemplates = [
    {
      name: 'Technical Skills Assessment',
      description: 'Evaluates technical competencies and experience',
      prompt: 'Analyze this CV for technical skills, years of experience, and project complexity. Focus on: programming languages, frameworks, tools, architecture experience, and problem-solving capabilities.',
    },
    {
      name: 'Culture Fit Analysis',
      description: 'Assesses alignment with company values',
      prompt: 'Evaluate this candidate for culture fit based on: team collaboration indicators, communication style, work preferences, career trajectory, and expressed values in their CV.',
    },
    {
      name: 'Red Flags Detection',
      description: 'Identifies potential concerns',
      prompt: 'Carefully scrutinize this CV for any red flags including: employment gaps, frequent job changes, lack of progression, inconsistencies, missing information, or concerning patterns.',
    },
  ];

  if (loading) {
    return (
      <div className="p-8">
        <Skeleton className="h-10 w-64 mb-6" />
        <div className="grid grid-cols-3 gap-6">
          {[...Array(3)].map((_, i) => (
            <Skeleton key={i} className="h-48" />
          ))}
        </div>
      </div>
    );
  }

  return (
    <div className="p-8">
      {/* Header */}
      <div className="flex items-center justify-between mb-6">
        <div>
          <h1 className="text-3xl mb-2">AI Templates</h1>
          <p className="text-gray-600">Create and manage analysis templates</p>
        </div>
        <Button onClick={openCreateDialog}>
          <Plus className="mr-2 h-4 w-4" />
          Create Template
        </Button>
      </div>

      {/* Default Templates (if no custom templates) */}
      {templates.length === 0 && (
        <div className="mb-8">
          <h2 className="text-xl mb-4">Get Started with Default Templates</h2>
          <div className="grid grid-cols-3 gap-6">
            {defaultTemplates.map((template, idx) => (
              <Card key={idx} className="border-dashed">
                <CardHeader>
                  <CardTitle className="text-lg">{template.name}</CardTitle>
                  <CardDescription>{template.description}</CardDescription>
                </CardHeader>
                <CardContent>
                  <Button
                    variant="outline"
                    className="w-full"
                    onClick={() => {
                      setFormData({
                        name: template.name,
                        description: template.description,
                        model: 'gpt-4',
                        prompt_template: template.prompt,
                        temperature: 0.7,
                        auto_run: false,
                      });
                      setDialogOpen(true);
                    }}
                  >
                    <Plus className="mr-2 h-4 w-4" />
                    Use This Template
                  </Button>
                </CardContent>
              </Card>
            ))}
          </div>
        </div>
      )}

      {/* Custom Templates */}
      {templates.length > 0 && (
        <div className="grid grid-cols-3 gap-6">
          {templates.map((template) => (
            <Card key={template.id}>
              <CardHeader>
                <div className="flex items-start justify-between">
                  <div className="flex-1">
                    <CardTitle className="text-lg mb-1">{template.name}</CardTitle>
                    <CardDescription className="text-sm">
                      {template.description}
                    </CardDescription>
                  </div>
                  {template.auto_run && (
                    <Badge variant="secondary" className="ml-2">
                      Auto
                    </Badge>
                  )}
                </div>
              </CardHeader>
              <CardContent className="space-y-3">
                <div className="text-sm">
                  <p className="text-gray-500 mb-1">Model</p>
                  <Badge variant="outline">{template.model}</Badge>
                </div>
                <div className="text-sm">
                  <p className="text-gray-500 mb-1">Prompt Preview</p>
                  <p className="text-xs text-gray-600 line-clamp-2">
                    {template.prompt_template}
                  </p>
                </div>
                <div className="flex gap-2">
                  <Button
                    variant="outline"
                    size="sm"
                    className="flex-1"
                    onClick={() => openEditDialog(template)}
                  >
                    <Edit className="mr-2 h-3 w-3" />
                    Edit
                  </Button>
                  <Button
                    variant="outline"
                    size="sm"
                    onClick={() => handleClone(template)}
                  >
                    <Copy className="h-3 w-3" />
                  </Button>
                  <Button
                    variant="outline"
                    size="sm"
                    onClick={() => handleDelete(template.id)}
                  >
                    <Trash2 className="h-3 w-3" />
                  </Button>
                </div>
              </CardContent>
            </Card>
          ))}
        </div>
      )}

      {/* Create/Edit Dialog */}
      <Dialog open={dialogOpen} onOpenChange={setDialogOpen}>
        <DialogContent className="max-w-3xl">
          <DialogHeader>
            <DialogTitle>
              {editingTemplate ? 'Edit Template' : 'Create Template'}
            </DialogTitle>
            <DialogDescription>
              Define how the AI should analyze candidates
            </DialogDescription>
          </DialogHeader>

          <form onSubmit={handleSubmit} className="space-y-4">
            <div className="space-y-2">
              <Label htmlFor="name">Template Name *</Label>
              <Input
                id="name"
                value={formData.name}
                onChange={(e) => setFormData({ ...formData, name: e.target.value })}
                required
              />
            </div>

            <div className="space-y-2">
              <Label htmlFor="description">Description</Label>
              <Input
                id="description"
                value={formData.description}
                onChange={(e) => setFormData({ ...formData, description: e.target.value })}
              />
            </div>

            <div className="grid grid-cols-2 gap-4">
              <div className="space-y-2">
                <Label htmlFor="model">AI Model</Label>
                <Select value={formData.model} onValueChange={(value) => setFormData({ ...formData, model: value })}>
                  <SelectTrigger>
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="gpt-4">GPT-4</SelectItem>
                    <SelectItem value="gpt-4-turbo">GPT-4 Turbo</SelectItem>
                    <SelectItem value="claude-3">Claude 3</SelectItem>
                    <SelectItem value="groq">Groq</SelectItem>
                  </SelectContent>
                </Select>
              </div>

              <div className="space-y-2">
                <Label htmlFor="temperature">Temperature: {formData.temperature}</Label>
                <Input
                  id="temperature"
                  type="range"
                  min="0"
                  max="1"
                  step="0.1"
                  value={formData.temperature}
                  onChange={(e) => setFormData({ ...formData, temperature: parseFloat(e.target.value) })}
                />
              </div>
            </div>

            <div className="space-y-2">
              <Label htmlFor="prompt_template">Prompt Template *</Label>
              <Textarea
                id="prompt_template"
                rows={8}
                value={formData.prompt_template}
                onChange={(e) => setFormData({ ...formData, prompt_template: e.target.value })}
                placeholder="Enter the prompt that will be used to analyze CVs..."
                required
              />
              <p className="text-xs text-gray-500">
                This prompt will be used to analyze candidate CVs. Be specific about what to look for.
              </p>
            </div>

            <div className="flex items-center space-x-2">
              <Switch
                id="auto_run"
                checked={formData.auto_run}
                onCheckedChange={(checked) => setFormData({ ...formData, auto_run: checked })}
              />
              <Label htmlFor="auto_run">Auto-run on new candidates</Label>
            </div>

            <DialogFooter>
              <Button type="button" variant="outline" onClick={() => setDialogOpen(false)}>
                Cancel
              </Button>
              <Button type="submit">
                {editingTemplate ? 'Update Template' : 'Create Template'}
              </Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>
    </div>
  );
}
