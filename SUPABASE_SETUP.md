# Supabase Setup Guide for Pet Adoption Center

This guide will help you set up Supabase as your backend database for the Pet Adoption Center.

## Step 1: Create a Supabase Project

1. **Go to [Supabase](https://supabase.com)**
2. **Sign up** for a free account
3. **Create a new project**:
   - Choose a project name (e.g., "pet-adoption-center")
   - Set a database password (save this!)
   - Select a region close to you
   - Click "Create new project"

## Step 2: Get Your Project Credentials

1. **Go to Settings > API** in your Supabase dashboard
2. **Copy the following values**:
   - Project URL
   - Project API keys (anon/public key)

## Step 3: Set Up Environment Variables

1. **Copy the example environment file**:
   ```bash
   copy .env.example .env
   ```

2. **Edit the `.env` file** with your Supabase credentials:
   ```env
   SUPABASE_URL=https://your-project-ref.supabase.co
   SUPABASE_ANON_KEY=your-anon-key-here
   PORT=3000
   ```

## Step 4: Create Database Tables

1. **Go to SQL Editor** in your Supabase dashboard
2. **Copy and paste** the contents of `supabase-schema.sql`
3. **Run the SQL** to create all tables and policies

## Step 5: Configure Authentication

1. **Go to Authentication > Settings** in Supabase
2. **Enable Email authentication**
3. **Optional**: Configure email templates and SMTP settings

## Step 6: Update Package.json Scripts

Add a new script to use the Supabase server:

```json
{
  "scripts": {
    "start": "node server.js",
    "dev": "nodemon server.js",
    "dev:supabase": "nodemon server-supabase.js",
    "start:supabase": "node server-supabase.js"
  }
}
```

## Step 7: Run with Supabase

```bash
npm run dev:supabase
```

## Features Included

### Database Tables
- **profiles**: User profile information
- **pets**: Pet details and availability
- **adoptions**: Adoption requests and status
- **reviews**: User reviews and feedback

### Authentication
- **Supabase Auth**: Built-in user authentication
- **Row Level Security**: Secure data access policies
- **JWT Tokens**: Automatic token management

### API Endpoints
- `POST /api/signup` - User registration
- `POST /api/login` - User login
- `GET /api/pets` - Get all pets
- `POST /api/adopt` - Submit adoption request
- `GET /api/reviews` - Get all reviews
- `POST /api/reviews` - Add new review
- `GET /api/adoptions` - Get adoption requests

### Security Features
- **Row Level Security (RLS)**: Users can only access their own data
- **Authentication required**: Some endpoints require login
- **Data validation**: Input validation on all endpoints

## Advantages of Supabase

1. **Real-time**: Built-in real-time subscriptions
2. **Scalable**: PostgreSQL database that scales automatically
3. **Secure**: Built-in authentication and RLS
4. **Fast**: Optimized queries and caching
5. **Free tier**: Generous free tier for development

## Migration from SQLite

The new Supabase server (`server-supabase.js`) replaces the SQLite version with:
- PostgreSQL database instead of SQLite
- Supabase Auth instead of custom JWT
- Row Level Security for data protection
- UUID primary keys instead of integers
- Timestamps with timezone support

## Troubleshooting

### Common Issues:

1. **Connection Error**: Check your SUPABASE_URL and SUPABASE_ANON_KEY
2. **Auth Error**: Make sure email authentication is enabled in Supabase
3. **Permission Error**: Check Row Level Security policies
4. **Missing Tables**: Run the SQL schema in Supabase SQL Editor

### Environment Variables:
Make sure your `.env` file is in the root directory and not committed to git.

### Database Access:
You can view and manage your data directly in the Supabase dashboard under "Table Editor".

## Next Steps

1. Set up your Supabase project
2. Configure environment variables
3. Run the database schema
4. Test the application with `npm run dev:supabase`
5. Deploy to production with environment variables set
