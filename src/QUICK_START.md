# 🚀 Quick Start - Testing Authentication

## Immediate Testing Steps

### 1. **Test Email/Password Sign-Up** (✅ Works Immediately)

1. Load the app
2. Click "Need an account? Sign up"
3. Fill in the form:
   - Full Name: `Test User`
   - Email: `test@example.com`
   - Password: `password123`
   - Role: Select `Recruiter`
4. Click "Sign Up"
5. ✅ You should be automatically signed in and see the dashboard

### 2. **Test Email/Password Sign-In** (✅ Works Immediately)

1. Sign out if you're signed in
2. Enter the credentials you just created:
   - Email: `test@example.com`
   - Password: `password123`
3. Click "Sign In"
4. ✅ You should be signed in and see the dashboard

### 3. **Test Password Reset** (⚠️ Requires Email Config)

**If Email is NOT Configured:**
- You can still test the UI
- Password reset emails won't be sent
- Check Supabase Dashboard → Auth → Users → Click user → "Send Password Reset"

**If Email IS Configured:**
1. On sign-in page, click "Forgot password?"
2. Enter your email
3. Click "Send Reset Link"
4. Check your email for the reset link
5. Click the link
6. Enter new password (min 6 chars)
7. Confirm password
8. Click "Reset Password"
9. ✅ Redirected to sign-in with new password

### 4. **Test Google OAuth** (⚠️ Requires Setup)

**IMPORTANT**: Google OAuth will NOT work until configured!

**Setup Required:**
1. Go to https://supabase.com/docs/guides/auth/social-login/auth-google
2. Create OAuth credentials in Google Cloud Console
3. Add credentials to Supabase Dashboard
4. Enable Google provider in Supabase

**After Setup:**
1. On sign-in page, click "Continue with Google"
2. Select your Google account
3. Authorize the app
4. ✅ Redirected back and signed in automatically

**Before Setup:**
- Clicking "Continue with Google" will show an error
- Error message includes link to setup guide

### 5. **Test Diagnostics Tool** (✅ Works Immediately)

1. On sign-in page, click "Having trouble signing in?"
2. Click "Run Diagnostics"
3. Review test results:
   - **Supabase Connection**: Should be ✅ green (pass)
   - **Backend Health Check**: Should be ✅ green (pass)
   - **User Count**: Shows how many users exist
4. Expand "Show details" to see full response data

---

## 🐛 Common Issues & Solutions

### Issue: "Invalid login credentials"
**Solution**: 
- Make sure you've created an account first (sign up)
- Check password is correct (case-sensitive)
- Try password reset if forgotten

### Issue: "Provider is not enabled" (Google)
**Solution**: 
- Google OAuth hasn't been configured yet
- Follow setup guide: https://supabase.com/docs/guides/auth/social-login/auth-google
- Use email/password authentication instead

### Issue: "User data not found"
**Solution**:
- Your account exists but profile is missing
- Sign out and sign back in
- Should auto-create profile on next login

### Issue: "Backend unreachable"
**Solution**:
- Check internet connection
- Verify Supabase project is running
- Check browser console for errors
- Run diagnostics tool for details

### Issue: Password reset email not received
**Solution**:
- Check spam folder
- Verify email service is configured in Supabase
- Check Supabase Dashboard → Auth → Email Templates
- Use Supabase Dashboard to manually reset password

---

## 🎯 Quick Commands

### Create a Test Account:
```
Full Name: Test Recruiter
Email: recruiter@test.com
Password: test123
Role: Recruiter
```

### Create an Admin Account:
```
Full Name: Admin User
Email: admin@test.com
Password: admin123
Role: Admin
```

### Create an Interviewer Account:
```
Full Name: Interview User
Email: interviewer@test.com
Password: interview123
Role: Interviewer
```

---

## ✅ What Works Right Now (No Setup Needed)

- ✅ Email/password sign-up
- ✅ Email/password sign-in
- ✅ Sign out
- ✅ Session management
- ✅ User roles
- ✅ Diagnostics tool
- ✅ Password reset UI (emails need config)
- ✅ Google OAuth UI (provider needs config)

---

## ⏳ What Needs Setup

### For Password Reset Emails:
1. Go to Supabase Dashboard
2. Navigate to Authentication → Email Templates
3. Configure email provider (SMTP or Supabase default)
4. Test password reset flow

### For Google OAuth:
1. Follow: https://supabase.com/docs/guides/auth/social-login/auth-google
2. Create Google OAuth credentials
3. Add to Supabase project
4. Enable Google provider
5. Test Google sign-in

---

## 🔍 Verification Checklist

After testing, verify:
- [ ] Can create new account with email/password
- [ ] Can sign in with created account
- [ ] Can sign out successfully
- [ ] Can see user information in dashboard
- [ ] Diagnostics tool shows all green checks
- [ ] Password reset dialog opens and works
- [ ] Google button is visible (even if not configured)
- [ ] Error messages are helpful and clear
- [ ] Loading states show during authentication
- [ ] Session persists on page reload

---

## 📞 Need Help?

1. **Run Diagnostics First**: Click "Having trouble signing in?" → "Run Diagnostics"
2. **Check Documentation**: Read AUTH_GUIDE.md for detailed info
3. **Check Browser Console**: Press F12, look for errors
4. **Check Supabase Logs**: Dashboard → Logs → Edge Functions
5. **Review Error Messages**: Most include helpful hints

---

## 🎉 You're All Set!

The authentication system is ready to use. Start by creating a test account and exploring the features!

**Next Steps:**
1. Create a test account
2. Sign in and explore the dashboard
3. Try the diagnostics tool
4. Configure Google OAuth (optional)
5. Configure email service (optional)
6. Create accounts for your team
