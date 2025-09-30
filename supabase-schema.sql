-- Pet Adoption Center Database Schema for Supabase
-- Run this in your Supabase SQL editor

-- Enable Row Level Security
-- CREATE EXTENSION IF NOT EXISTS "uuid-ossp";

-- Users table (Supabase Auth will handle user authentication)
-- We'll create a profiles table to store additional user info
CREATE TABLE IF NOT EXISTS profiles (
  id UUID REFERENCES auth.users(id) PRIMARY KEY,
  name TEXT NOT NULL,
  phone TEXT,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
  updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- Pets table
CREATE TABLE IF NOT EXISTS pets (
  id UUID DEFAULT uuid_generate_v4() PRIMARY KEY,
  name TEXT NOT NULL,
  breed TEXT NOT NULL,
  age TEXT NOT NULL,
  location TEXT NOT NULL,
  image_url TEXT,
  status TEXT DEFAULT 'available' CHECK (status IN ('available', 'pending', 'adopted')),
  created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
  updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- Adoptions table
CREATE TABLE IF NOT EXISTS adoptions (
  id UUID DEFAULT uuid_generate_v4() PRIMARY KEY,
  user_id UUID REFERENCES auth.users(id),
  pet_id UUID REFERENCES pets(id),
  pet_name TEXT NOT NULL,
  user_name TEXT NOT NULL,
  user_email TEXT NOT NULL,
  user_phone TEXT NOT NULL,
  reason TEXT,
  status TEXT DEFAULT 'pending' CHECK (status IN ('pending', 'approved', 'rejected')),
  created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
  updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- Reviews table
CREATE TABLE IF NOT EXISTS reviews (
  id UUID DEFAULT uuid_generate_v4() PRIMARY KEY,
  reviewer_name TEXT NOT NULL,
  review_text TEXT NOT NULL,
  user_id UUID REFERENCES auth.users(id),
  created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- Insert sample pets
INSERT INTO pets (name, breed, age, location, image_url) VALUES 
  ('Milo', 'Boxer', '3 Years', 'Mumbai', '/images/Milo.svg'),
  ('Teesha', 'Indie Cat', '11 Months', 'Delhi', '/images/Teesha.svg'),
  ('Simba', 'Tabby Cat', '1 Year', 'Bangalore', '/images/Simba.svg'),
  ('Snowy', 'Domestic Cat', '6 Months', 'Pune', '/images/Snowy.svg')
ON CONFLICT (id) DO NOTHING;

-- Insert sample review
INSERT INTO reviews (reviewer_name, review_text) VALUES 
  ('Anjali, Mumbai', 'I adopted Milo and he''s amazing!')
ON CONFLICT (id) DO NOTHING;

-- Row Level Security Policies

-- Profiles policies
ALTER TABLE profiles ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Users can view their own profile" ON profiles
  FOR SELECT USING (auth.uid() = id);

CREATE POLICY "Users can update their own profile" ON profiles
  FOR UPDATE USING (auth.uid() = id);

CREATE POLICY "Users can insert their own profile" ON profiles
  FOR INSERT WITH CHECK (auth.uid() = id);

-- Pets policies (public read, admin write)
ALTER TABLE pets ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Anyone can view pets" ON pets
  FOR SELECT USING (true);

-- Adoptions policies
ALTER TABLE adoptions ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Users can view their own adoptions" ON adoptions
  FOR SELECT USING (auth.uid() = user_id);

CREATE POLICY "Users can create adoptions" ON adoptions
  FOR INSERT WITH CHECK (auth.uid() = user_id);

-- Reviews policies
ALTER TABLE reviews ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Anyone can view reviews" ON reviews
  FOR SELECT USING (true);

CREATE POLICY "Authenticated users can create reviews" ON reviews
  FOR INSERT WITH CHECK (auth.role() = 'authenticated');

-- Create updated_at trigger function
CREATE OR REPLACE FUNCTION update_updated_at_column()
RETURNS TRIGGER AS $$
BEGIN
    NEW.updated_at = NOW();
    RETURN NEW;
END;
$$ language 'plpgsql';

-- Add updated_at triggers
CREATE TRIGGER update_profiles_updated_at BEFORE UPDATE ON profiles
    FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();

CREATE TRIGGER update_pets_updated_at BEFORE UPDATE ON pets
    FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();

CREATE TRIGGER update_adoptions_updated_at BEFORE UPDATE ON adoptions
    FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();
