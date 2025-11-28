# HireAI Authentication Guide

## Overview

HireAI now includes comprehensive authentication features including:

1. **Email/Password Sign-in & Sign-up**
2. **Google OAuth Authentication**
3. **Password Reset Functionality**
4. **Built-in Diagnostics Tool**

---

## Features

### 1. Email/Password Authentication

**Sign Up:**
- Navigate to the sign-up page
- Enter your full name, email, password (min 6 characters), and select a role
- Click "Sign Up"
- You'll be automatically signed in after registration

**Sign In:**
- Enter your registered email and password
- Click "Sign In"

### 2. Google OAuth Sign-In

**Important Setup Required:**
Before using Google OAuth, you MUST configure it in your Supabase project:

1. Go to https://supabase.com/docs/guides/auth/social-login/auth-google
2. Follow the complete setup guide to:
   - Create OAuth credentials in Google Cloud Console
   - Configure the callback URL in Supabase
   - Enable Google provider in Supabase Auth settings

**Usage:**
- Click "Continue with Google" on the sign-in or sign-up page
- You'll be redirected to Google to authorize
- After authorization, you'll be redirected back and automatically signed in
- First-time Google users will have a profile created automatically with default "Recruiter" role

### 3. Password Reset

**To Reset Your Password:**
1. On the sign-in page, click "Forgot password?"
2. Enter your email address
3. Click "Send Reset Link"
4. Check your email for the password reset link
5. Click the link in the email
6. Enter your new password (min 6 characters)
7. Confirm the password
8. Click "Reset Password"
9. You'll be redirected to the sign-in page

**Note:** Email sending requires Supabase to be configured with an email service. In development, check your Supabase dashboard for the reset link if emails aren't being sent.

---

## Troubleshooting

### Can't Sign In?

**Run the Diagnostics Tool:**
1. On the sign-in page, click "Having trouble signing in?"
2. Click "Run Diagnostics"
3. Review the test results to identify the issue

**Common Issues:**

1. **"Invalid login credentials"**
   - Double-check your email and password
   - Passwords are case-sensitive
   - Make sure you've created an account first

2. **"No users exist"**
   - You need to sign up first
   - Click "Need an account? Sign up"

3. **"Provider is not enabled" (Google OAuth)**
   - Google OAuth hasn't been configured yet
   - Follow the setup guide: https://supabase.com/docs/guides/auth/social-login/auth-google
   - This requires configuration in both Google Cloud Console and Supabase

4. **"Backend unreachable"**
   - Check your internet connection
   - Verify the Supabase project is running
   - Check the browser console for CORS errors

5. **"User data not found"**
   - Your auth record exists but user profile is missing
   - Try signing out and back in
   - Contact support if the issue persists

### Backend Issues

If the backend isn't working:
1. Check that the Supabase functions are deployed
2. Verify environment variables are set (SUPABASE_URL, SUPABASE_ANON_KEY, SUPABASE_SERVICE_ROLE_KEY)
3. Check the Supabase functions logs for errors

---

## Security Notes

- All passwords must be at least 6 characters
- Passwords are securely hashed by Supabase Auth
- OAuth tokens are managed by Supabase
- Session tokens are stored securely in browser storage
- The service role key is ONLY used server-side and never exposed to the frontend

---

## User Roles

When signing up, you can choose from:
- **Admin**: Full access to all features
- **Recruiter**: Can manage candidates and templates
- **Interviewer**: Can view candidates and conduct interviews

Note: Google OAuth users are assigned "Recruiter" role by default.

---

## API Endpoints

The following backend authentication endpoints are available:

- `POST /auth/signup` - Create new user account
- `GET /auth/me` - Get current user data
- `POST /auth/create-profile` - Create user profile (OAuth users)

All other endpoints require authentication via Bearer token in the Authorization header.

---

## Development Tips

1. **Testing**: Create a test account with a simple password for development
2. **Google OAuth**: Use a personal Google account for testing
3. **Password Reset**: In development, check Supabase dashboard for password reset links
4. **Diagnostics**: Use the built-in diagnostics tool to debug auth issues quickly

---

## Support

If you continue to have authentication issues:
1. Run the diagnostics tool and review all test results
2. Check the browser console for JavaScript errors
3. Check the Supabase function logs for backend errors
4. Verify all environment variables are correctly set
5. Ensure your Supabase project has Auth enabled

For Google OAuth specifically:
- Ensure your OAuth consent screen is configured
- Verify the redirect URI matches your Supabase settings
- Check that the Google provider is enabled in Supabase Auth settings
