import React, { useState, useEffect } from 'react';
import { AuthProvider, useAuth } from './components/auth-context';
import { SignIn } from './components/sign-in';
import { SignUp } from './components/sign-up';
import { ResetPassword } from './components/reset-password';
import { AppLayout } from './components/app-layout';
import { Dashboard } from './components/dashboard';
import { CandidatesList } from './components/candidates-list';
import { CandidateDetail } from './components/candidate-detail';
import { CreateCandidateDialog } from './components/create-candidate-dialog';
import { TemplatesManager } from './components/templates-manager';
import { StaffManager } from './components/staff-manager';
import { InterviewMode } from './components/interview-mode';
import { ActivityLog } from './components/activity-log';
import { Settings } from './components/settings';
import { MeetingMode } from './components/meeting-mode';
import { CandidateComparison } from './components/candidate-comparison';
import { AIAnalytics } from './components/ai-analytics';
import { Toaster } from './components/ui/sonner';

function AppContent() {
  const { user, loading } = useAuth();
  const [authMode, setAuthMode] = useState<'signin' | 'signup'>('signin');
  const [currentPage, setCurrentPage] = useState('dashboard');
  const [selectedCandidateId, setSelectedCandidateId] = useState<string | null>(null);
  const [createCandidateOpen, setCreateCandidateOpen] = useState(false);
  const [comparisonOpen, setComparisonOpen] = useState(false);
  const [isResetPassword, setIsResetPassword] = useState(false);

  useEffect(() => {
    // Check if this is a password reset link
    const hashParams = new URLSearchParams(window.location.hash.substring(1));
    const type = hashParams.get('type');
    if (type === 'recovery') {
      setIsResetPassword(true);
    }
  }, []);

  function handleNavigation(page: string, candidateId?: string) {
    setCurrentPage(page);
    if (candidateId) {
      setSelectedCandidateId(candidateId);
    }
  }

  function handleCreateCandidate() {
    setCreateCandidateOpen(true);
  }

  function handleCandidateCreated(candidateId: string) {
    setSelectedCandidateId(candidateId);
    setCurrentPage('candidate-detail');
  }

  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-gray-50">
        <div className="text-center">
          <div className="w-16 h-16 border-4 border-blue-600 border-t-transparent rounded-full animate-spin mx-auto mb-4" />
          <p className="text-gray-600">Loading...</p>
        </div>
      </div>
    );
  }

  if (!user) {
    // Show reset password page if it's a reset link
    if (isResetPassword) {
      return <ResetPassword />;
    }

    return (
      <>
        {authMode === 'signin' ? (
          <SignIn onToggleMode={() => setAuthMode('signup')} />
        ) : (
          <SignUp onToggleMode={() => setAuthMode('signin')} />
        )}
      </>
    );
  }

  return (
    <>
      <AppLayout currentPage={currentPage} onNavigate={handleNavigation}>
        {currentPage === 'dashboard' && (
          <Dashboard
            onNavigate={handleNavigation}
            onCreateCandidate={handleCreateCandidate}
          />
        )}
        
        {currentPage === 'candidates' && (
          <CandidatesList
            onNavigate={handleNavigation}
            onCreateCandidate={handleCreateCandidate}
          />
        )}
        
        {currentPage === 'candidate-detail' && selectedCandidateId && (
          <CandidateDetail
            candidateId={selectedCandidateId}
            onNavigate={handleNavigation}
          />
        )}
        
        {currentPage === 'templates' && <TemplatesManager />}
        
        {currentPage === 'staff' && <StaffManager />}
        
        {currentPage === 'interview' && (
          <InterviewMode onExit={() => setCurrentPage('dashboard')} />
        )}
        
        {currentPage === 'meeting-mode' && (
          <MeetingMode
            initialCandidateId={selectedCandidateId || undefined}
            onExit={() => setCurrentPage('dashboard')}
          />
        )}
        
        {currentPage === 'analytics' && (
          <div className="p-8">
            <div className="mb-6">
              <h1 className="text-3xl mb-2">AI Analytics Dashboard</h1>
              <p className="text-gray-600">
                Comprehensive insights across all candidates
              </p>
            </div>
            <AIAnalytics />
          </div>
        )}
        
        {currentPage === 'activity' && <ActivityLog />}
        
        {currentPage === 'settings' && <Settings />}
      </AppLayout>

      <CreateCandidateDialog
        open={createCandidateOpen}
        onOpenChange={setCreateCandidateOpen}
        onSuccess={handleCandidateCreated}
      />

      {comparisonOpen && (
        <CandidateComparison onClose={() => setComparisonOpen(false)} />
      )}
      
      <Toaster />
    </>
  );
}

export default function App() {
  return (
    <AuthProvider>
      <AppContent />
    </AuthProvider>
  );
}
