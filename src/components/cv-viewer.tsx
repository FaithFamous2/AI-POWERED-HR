import React from 'react';
import { Card, CardContent, CardHeader, CardTitle } from './ui/card';
import { Button } from './ui/button';
import { FileText, Download, ExternalLink } from 'lucide-react';

interface CV {
  id: string;
  file_url: string;
  file_name: string;
  file_size: number;
  file_type: string;
  uploaded_at: string;
}

interface CVViewerProps {
  cv: CV | null;
}

export function CVViewer({ cv }: CVViewerProps) {
  if (!cv) {
    return (
      <Card>
        <CardContent className="py-12">
          <div className="text-center text-gray-500">
            <FileText className="h-12 w-12 mx-auto mb-4 opacity-50" />
            <p>No CV uploaded for this candidate</p>
          </div>
        </CardContent>
      </Card>
    );
  }

  const isPDF = cv.file_type === 'application/pdf';

  return (
    <Card>
      <CardHeader className="flex flex-row items-center justify-between">
        <CardTitle>CV Document</CardTitle>
        <div className="flex gap-2">
          <Button variant="outline" size="sm" asChild>
            <a href={cv.file_url} download={cv.file_name}>
              <Download className="mr-2 h-4 w-4" />
              Download
            </a>
          </Button>
          <Button variant="outline" size="sm" asChild>
            <a href={cv.file_url} target="_blank" rel="noopener noreferrer">
              <ExternalLink className="mr-2 h-4 w-4" />
              Open in New Tab
            </a>
          </Button>
        </div>
      </CardHeader>
      <CardContent>
        {isPDF ? (
          <div className="border rounded-lg overflow-hidden" style={{ height: '800px' }}>
            <iframe
              src={cv.file_url}
              className="w-full h-full"
              title="CV Preview"
            />
          </div>
        ) : (
          <div className="text-center py-12 border rounded-lg">
            <FileText className="h-16 w-16 mx-auto mb-4 text-gray-400" />
            <p className="text-gray-600 mb-4">
              Preview not available for {cv.file_type}
            </p>
            <Button asChild>
              <a href={cv.file_url} download={cv.file_name}>
                <Download className="mr-2 h-4 w-4" />
                Download CV
              </a>
            </Button>
          </div>
        )}
      </CardContent>
    </Card>
  );
}
