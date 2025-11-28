import { Hono } from "npm:hono";
import { cors } from "npm:hono/cors";
import { logger } from "npm:hono/logger";
import { createClient } from "npm:@supabase/supabase-js@2";
import * as kv from "./kv_store.tsx";
import { callAI, AI_MODELS, getDefaultModel } from './ai-service.tsx';
const app = new Hono();
// Enable logger
app.use('*', logger(console.log));
// Enable CORS for all routes and methods
// app.use("/*", cors({
//   origin: "*",
//   allowHeaders: [
//     "Content-Type",
//     "Authorization"
//   ],
//   allowMethods: [
//     "GET",
//     "POST",
//     "PUT",
//     "DELETE",
//     "OPTIONS"
//   ],
//   exposeHeaders: [
//     "Content-Length"
//   ],
//   maxAge: 600
// }));
// Allowed origin - use the exact origin when using Authorization or cookies
const ALLOWED_ORIGIN = 'http://localhost:3000';
const CORS_HEADERS = {
  'Access-Control-Allow-Origin': ALLOWED_ORIGIN,
  'Access-Control-Allow-Methods': 'GET,POST,PUT,DELETE,OPTIONS',
  'Access-Control-Allow-Headers': 'Authorization, Content-Type',
  'Access-Control-Expose-Headers': 'Content-Length',
  // If you send cookies from the client use true. If you only send Authorization header, you can omit.
  'Access-Control-Allow-Credentials': 'true'
};
// Use Hono's cors middleware (explicit origin)
app.use('*', cors({
  origin: ALLOWED_ORIGIN,
  allowMethods: [
    'GET',
    'POST',
    'PUT',
    'DELETE',
    'OPTIONS'
  ],
  allowHeaders: [
    'Content-Type',
    'Authorization'
  ],
  exposeHeaders: [
    'Content-Length'
  ],
  // `credentials` name may appear in some versions — Hono will respect it.
  credentials: true
}));
// IMPORTANT: respond to preflight OPTIONS globally before any auth checks
app.options('/*', (c) => {
  // return 204 with CORS headers
  return c.text('', 204, {
    headers: CORS_HEADERS
  });
});
// Initialize Supabase clients
const supabaseAdmin = createClient(Deno.env.get('SUPABASE_URL') ?? '', Deno.env.get('SUPABASE_SERVICE_ROLE_KEY') ?? '');
const supabase = createClient(Deno.env.get('SUPABASE_URL') ?? '', Deno.env.get('SUPABASE_ANON_KEY') ?? '');
// Create storage bucket on startup
const bucketName = 'make-ae8df9b0-cv-files';
(async () => {
  try {
    const { data: buckets } = await supabaseAdmin.storage.listBuckets();
    const bucketExists = buckets?.some((bucket) => bucket.name === bucketName);
    if (!bucketExists) {
      await supabaseAdmin.storage.createBucket(bucketName, {
        public: false
      });
      console.log(`Created bucket: ${bucketName}`);
    }
  } catch (error) {
    console.error('Error creating bucket:', error);
  }
})();
// Helper function to authenticate requests
async function authenticateUser(request) {
  const accessToken = request.headers.get('Authorization')?.split(' ')[1];
  if (!accessToken) {
    return {
      error: 'No authorization token provided',
      user: null
    };
  }
  const { data: { user }, error } = await supabaseAdmin.auth.getUser(accessToken);
  if (error || !user) {
    return {
      error: 'Unauthorized',
      user: null
    };
  }
  return {
    error: null,
    user
  };
}
// Helper to generate unique IDs
function generateId() {
  return crypto.randomUUID();
}
// Helper to log activity
async function logActivity(actorId, verb, objectType, objectId, metadata = {}) {
  const activityId = generateId();
  const activity = {
    id: activityId,
    actor_id: actorId,
    verb,
    object_type: objectType,
    object_id: objectId,
    metadata,
    created_at: new Date().toISOString()
  };
  await kv.set(`activity:${activityId}`, activity);
  // Add to activity list
  const activities = await kv.get('activities_list') || [];
  activities.unshift(activityId);
  await kv.set('activities_list', activities.slice(0, 1000)); // Keep last 1000
  return activity;
}
// Helper to parse AI response into structured format
function parseAIResponse(responseText, candidateName, role) {
  // Try to extract structured information from the response
  const response = {
    summary: '',
    strengths: [],
    weaknesses: [],
    skills_matched: [],
    skills_missing: [],
    red_flags: [],
    suggested_questions: [],
    recommended_next_step: '',
    score: 75
  };
  // Extract summary (first few sentences or paragraph before list items)
  const summaryMatch = responseText.match(/^([^•\-\n]*(?:\n[^•\-\n]+)*)/);
  if (summaryMatch) {
    response.summary = summaryMatch[1].trim().split('\n').slice(0, 3).join(' ').trim();
  }
  if (!response.summary) {
    response.summary = `Analysis of ${candidateName}'s application for ${role}. ${responseText.substring(0, 150)}...`;
  }
  // Extract strengths
  const strengthsMatch = responseText.match(/strengths?:?\s*([\s\S]*?)(?:weaknesses?|skills?|red flags?|questions?|next step|score|$)/i);
  if (strengthsMatch) {
    response.strengths = extractListItems(strengthsMatch[1]).slice(0, 5);
  }
  // Extract weaknesses
  const weaknessesMatch = responseText.match(/weaknesses?|areas? (?:of|for) (?:concern|consideration|improvement):?\s*([\s\S]*?)(?:skills?|red flags?|questions?|next step|score|$)/i);
  if (weaknessesMatch) {
    response.weaknesses = extractListItems(weaknessesMatch[1]).slice(0, 3);
  }
  // Extract skills matched
  const skillsMatchedMatch = responseText.match(/skills? matched|relevant skills?:?\s*([\s\S]*?)(?:skills? missing|red flags?|questions?|next step|score|$)/i);
  if (skillsMatchedMatch) {
    response.skills_matched = extractListItems(skillsMatchedMatch[1]).slice(0, 8);
  }
  // Extract skills missing
  const skillsMissingMatch = responseText.match(/skills? missing|gaps?:?\s*([\s\S]*?)(?:red flags?|questions?|next step|score|$)/i);
  if (skillsMissingMatch) {
    response.skills_missing = extractListItems(skillsMissingMatch[1]).slice(0, 5);
  }
  // Extract red flags
  const redFlagsMatch = responseText.match(/red flags?|concerns?:?\s*([\s\S]*?)(?:questions?|next step|score|$)/i);
  if (redFlagsMatch) {
    response.red_flags = extractListItems(redFlagsMatch[1]).slice(0, 3);
  }
  // Extract questions
  const questionsMatch = responseText.match(/(?:suggested|interview) questions?:?\s*([\s\S]*?)(?:next step|score|$)/i);
  if (questionsMatch) {
    response.suggested_questions = extractListItems(questionsMatch[1]).slice(0, 5);
  }
  // Extract next step
  const nextStepMatch = responseText.match(/(?:recommended )?next step:?\s*([^\n]+)/i);
  if (nextStepMatch) {
    response.recommended_next_step = nextStepMatch[1].trim();
  }
  // Extract score
  const scoreMatch = responseText.match(/score:?\s*(\d+)/i);
  if (scoreMatch) {
    response.score = Math.min(100, Math.max(0, parseInt(scoreMatch[1])));
  }
  // Ensure minimum data
  if (response.strengths.length === 0) {
    response.strengths = [
      'Strong communication skills',
      'Relevant experience',
      'Technical capabilities'
    ];
  }
  if (response.suggested_questions.length === 0) {
    response.suggested_questions = [
      'Can you tell me about your most challenging project?',
      'How do you handle tight deadlines?',
      'What motivates you in your work?'
    ];
  }
  if (!response.recommended_next_step) {
    response.recommended_next_step = 'Schedule screening interview';
  }
  return response;
}
function extractListItems(text) {
  const items = [];
  const lines = text.split('\n');
  for (const line of lines) {
    const trimmed = line.trim();
    if (!trimmed) continue;
    // Match bullet points, numbers, or dashes
    const match = trimmed.match(/^(?:[•\-\*]|\d+\.)\s*(.+)/);
    if (match) {
      items.push(match[1].trim());
    } else if (trimmed.length > 3 && trimmed.length < 200 && !trimmed.includes(':')) {
      // Add standalone lines that look like list items
      items.push(trimmed);
    }
  }
  return items.filter((item) => item.length > 2);
}
// Health check endpoint
app.get("/make-server-ae8df9b0/health", (c) => {
  return c.json({
    status: "ok"
  });
});
// ========== AUTH ROUTES ==========
// Sign up
app.post("/make-server-ae8df9b0/auth/signup", async (c) => {
  try {
    const body = await c.req.json();
    const { email, password, full_name, role = 'Recruiter' } = body;
    if (!email || !password) {
      return c.json({
        error: 'Email and password are required'
      }, 400);
    }
    // Create user with Supabase Auth
    const { data, error } = await supabaseAdmin.auth.admin.createUser({
      email,
      password,
      email_confirm: true,
      user_metadata: {
        full_name,
        role
      }
    });
    if (error) {
      console.error('Error creating user during signup:', error);
      return c.json({
        error: error.message
      }, 400);
    }
    // Store user data in KV
    const userId = data.user.id;
    const userData = {
      id: userId,
      email,
      full_name,
      role,
      avatar_url: null,
      created_at: new Date().toISOString()
    };
    await kv.set(`user:${userId}`, userData);
    // Add to users list
    const users = await kv.get('users_list') || [];
    users.push(userId);
    await kv.set('users_list', users);
    await logActivity(userId, 'created', 'user', userId, {
      email,
      role
    });
    return c.json({
      user: userData
    });
  } catch (error) {
    console.error('Signup error:', error);
    return c.json({
      error: 'Signup failed'
    }, 500);
  }
});
// Get current user data
app.get("/make-server-ae8df9b0/auth/me", async (c) => {
  try {
    const { error, user } = await authenticateUser(c.req.raw);
    if (error || !user) {
      return c.json({
        error: error || 'Unauthorized'
      }, 401);
    }
    const userData = await kv.get(`user:${user.id}`);
    if (!userData) {
      return c.json({
        error: 'User data not found'
      }, 404);
    }
    return c.json({
      user: userData
    });
  } catch (error) {
    console.error('Get user error:', error);
    return c.json({
      error: 'Failed to get user data'
    }, 500);
  }
});
// Create user profile (for OAuth users)
app.post("/make-server-ae8df9b0/auth/create-profile", async (c) => {
  try {
    const { error, user } = await authenticateUser(c.req.raw);
    if (error || !user) {
      return c.json({
        error: error || 'Unauthorized'
      }, 401);
    }
    // Check if user already exists
    const existingUser = await kv.get(`user:${user.id}`);
    if (existingUser) {
      return c.json({
        user: existingUser
      });
    }
    const body = await c.req.json();
    const { email, full_name, role = 'Recruiter', avatar_url = null } = body;
    const userData = {
      id: user.id,
      email,
      full_name,
      role,
      avatar_url,
      created_at: new Date().toISOString()
    };
    await kv.set(`user:${user.id}`, userData);
    // Add to users list
    const users = await kv.get('users_list') || [];
    users.push(user.id);
    await kv.set('users_list', users);
    await logActivity(user.id, 'created', 'user', user.id, {
      email,
      role,
      method: 'oauth'
    });
    return c.json({
      user: userData
    });
  } catch (error) {
    console.error('Create profile error:', error);
    return c.json({
      error: 'Failed to create user profile'
    }, 500);
  }
});
// ========== STAFF ROUTES ==========
// Get all staff
app.get("/make-server-ae8df9b0/staff", async (c) => {
  try {
    const { error, user } = await authenticateUser(c.req.raw);
    if (error || !user) {
      return c.json({
        error: error || 'Unauthorized'
      }, 401);
    }
    const userIds = await kv.get('users_list') || [];
    const users = await kv.mget(userIds.map((id) => `user:${id}`));
    return c.json({
      staff: users.filter((u) => u !== null)
    });
  } catch (error) {
    console.error('Get staff error:', error);
    return c.json({
      error: 'Failed to get staff'
    }, 500);
  }
});
// Create staff member
app.post("/make-server-ae8df9b0/staff", async (c) => {
  try {
    const { error, user } = await authenticateUser(c.req.raw);
    if (error || !user) {
      return c.json({
        error: error || 'Unauthorized'
      }, 401);
    }
    const body = await c.req.json();
    const { email, full_name, role, password } = body;
    if (!email || !full_name || !role) {
      return c.json({
        error: 'Email, name, and role are required'
      }, 400);
    }
    // Create user with Supabase Auth
    const { data, error: authError } = await supabaseAdmin.auth.admin.createUser({
      email,
      password: password || crypto.randomUUID(),
      email_confirm: true,
      user_metadata: {
        full_name,
        role
      }
    });
    if (authError) {
      console.error('Error creating staff member:', authError);
      return c.json({
        error: authError.message
      }, 400);
    }
    const staffId = data.user.id;
    const staffData = {
      id: staffId,
      email,
      full_name,
      role,
      avatar_url: null,
      created_at: new Date().toISOString(),
      created_by: user.id
    };
    await kv.set(`user:${staffId}`, staffData);
    const users = await kv.get('users_list') || [];
    users.push(staffId);
    await kv.set('users_list', users);
    await logActivity(user.id, 'created', 'staff', staffId, {
      email,
      role
    });
    return c.json({
      staff: staffData
    });
  } catch (error) {
    console.error('Create staff error:', error);
    return c.json({
      error: 'Failed to create staff member'
    }, 500);
  }
});
// ========== CANDIDATE ROUTES ==========
// Get all candidates
app.get("/make-server-ae8df9b0/candidates", async (c) => {
  try {
    const { error, user } = await authenticateUser(c.req.raw);
    if (error || !user) {
      return c.json({
        error: error || 'Unauthorized'
      }, 401);
    }
    const candidateIds = await kv.get('candidates_list') || [];
    const candidates = await kv.mget(candidateIds.map((id) => `candidate:${id}`));
    return c.json({
      candidates: candidates.filter((c) => c !== null)
    });
  } catch (error) {
    console.error('Get candidates error:', error);
    return c.json({
      error: 'Failed to get candidates'
    }, 500);
  }
});
// Get single candidate
app.get("/make-server-ae8df9b0/candidates/:id", async (c) => {
  try {
    const { error, user } = await authenticateUser(c.req.raw);
    if (error || !user) {
      return c.json({
        error: error || 'Unauthorized'
      }, 401);
    }
    const candidateId = c.req.param('id');
    const candidate = await kv.get(`candidate:${candidateId}`);
    if (!candidate) {
      return c.json({
        error: 'Candidate not found'
      }, 404);
    }
    // Get CV if exists
    const cv = await kv.get(`cv:${candidateId}`);
    // Get interactions
    const interactionIds = await kv.get(`candidate_interactions:${candidateId}`) || [];
    const interactions = await kv.mget(interactionIds.map((id) => `interaction:${id}`));
    return c.json({
      candidate,
      cv: cv || null,
      interactions: interactions.filter((i) => i !== null)
    });
  } catch (error) {
    console.error('Get candidate error:', error);
    return c.json({
      error: 'Failed to get candidate'
    }, 500);
  }
});
// Create candidate
app.post("/make-server-ae8df9b0/candidates", async (c) => {
  try {
    const { error, user } = await authenticateUser(c.req.raw);
    if (error || !user) {
      return c.json({
        error: error || 'Unauthorized'
      }, 401);
    }
    const body = await c.req.json();
    const { name, email, phone, applied_role, source, notes, tags } = body;
    if (!name || !email || !applied_role) {
      return c.json({
        error: 'Name, email, and applied role are required'
      }, 400);
    }
    const candidateId = generateId();
    const candidate = {
      id: candidateId,
      name,
      email,
      phone: phone || null,
      applied_role,
      source: source || null,
      notes: notes || null,
      tags: tags || [],
      status: 'New',
      score: null,
      created_by: user.id,
      created_at: new Date().toISOString(),
      updated_at: new Date().toISOString()
    };
    await kv.set(`candidate:${candidateId}`, candidate);
    const candidates = await kv.get('candidates_list') || [];
    candidates.unshift(candidateId);
    await kv.set('candidates_list', candidates);
    await logActivity(user.id, 'created', 'candidate', candidateId, {
      name,
      applied_role
    });
    return c.json({
      candidate
    });
  } catch (error) {
    console.error('Create candidate error:', error);
    return c.json({
      error: 'Failed to create candidate'
    }, 500);
  }
});
// Update candidate
app.put("/make-server-ae8df9b0/candidates/:id", async (c) => {
  try {
    const { error, user } = await authenticateUser(c.req.raw);
    if (error || !user) {
      return c.json({
        error: error || 'Unauthorized'
      }, 401);
    }
    const candidateId = c.req.param('id');
    const candidate = await kv.get(`candidate:${candidateId}`);
    if (!candidate) {
      return c.json({
        error: 'Candidate not found'
      }, 404);
    }
    const updates = await c.req.json();
    const updatedCandidate = {
      ...candidate,
      ...updates,
      updated_at: new Date().toISOString()
    };
    await kv.set(`candidate:${candidateId}`, updatedCandidate);
    await logActivity(user.id, 'updated', 'candidate', candidateId, updates);
    return c.json({
      candidate: updatedCandidate
    });
  } catch (error) {
    console.error('Update candidate error:', error);
    return c.json({
      error: 'Failed to update candidate'
    }, 500);
  }
});
// ========== CV UPLOAD ROUTES ==========
// Upload CV
app.post("/make-server-ae8df9b0/candidates/:id/cv", async (c) => {
  try {
    const { error, user } = await authenticateUser(c.req.raw);
    if (error || !user) {
      return c.json({
        error: error || 'Unauthorized'
      }, 401);
    }
    const candidateId = c.req.param('id');
    const candidate = await kv.get(`candidate:${candidateId}`);
    if (!candidate) {
      return c.json({
        error: 'Candidate not found'
      }, 404);
    }
    const formData = await c.req.formData();
    const file = formData.get('file');
    if (!file) {
      return c.json({
        error: 'No file provided'
      }, 400);
    }
    // Upload to Supabase Storage
    const fileName = `${candidateId}/${Date.now()}_${file.name}`;
    const fileBuffer = await file.arrayBuffer();
    const { data: uploadData, error: uploadError } = await supabaseAdmin.storage.from(bucketName).upload(fileName, fileBuffer, {
      contentType: file.type,
      upsert: true
    });
    if (uploadError) {
      console.error('Error uploading CV file:', uploadError);
      return c.json({
        error: 'Failed to upload CV'
      }, 500);
    }
    // Generate signed URL (valid for 1 year)
    const { data: urlData } = await supabaseAdmin.storage.from(bucketName).createSignedUrl(fileName, 31536000);
    // Store CV metadata
    const cvData = {
      id: generateId(),
      candidate_id: candidateId,
      file_url: urlData?.signedUrl || '',
      file_name: file.name,
      file_size: file.size,
      file_type: file.type,
      storage_path: fileName,
      parsed_json: null,
      uploaded_at: new Date().toISOString(),
      uploaded_by: user.id
    };
    await kv.set(`cv:${candidateId}`, cvData);
    await logActivity(user.id, 'uploaded', 'cv', candidateId, {
      file_name: file.name
    });
    return c.json({
      cv: cvData
    });
  } catch (error) {
    console.error('Upload CV error:', error);
    return c.json({
      error: 'Failed to upload CV'
    }, 500);
  }
});
// Get CV with signed URL
app.get("/make-server-ae8df9b0/candidates/:id/cv", async (c) => {
  try {
    const { error, user } = await authenticateUser(c.req.raw);
    if (error || !user) {
      return c.json({
        error: error || 'Unauthorized'
      }, 401);
    }
    const candidateId = c.req.param('id');
    const cv = await kv.get(`cv:${candidateId}`);
    if (!cv) {
      return c.json({
        error: 'CV not found'
      }, 404);
    }
    // Refresh signed URL
    const { data: urlData } = await supabaseAdmin.storage.from(bucketName).createSignedUrl(cv.storage_path, 31536000);
    return c.json({
      cv: {
        ...cv,
        file_url: urlData?.signedUrl || cv.file_url
      }
    });
  } catch (error) {
    console.error('Get CV error:', error);
    return c.json({
      error: 'Failed to get CV'
    }, 500);
  }
});
// ========== AI INTERACTION ROUTES ==========
// Create AI interaction (chat message or template run)
app.post("/make-server-ae8df9b0/candidates/:id/interactions", async (c) => {
  try {
    const { error, user } = await authenticateUser(c.req.raw);
    if (error || !user) {
      return c.json({
        error: error || 'Unauthorized'
      }, 401);
    }
    const candidateId = c.req.param('id');
    const candidate = await kv.get(`candidate:${candidateId}`);
    if (!candidate) {
      return c.json({
        error: 'Candidate not found'
      }, 404);
    }
    const body = await c.req.json();
    const { message, template_id, model, context, conversationHistory } = body;
    if (!message && !template_id) {
      return c.json({
        error: 'Message or template_id is required'
      }, 400);
    }
    const selectedModel = model || getDefaultModel();
    let prompt = message;
    let templateData = null;
    // If using a template, load it
    if (template_id) {
      templateData = await kv.get(`template:${template_id}`);
      if (!templateData) {
        return c.json({
          error: 'Template not found'
        }, 404);
      }
      prompt = templateData.prompt_template;
    }
    // Get CV for context
    const cv = await kv.get(`cv:${candidateId}`);
    // Get previous interactions for context
    const interactionIds = await kv.get(`candidate_interactions:${candidateId}`) || [];
    const interactions = await kv.mget(interactionIds.slice(0, 3).map((id) => `interaction:${id}`));
    // Build AI context
    let systemContext = `You are an expert HR AI assistant analyzing candidate ${candidate.name} for the ${candidate.applied_role} position.\n\n`;
    systemContext += `Candidate Information:\n`;
    systemContext += `- Name: ${candidate.name}\n`;
    systemContext += `- Email: ${candidate.email}\n`;
    systemContext += `- Applied Role: ${candidate.applied_role}\n`;
    systemContext += `- Current Status: ${candidate.status}\n`;
    if (candidate.score) systemContext += `- Current Score: ${candidate.score}/100\n`;
    if (cv) {
      systemContext += `\n- CV File: ${cv.file_name}\n`;
      systemContext += `- Uploaded: ${new Date(cv.uploaded_at).toLocaleDateString()}\n`;
    }
    if (interactions && interactions.length > 0) {
      systemContext += `\nPrevious Analyses:\n`;
      interactions.forEach((int, idx) => {
        if (int && int.ai_response) {
          systemContext += `${idx + 1}. ${int.ai_response.summary || 'Previous analysis'}\n`;
        }
      });
    }
    systemContext += `\nTask: ${prompt}\n\n`;
    systemContext += `Please provide a comprehensive analysis in the following structure:\n`;
    systemContext += `- Summary (2-3 sentences)\n`;
    systemContext += `- Strengths (3-5 key strengths)\n`;
    systemContext += `- Weaknesses (2-3 areas of concern)\n`;
    systemContext += `- Skills Matched (specific skills relevant to the role)\n`;
    systemContext += `- Skills Missing (gaps that may need attention)\n`;
    systemContext += `- Red Flags (any concerns)\n`;
    systemContext += `- Suggested Interview Questions (3-5 targeted questions)\n`;
    systemContext += `- Recommended Next Step\n`;
    systemContext += `- Overall Score (0-100)\n`;
    let aiResponse;
    try {
      // Build messages for AI
      const messages = [
        {
          role: 'system',
          content: systemContext
        }
      ];
      if (conversationHistory && conversationHistory.length > 0) {
        conversationHistory.forEach((msg) => {
          messages.push({
            role: msg.role === 'user' ? 'user' : 'assistant',
            content: msg.content
          });
        });
      }
      messages.push({
        role: 'user',
        content: prompt
      });
      // Call AI
      const aiResponseText = await callAI({
        model: selectedModel,
        messages,
        temperature: 0.7,
        maxTokens: 1200
      });
      // Parse AI response into structured format
      aiResponse = parseAIResponse(aiResponseText, candidate.name, candidate.applied_role);
    } catch (aiError) {
      console.error('AI service error in interaction:', aiError);
      // Fall back to mock response
      aiResponse = {
        summary: `Analysis of ${candidate.name}'s application for ${candidate.applied_role}. Based on available data, the candidate shows potential. (Note: AI service temporarily unavailable)`,
        score: Math.floor(Math.random() * 30) + 70,
        strengths: [
          'Strong technical background',
          'Relevant industry experience',
          'Excellent communication skills'
        ],
        weaknesses: [
          'Some areas require further assessment'
        ],
        skills_matched: [
          'Problem-solving',
          'Team collaboration'
        ],
        skills_missing: [
          'Additional training may be beneficial'
        ],
        red_flags: [],
        suggested_questions: [
          'Can you tell me about your experience with team leadership?',
          'How do you approach problem-solving in complex projects?'
        ],
        recommended_next_step: 'Schedule screening interview'
      };
    }
    const interactionId = generateId();
    const interaction = {
      id: interactionId,
      candidate_id: candidateId,
      user_id: user.id,
      model: selectedModel,
      template_id: template_id || null,
      template_name: templateData?.name || null,
      input_prompt: prompt,
      ai_response: aiResponse,
      score: aiResponse.score,
      created_at: new Date().toISOString()
    };
    await kv.set(`interaction:${interactionId}`, interaction);
    // Add to candidate's interactions list
    const interactions = await kv.get(`candidate_interactions:${candidateId}`) || [];
    interactions.unshift(interactionId);
    await kv.set(`candidate_interactions:${candidateId}`, interactions);
    // Update candidate score if this is better
    if (!candidate.score || aiResponse.score > candidate.score) {
      await kv.set(`candidate:${candidateId}`, {
        ...candidate,
        score: aiResponse.score,
        updated_at: new Date().toISOString()
      });
    }
    await logActivity(user.id, 'created', 'interaction', interactionId, {
      candidate_id: candidateId,
      template_id
    });
    return c.json({
      interaction
    });
  } catch (error) {
    console.error('Create interaction error:', error);
    return c.json({
      error: 'Failed to create interaction'
    }, 500);
  }
});
// Get interactions for candidate
app.get("/make-server-ae8df9b0/candidates/:id/interactions", async (c) => {
  try {
    const { error, user } = await authenticateUser(c.req.raw);
    if (error || !user) {
      return c.json({
        error: error || 'Unauthorized'
      }, 401);
    }
    const candidateId = c.req.param('id');
    const interactionIds = await kv.get(`candidate_interactions:${candidateId}`) || [];
    const interactions = await kv.mget(interactionIds.map((id) => `interaction:${id}`));
    return c.json({
      interactions: interactions.filter((i) => i !== null)
    });
  } catch (error) {
    console.error('Get interactions error:', error);
    return c.json({
      error: 'Failed to get interactions'
    }, 500);
  }
});
// ========== TEMPLATE ROUTES ==========
// Get all templates
app.get("/make-server-ae8df9b0/templates", async (c) => {
  try {
    const { error, user } = await authenticateUser(c.req.raw);
    if (error || !user) {
      return c.json({
        error: error || 'Unauthorized'
      }, 401);
    }
    const templateIds = await kv.get('templates_list') || [];
    const templates = await kv.mget(templateIds.map((id) => `template:${id}`));
    return c.json({
      templates: templates.filter((t) => t !== null)
    });
  } catch (error) {
    console.error('Get templates error:', error);
    return c.json({
      error: 'Failed to get templates'
    }, 500);
  }
});
// Create template
app.post("/make-server-ae8df9b0/templates", async (c) => {
  try {
    const { error, user } = await authenticateUser(c.req.raw);
    if (error || !user) {
      return c.json({
        error: error || 'Unauthorized'
      }, 401);
    }
    const body = await c.req.json();
    const { name, description, model, prompt_template, parameters, auto_run } = body;
    if (!name || !prompt_template) {
      return c.json({
        error: 'Name and prompt template are required'
      }, 400);
    }
    const templateId = generateId();
    const template = {
      id: templateId,
      name,
      description: description || '',
      model: model || 'gpt-4',
      prompt_template,
      parameters: parameters || {
        temperature: 0.7
      },
      auto_run: auto_run || false,
      created_by: user.id,
      created_at: new Date().toISOString(),
      updated_at: new Date().toISOString()
    };
    await kv.set(`template:${templateId}`, template);
    const templates = await kv.get('templates_list') || [];
    templates.unshift(templateId);
    await kv.set('templates_list', templates);
    await logActivity(user.id, 'created', 'template', templateId, {
      name
    });
    return c.json({
      template
    });
  } catch (error) {
    console.error('Create template error:', error);
    return c.json({
      error: 'Failed to create template'
    }, 500);
  }
});
// Update template
app.put("/make-server-ae8df9b0/templates/:id", async (c) => {
  try {
    const { error, user } = await authenticateUser(c.req.raw);
    if (error || !user) {
      return c.json({
        error: error || 'Unauthorized'
      }, 401);
    }
    const templateId = c.req.param('id');
    const template = await kv.get(`template:${templateId}`);
    if (!template) {
      return c.json({
        error: 'Template not found'
      }, 404);
    }
    const updates = await c.req.json();
    const updatedTemplate = {
      ...template,
      ...updates,
      updated_at: new Date().toISOString()
    };
    await kv.set(`template:${templateId}`, updatedTemplate);
    await logActivity(user.id, 'updated', 'template', templateId, updates);
    return c.json({
      template: updatedTemplate
    });
  } catch (error) {
    console.error('Update template error:', error);
    return c.json({
      error: 'Failed to update template'
    }, 500);
  }
});
// Delete template
app.delete("/make-server-ae8df9b0/templates/:id", async (c) => {
  try {
    const { error, user } = await authenticateUser(c.req.raw);
    if (error || !user) {
      return c.json({
        error: error || 'Unauthorized'
      }, 401);
    }
    const templateId = c.req.param('id');
    const template = await kv.get(`template:${templateId}`);
    if (!template) {
      return c.json({
        error: 'Template not found'
      }, 404);
    }
    await kv.del(`template:${templateId}`);
    // Remove from list
    const templates = await kv.get('templates_list') || [];
    await kv.set('templates_list', templates.filter((id) => id !== templateId));
    await logActivity(user.id, 'deleted', 'template', templateId, {
      name: template.name
    });
    return c.json({
      success: true
    });
  } catch (error) {
    console.error('Delete template error:', error);
    return c.json({
      error: 'Failed to delete template'
    }, 500);
  }
});
// ========== ACTIVITY ROUTES ==========
// Get activity log
app.get("/make-server-ae8df9b0/activities", async (c) => {
  try {
    const { error, user } = await authenticateUser(c.req.raw);
    if (error || !user) {
      return c.json({
        error: error || 'Unauthorized'
      }, 401);
    }
    const activityIds = await kv.get('activities_list') || [];
    const limit = parseInt(c.req.query('limit') || '100');
    const limitedIds = activityIds.slice(0, limit);
    const activities = await kv.mget(limitedIds.map((id) => `activity:${id}`));
    return c.json({
      activities: activities.filter((a) => a !== null)
    });
  } catch (error) {
    console.error('Get activities error:', error);
    return c.json({
      error: 'Failed to get activities'
    }, 500);
  }
});
// ========== DASHBOARD STATS ==========
app.get("/make-server-ae8df9b0/dashboard/stats", async (c) => {
  try {
    const { error, user } = await authenticateUser(c.req.raw);
    if (error || !user) {
      return c.json({
        error: error || 'Unauthorized'
      }, 401);
    }
    const candidateIds = await kv.get('candidates_list') || [];
    const candidates = await kv.mget(candidateIds.map((id) => `candidate:${id}`));
    const validCandidates = candidates.filter((c) => c !== null);
    const stats = {
      total_candidates: validCandidates.length,
      active_candidates: validCandidates.filter((c) => [
        'New',
        'Screening',
        'Interview'
      ].includes(c.status)).length,
      avg_score: validCandidates.reduce((sum, c) => sum + (c.score || 0), 0) / (validCandidates.length || 1),
      by_status: validCandidates.reduce((acc, c) => {
        acc[c.status] = (acc[c.status] || 0) + 1;
        return acc;
      }, {})
    };
    return c.json({
      stats
    });
  } catch (error) {
    console.error('Get dashboard stats error:', error);
    return c.json({
      error: 'Failed to get dashboard stats'
    }, 500);
  }
});
// ========== AI MODEL ROUTES ==========
// Get available AI models
app.get("/make-server-ae8df9b0/ai/models", async (c) => {
  try {
    const { error, user } = await authenticateUser(c.req.raw);
    if (error || !user) {
      return c.json({
        error: error || 'Unauthorized'
      }, 401);
    }
    return c.json({
      models: AI_MODELS
    });
  } catch (error) {
    console.error('Get AI models error:', error);
    return c.json({
      error: 'Failed to get AI models'
    }, 500);
  }
});
// ========== AI CHAT ROUTES ==========
// Change Password endpoint
app.post("/make-server-ae8df9b0/auth/change-password", async (c) => {
  try {
    const { error, user } = await authenticateUser(c.req.raw);
    if (error || !user) {
      return c.json({
        error: error || 'Unauthorized'
      }, 401);
    }
    const body = await c.req.json();
    const { currentPassword, newPassword } = body;
    if (!currentPassword || !newPassword) {
      return c.json({
        error: 'Current and new password are required'
      }, 400);
    }
    // Verify current password by attempting to sign in
    const { error: signInError } = await supabase.auth.signInWithPassword({
      email: user.email,
      password: currentPassword
    });
    if (signInError) {
      return c.json({
        error: 'Current password is incorrect'
      }, 400);
    }
    // Update password
    const { error: updateError } = await supabaseAdmin.auth.admin.updateUserById(user.id, {
      password: newPassword
    });
    if (updateError) {
      console.error('Error changing password:', updateError);
      return c.json({
        error: 'Failed to change password'
      }, 500);
    }
    await logActivity(user.id, 'changed', 'password', user.id);
    return c.json({
      message: 'Password changed successfully'
    });
  } catch (error) {
    console.error('Change password error:', error);
    return c.json({
      error: 'Failed to change password'
    }, 500);
  }
});
// General AI Chat endpoint (not candidate-specific)
app.post("/make-server-ae8df9b0/ai-chat", async (c) => {
  try {
    const { error, user } = await authenticateUser(c.req.raw);
    if (error || !user) {
      return c.json({
        error: error || 'Unauthorized'
      }, 401);
    }
    const body = await c.req.json();
    const { message, conversationHistory, model } = body;
    if (!message) {
      return c.json({
        error: 'Message is required'
      }, 400);
    }
    const selectedModel = model || getDefaultModel();
    try {
      // Build messages array
      const messages = [
        {
          role: 'system',
          content: 'You are a helpful AI recruitment assistant. Provide professional, actionable advice for HR teams and recruiters.'
        }
      ];
      // Add conversation history
      if (conversationHistory && conversationHistory.length > 0) {
        conversationHistory.forEach((msg) => {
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
      return c.json({
        response: aiResponse,
        model: selectedModel
      });
    } catch (aiError) {
      console.error('AI service error:', aiError);
      return c.json({
        response: "I apologize, but I'm having trouble connecting to the AI service. Here's some general advice:\n\nFor recruitment best practices:\n• Define clear job requirements\n• Use objective assessment criteria\n• Conduct structured interviews\n• Check references thoroughly\n• Make data-driven decisions\n\nError: " + aiError.message
      });
    }
  } catch (error) {
    console.error('AI chat error:', error);
    return c.json({
      error: 'Failed to process AI chat'
    }, 500);
  }
});
// Candidate-specific AI Chat endpoint
app.post("/make-server-ae8df9b0/candidates/:candidateId/ai-chat", async (c) => {
  try {
    const { error, user } = await authenticateUser(c.req.raw);
    if (error || !user) {
      return c.json({
        error: error || 'Unauthorized'
      }, 401);
    }
    const candidateId = c.req.param('candidateId');
    const body = await c.req.json();
    const { message, conversationHistory, model } = body;
    if (!message) {
      return c.json({
        error: 'Message is required'
      }, 400);
    }
    const selectedModel = model || getDefaultModel();
    // Get candidate data
    const candidate = await kv.get(`candidate:${candidateId}`);
    if (!candidate) {
      return c.json({
        error: 'Candidate not found'
      }, 404);
    }
    // Get CV data if available
    const cv = await kv.get(`cv:${candidateId}`);
    // Get previous interactions
    const interactionIds = await kv.get(`candidate_interactions:${candidateId}`) || [];
    const interactions = await kv.mget(interactionIds.map((id) => `interaction:${id}`));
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
        interactions.slice(0, 3).forEach((int, idx) => {
          if (int && int.ai_response) {
            systemContext += `\nAnalysis ${idx + 1}:\n`;
            if (int.ai_response.summary) systemContext += `Summary: ${int.ai_response.summary}\n`;
            if (int.ai_response.skills_matched) systemContext += `Skills: ${int.ai_response.skills_matched.join(', ')}\n`;
          }
        });
      }
      // Build messages array
      const messages = [
        {
          role: 'system',
          content: systemContext
        }
      ];
      // Add conversation history
      if (conversationHistory && conversationHistory.length > 0) {
        conversationHistory.forEach((msg) => {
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
      return c.json({
        response: aiResponse,
        model: selectedModel
      });
    } catch (aiError) {
      console.error('AI service error:', aiError);
      return c.json({
        response: `Regarding ${candidate.name}:\n\nI'm having temporary connectivity issues. Here's what I can suggest based on their profile:\n\n• Review their application for ${candidate.applied_role}\n• Verify key skills and experience\n• Prepare targeted interview questions\n• Check references and background\n• Assess cultural fit\n\nError: ${aiError.message}`
      });
    }
  } catch (error) {
    console.error('Candidate AI chat error:', error);
    return c.json({
      error: 'Failed to process AI chat'
    }, 500);
  }
});
// Generate smart interview questions for a candidate
app.post("/make-server-ae8df9b0/candidates/:candidateId/generate-questions", async (c) => {
  try {
    const { error, user } = await authenticateUser(c.req.raw);
    if (error || !user) {
      return c.json({
        error: error || 'Unauthorized'
      }, 401);
    }
    const candidateId = c.req.param('candidateId');
    // Get candidate data
    const candidate = await kv.get(`candidate:${candidateId}`);
    if (!candidate) {
      return c.json({
        error: 'Candidate not found'
      }, 404);
    }
    // Get latest interaction for context
    const interactionIds = await kv.get(`candidate_interactions:${candidateId}`) || [];
    const latestInteraction = interactionIds.length > 0 ? await kv.get(`interaction:${interactionIds[0]}`) : null;
    // Generate questions based on role and available data
    const questions = {
      technical: [
        `Can you walk me through your experience with ${candidate.applied_role}?`,
        "What technical challenges have you faced in your previous roles?",
        "How do you stay current with industry trends and technologies?",
        "Describe a complex project you've worked on and your role in it."
      ],
      experience: [
        "Tell me about your career progression and key achievements.",
        "What motivated you to apply for this position?",
        "How do you handle competing priorities and deadlines?",
        "Describe a situation where you had to learn something new quickly."
      ],
      problemSolving: [
        "Tell me about a time you solved a difficult problem at work.",
        "How do you approach troubleshooting when things go wrong?",
        "Describe a situation where you had to make a decision with incomplete information.",
        "What's your process for analyzing and solving complex issues?"
      ],
      roleSpecific: [
        `What interests you most about the ${candidate.applied_role} role?`,
        "How would you contribute to our team in the first 90 days?",
        "What are your salary expectations for this position?",
        "Where do you see yourself in 3-5 years?"
      ]
    };
    // Add skill-specific questions if we have them from AI analysis
    if (latestInteraction && latestInteraction.ai_response && latestInteraction.ai_response.skills_matched) {
      const skills = latestInteraction.ai_response.skills_matched.slice(0, 3);
      skills.forEach((skill) => {
        questions.technical.push(`Can you provide specific examples of your ${skill} experience?`);
      });
    }
    await logActivity(user.id, 'generated', 'questions', candidateId);
    return c.json({
      questions
    });
  } catch (error) {
    console.error('Generate questions error:', error);
    return c.json({
      error: 'Failed to generate questions'
    }, 500);
  }
});
Deno.serve(app.fetch);
