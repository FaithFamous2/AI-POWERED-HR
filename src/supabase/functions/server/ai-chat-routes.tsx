// AI Chat Routes - Add these to the main server file
import { callAI, AI_MODELS, getDefaultModel } from './ai-service.tsx';

// Get available AI models
app.get("/make-server-ae8df9b0/ai/models", async (c) => {
  try {
    const { error, user } = await authenticateUser(c.req.raw);
    if (error || !user) {
      return c.json({ error: error || 'Unauthorized' }, 401);
    }
    
    return c.json({ models: AI_MODELS });
  } catch (error) {
    console.error('Get AI models error:', error);
    return c.json({ error: 'Failed to get AI models' }, 500);
  }
});

// Change Password endpoint
app.post("/make-server-ae8df9b0/auth/change-password", async (c) => {
  try {
    const { error, user } = await authenticateUser(c.req.raw);
    if (error || !user) {
      return c.json({ error: error || 'Unauthorized' }, 401);
    }
    
    const body = await c.req.json();
    const { currentPassword, newPassword } = body;
    
    if (!currentPassword || !newPassword) {
      return c.json({ error: 'Current and new password are required' }, 400);
    }
    
    // Verify current password by attempting to sign in
    const { error: signInError } = await supabase.auth.signInWithPassword({
      email: user.email!,
      password: currentPassword,
    });
    
    if (signInError) {
      return c.json({ error: 'Current password is incorrect' }, 400);
    }
    
    // Update password
    const { error: updateError } = await supabaseAdmin.auth.admin.updateUserById(
      user.id,
      { password: newPassword }
    );
    
    if (updateError) {
      console.error('Error changing password:', updateError);
      return c.json({ error: 'Failed to change password' }, 500);
    }
    
    await logActivity(user.id, 'changed', 'password', user.id);
    
    return c.json({ message: 'Password changed successfully' });
  } catch (error) {
    console.error('Change password error:', error);
    return c.json({ error: 'Failed to change password' }, 500);
  }
});

// General AI Chat endpoint (not candidate-specific)
app.post("/make-server-ae8df9b0/ai-chat", async (c) => {
  try {
    const { error, user } = await authenticateUser(c.req.raw);
    if (error || !user) {
      return c.json({ error: error || 'Unauthorized' }, 401);
    }
    
    const body = await c.req.json();
    const { message, conversationHistory, model } = body;
    
    if (!message) {
      return c.json({ error: 'Message is required' }, 400);
    }
    
    const selectedModel = model || getDefaultModel();
    
    try {
      // Build messages array
      const messages: Array<{ role: string; content: string }> = [
        {
          role: 'system',
          content: 'You are a helpful AI recruitment assistant. Provide professional, actionable advice for HR teams and recruiters.'
        }
      ];
      
      // Add conversation history
      if (conversationHistory && conversationHistory.length > 0) {
        conversationHistory.forEach((msg: any) => {
          messages.push({
            role: msg.role === 'user' ? 'user' : 'assistant',
            content: msg.content
          });
        });
      }
      
      // Add current message
      messages.push({
        role: 'user',
        content: message
      });
      
      // Call AI service
      const aiResponse = await callAI({
        model: selectedModel,
        messages,
        temperature: 0.7,
        maxTokens: 800
      });
      
      // Log the interaction
      await logActivity(user.id, 'used', 'ai_chat', generateId(), { 
        message, 
        response: aiResponse,
        model: selectedModel 
      });
      
      return c.json({ response: aiResponse, model: selectedModel });
    } catch (aiError) {
      console.error('AI service error:', aiError);
      return c.json({ 
        response: "I apologize, but I'm having trouble connecting to the AI service. Here's some general advice:\n\nFor recruitment best practices:\n• Define clear job requirements\n• Use objective assessment criteria\n• Conduct structured interviews\n• Check references thoroughly\n• Make data-driven decisions\n\nError: " + aiError.message
      });
    }
  } catch (error) {
    console.error('AI chat error:', error);
    return c.json({ error: 'Failed to process AI chat' }, 500);
  }
});

// Candidate-specific AI Chat endpoint
app.post("/make-server-ae8df9b0/candidates/:candidateId/ai-chat", async (c) => {
  try {
    const { error, user } = await authenticateUser(c.req.raw);
    if (error || !user) {
      return c.json({ error: error || 'Unauthorized' }, 401);
    }
    
    const candidateId = c.req.param('candidateId');
    const body = await c.req.json();
    const { message, conversationHistory, model } = body;
    
    if (!message) {
      return c.json({ error: 'Message is required' }, 400);
    }
    
    const selectedModel = model || getDefaultModel();
    
    // Get candidate data
    const candidate = await kv.get(`candidate:${candidateId}`);
    if (!candidate) {
      return c.json({ error: 'Candidate not found' }, 404);
    }
    
    // Get CV data if available
    const cv = await kv.get(`cv:${candidateId}`);
    
    // Get previous interactions
    const interactionIds = await kv.get(`candidate_interactions:${candidateId}`) || [];
    const interactions = await kv.mget(interactionIds.map((id: string) => `interaction:${id}`));
    
    try {
      // Build system context
      let systemContext = `You are an AI assistant analyzing candidate ${candidate.name}.\n\n`;
      systemContext += `Candidate Details:\n`;
      systemContext += `- Name: ${candidate.name}\n`;
      systemContext += `- Email: ${candidate.email}\n`;
      systemContext += `- Applied Role: ${candidate.applied_role}\n`;
      systemContext += `- Status: ${candidate.status}\n`;
      if (candidate.score) systemContext += `- AI Score: ${candidate.score}\n`;
      
      if (cv) {
        systemContext += `\nCV Information:\n`;
        systemContext += `- File: ${cv.file_name}\n`;
        systemContext += `- Uploaded: ${new Date(cv.uploaded_at).toLocaleDateString()}\n`;
      }
      
      if (interactions && interactions.length > 0) {
        systemContext += `\nPrevious AI Analyses:\n`;
        interactions.slice(0, 3).forEach((int: any, idx: number) => {
          if (int && int.ai_response) {
            systemContext += `\nAnalysis ${idx + 1}:\n`;
            if (int.ai_response.summary) systemContext += `Summary: ${int.ai_response.summary}\n`;
            if (int.ai_response.skills_matched) systemContext += `Skills: ${int.ai_response.skills_matched.join(', ')}\n`;
          }
        });
      }
      
      // Build messages array
      const messages: Array<{ role: string; content: string }> = [
        {
          role: 'system',
          content: systemContext
        }
      ];
      
      // Add conversation history
      if (conversationHistory && conversationHistory.length > 0) {
        conversationHistory.forEach((msg: any) => {
          messages.push({
            role: msg.role === 'user' ? 'user' : 'assistant',
            content: msg.content
          });
        });
      }
      
      // Add current message
      messages.push({
        role: 'user',
        content: message
      });
      
      // Call AI service
      const aiResponse = await callAI({
        model: selectedModel,
        messages,
        temperature: 0.7,
        maxTokens: 1000
      });
      
      // Log the interaction
      await logActivity(user.id, 'ai_chat', 'candidate', candidateId, { 
        message, 
        response: aiResponse,
        model: selectedModel 
      });
      
      return c.json({ response: aiResponse, model: selectedModel });
    } catch (aiError) {
      console.error('AI service error:', aiError);
      return c.json({ 
        response: `Regarding ${candidate.name}:\n\nI'm having temporary connectivity issues. Here's what I can suggest based on their profile:\n\n• Review their application for ${candidate.applied_role}\n• Verify key skills and experience\n• Prepare targeted interview questions\n• Check references and background\n• Assess cultural fit\n\nError: ${aiError.message}`
      });
    }
  } catch (error) {
    console.error('Candidate AI chat error:', error);
    return c.json({ error: 'Failed to process AI chat' }, 500);
  }
});

// Generate smart interview questions for a candidate
app.post("/make-server-ae8df9b0/candidates/:candidateId/generate-questions", async (c) => {
  try {
    const { error, user } = await authenticateUser(c.req.raw);
    if (error || !user) {
      return c.json({ error: error || 'Unauthorized' }, 401);
    }
    
    const candidateId = c.req.param('candidateId');
    
    // Get candidate data
    const candidate = await kv.get(`candidate:${candidateId}`);
    if (!candidate) {
      return c.json({ error: 'Candidate not found' }, 404);
    }
    
    // Get latest interaction for context
    const interactionIds = await kv.get(`candidate_interactions:${candidateId}`) || [];
    const latestInteraction = interactionIds.length > 0 
      ? await kv.get(`interaction:${interactionIds[0]}`)
      : null;
    
    // Generate questions based on role and available data
    const questions = {
      technical: [
        `Can you walk me through your experience with ${candidate.applied_role}?`,
        "What technical challenges have you faced in your previous roles?",
        "How do you stay current with industry trends and technologies?",
        "Describe a complex project you've worked on and your role in it.",
      ],
      experience: [
        "Tell me about your career progression and key achievements.",
        "What motivated you to apply for this position?",
        "How do you handle competing priorities and deadlines?",
        "Describe a situation where you had to learn something new quickly.",
      ],
      problemSolving: [
        "Tell me about a time you solved a difficult problem at work.",
        "How do you approach troubleshooting when things go wrong?",
        "Describe a situation where you had to make a decision with incomplete information.",
        "What's your process for analyzing and solving complex issues?",
      ],
      roleSpecific: [
        `What interests you most about the ${candidate.applied_role} role?`,
        "How would you contribute to our team in the first 90 days?",
        "What are your salary expectations for this position?",
        "Where do you see yourself in 3-5 years?",
      ],
    };
    
    // Add skill-specific questions if we have them from AI analysis
    if (latestInteraction && latestInteraction.ai_response && latestInteraction.ai_response.skills) {
      const skills = latestInteraction.ai_response.skills.slice(0, 3);
      skills.forEach((skill: string) => {
        questions.technical.push(`Can you provide specific examples of your ${skill} experience?`);
      });
    }
    
    await logActivity(user.id, 'generated', 'questions', candidateId);
    
    return c.json({ questions });
  } catch (error) {
    console.error('Generate questions error:', error);
    return c.json({ error: 'Failed to generate questions' }, 500);
  }
});
