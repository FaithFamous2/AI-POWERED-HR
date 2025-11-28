# HireAI - AI-Powered HR Recruitment Platform

## Overview

HireAI is a modern, accessible web application designed for HR teams to streamline candidate evaluation using AI-assisted analysis. The platform provides persistent interactive chat, comprehensive audit trails per candidate, and powerful templated CV screening.

## 🎯 Key Features

### 1. **Dashboard**
- Real-time overview of recruitment pipeline
- Active candidates, average scores, and status breakdown
- Quick search and navigation
- Recent candidate activity

### 2. **Candidate Management**
- Create and manage candidate profiles
- Upload and view CVs (PDF, DOC, DOCX)
- Drag-and-drop CV upload with parsing preview
- Table and Kanban board views
- Status tracking (New → Screening → Interview → Offer → Hired/Rejected)
- Comprehensive candidate profiles with tabs:
  - Overview: Basic info and notes
  - CV: Viewer with download/preview
  - AI Interactions: Complete analysis history

### 3. **AI Analysis & Chat**
- Real-time AI assistant for candidate evaluation
- Pre-built quick prompts for common analyses
- Persistent chat history per candidate
- Structured AI scoring (0-100) with detailed insights:
  - Summary and overall assessment
  - Strengths and weaknesses
  - Skills matched vs. missing
  - Red flags detection
  - Suggested interview questions
  - Recommended next steps

### 4. **Templates System**
- Create reusable AI analysis templates
- Configure model, temperature, and prompts
- Auto-run templates on new candidates
- Clone and customize existing templates
- Default templates included:
  - Technical Skills Assessment
  - Culture Fit Analysis
  - Red Flags Detection

### 5. **Interview Mode**
- Focused UI for live interviews
- AI assistant with candidate context
- Previous analyses visible in side panel
- Real-time follow-up questions
- Minimal distractions for screen sharing

### 6. **Staff Management**
- Invite team members by email
- Role-based access control:
  - **Admin**: Full system access
  - **Recruiter**: Manage candidates, run analyses
  - **Interviewer**: View candidates, use interview mode
- User profiles with avatars

### 7. **Activity & Audit Log**
- Complete audit trail of all actions
- Timestamped activity records
- Searchable and filterable
- Export to CSV for compliance
- Track: candidate creation, CV uploads, AI analyses, status changes

### 8. **Settings & Configuration**
- Database and storage status
- AI model configuration
- Security and permissions overview
- Notification preferences
- Data retention policies

## 🏗️ Technical Architecture

### Backend (Supabase Server)
- **Framework**: Hono web server running on Supabase Edge Functions
- **Database**: Key-Value store for flexible data storage
- **Storage**: Supabase Storage with signed URLs for CV files
- **Auth**: Supabase Auth with email/password
- **API Endpoints**:
  - `/auth/signup`, `/auth/me` - Authentication
  - `/candidates` - CRUD operations
  - `/candidates/:id/cv` - CV upload/retrieval
  - `/candidates/:id/interactions` - AI chat and analysis
  - `/templates` - Template management
  - `/staff` - Team member management
  - `/activities` - Audit log
  - `/dashboard/stats` - Analytics

### Frontend (React + TypeScript)
- **UI Framework**: React with TypeScript
- **Styling**: Tailwind CSS v4
- **Components**: shadcn/ui component library
- **Icons**: lucide-react
- **Toast Notifications**: Sonner
- **State Management**: React hooks and context

### Data Model
Using KV store with prefixed keys:
- `user:{userId}` - User profiles
- `candidate:{candidateId}` - Candidate data
- `cv:{candidateId}` - CV metadata and URLs
- `interaction:{interactionId}` - AI analyses
- `template:{templateId}` - Analysis templates
- `activity:{activityId}` - Audit log entries
- `candidates_list`, `templates_list`, etc. - Index arrays

## 🚀 Getting Started

### First Time Setup

1. **Sign Up**
   - Create your first account (will be Admin by default)
   - Use a valid email and password (min 6 characters)

2. **Create Templates**
   - Navigate to Templates
   - Use the default templates or create your own
   - Configure AI models and prompts

3. **Add Staff**
   - Go to Staff Management
   - Invite team members with roles
   - Provide temporary passwords

4. **Add Candidates**
   - Click "Add Candidate" from Dashboard or Candidates page
   - Fill in candidate details
   - Upload their CV

5. **Run AI Analysis**
   - Open a candidate profile
   - Go to "AI Interactions" tab
   - Select a template and run analysis
   - View structured results

6. **Use AI Chat**
   - Click "AI Chat" button on candidate profile
   - Ask questions about the candidate
   - Get instant AI insights
   - All conversations are saved

7. **Conduct Interviews**
   - Enter Interview Mode
   - Select a candidate
   - Use AI assistant for real-time support
   - Access previous analyses in side panel

## 💡 AI Integration (Current: Demo Mode)

The application currently uses **mock AI responses** for demonstration purposes. Each AI interaction generates:
- Randomized scores (70-100)
- Sample strengths, weaknesses, and skills
- Suggested interview questions
- Recommended next steps

### Enabling Real AI

To integrate actual AI providers:

1. **Choose Provider**: OpenAI, Anthropic, Groq, etc.
2. **Add Environment Variables**:
   ```typescript
   const apiKey = Deno.env.get('OPENAI_API_KEY');
   ```
3. **Update Server Code** (`/supabase/functions/server/index.tsx`):
   - Replace mock response in `/candidates/:id/interactions` endpoint
   - Call actual AI API
   - Parse and structure response
4. **Use create_supabase_secret Tool**:
   - Let users securely provide their API keys

## 🔒 Security & Privacy

### Important Notices
- ⚠️ **This is a prototype environment**
- **Do NOT** use for real PII or sensitive candidate data in production
- For production deployment:
  - Implement GDPR/privacy compliance
  - Add data encryption
  - Set up secure key management
  - Configure backup and retention policies
  - Conduct security audits

### Current Security Features
- Supabase Auth with JWT tokens
- Row-level security ready
- Signed URLs for private file storage
- Role-based access control
- Complete audit trail

## 📊 Data Flow

### Candidate Lifecycle
```
Create Candidate → Upload CV → Run AI Template → Review Analysis → 
Update Status → AI Chat Q&A → Interview Mode → Decision
```

### AI Interaction Flow
```
User Input → Server Validation → AI API Call → 
Parse Response → Store Interaction → Update Candidate Score → 
Return Results → Display UI → Log Activity
```

## 🎨 UI/UX Highlights

- **Responsive Design**: Works on desktop and tablet
- **Dark Mode Ready**: Theme tokens configured
- **Accessible**: Keyboard navigation, ARIA labels
- **Professional**: Clean, modern interface
- **Fast**: Optimistic UI updates
- **Informative**: Toast notifications and loading states

## 📝 Common Workflows

### Workflow 1: Quick Candidate Evaluation
1. Create candidate
2. Upload CV
3. Run "Technical Skills Assessment" template
4. Review score and strengths/weaknesses
5. Update status to "Interview" or "Rejected"

### Workflow 2: Deep Dive Interview Prep
1. Open candidate profile
2. Review all AI interactions
3. Open AI Chat
4. Ask specific questions about experience
5. Note suggested interview questions
6. Enter Interview Mode for live conversation

### Workflow 3: Team Collaboration
1. Admin creates recruiter and interviewer accounts
2. Recruiter adds candidates and runs initial screening
3. AI flags top candidates with high scores
4. Interviewer reviews analyses in Interview Mode
5. All actions tracked in Activity Log

## 🔧 Customization

### Creating Effective Templates
- Be specific about what to evaluate
- Include scoring criteria
- Ask for structured outputs
- Set appropriate temperature (0.7 default)
- Test with sample CVs

### Example Template Prompt
```
Analyze this CV for a Senior Software Engineer role:
1. Evaluate technical depth in: [languages, frameworks, tools]
2. Assess leadership and team experience
3. Check for: system design, scalability, best practices
4. Identify any gaps in: cloud platforms, DevOps, testing
5. Score 0-100 based on job requirements
6. Suggest 5 technical interview questions
```

## 🐛 Troubleshooting

### CV Upload Fails
- Check file size (max ~10MB recommended)
- Ensure file type is PDF, DOC, or DOCX
- Verify Supabase Storage bucket exists

### AI Analysis Not Working
- Currently using mock responses (expected behavior)
- To enable real AI, see "Enabling Real AI" section above

### Can't See Other Users' Candidates
- This is a single-tenant prototype
- All users in the same account see all candidates
- For multi-tenant, implement tenant isolation

### Session Expired
- Sign out and sign back in
- Check browser console for auth errors

## 📈 Roadmap & Future Enhancements

Potential improvements:
- Real AI integration with multiple providers
- Advanced search and filtering
- Bulk actions on candidates
- Email notifications
- Calendar integration for interview scheduling
- Advanced analytics and reporting
- Mobile app
- Multi-language support
- Integration with ATS systems
- Video interview recording and transcription

## 📄 License & Attribution

Built with:
- React + TypeScript
- Tailwind CSS
- Supabase (Database, Auth, Storage)
- shadcn/ui components
- Hono web framework
- lucide-react icons

---

**Ready to revolutionize your hiring process with AI! 🚀**

For questions or support, refer to the Settings page for integration guides.
