require('dotenv').config();
const express = require('express');
const cors = require('cors');
const bodyParser = require('body-parser');
const path = require('path');
const supabase = require('./supabase-config');

const app = express();
const PORT = process.env.PORT || 3000;

// Middleware
app.use(cors());
app.use(bodyParser.json());
app.use(express.static('.'));
app.use('/images', express.static(path.join(__dirname, 'public/images')));

// Serve the main HTML file
app.get('/', (req, res) => {
  res.sendFile(path.join(__dirname, 'oreo.html'));
});

// User registration with Supabase Auth
app.post('/api/signup', async (req, res) => {
  const { name, email, phone, password } = req.body;

  if (!name || !email || !phone || !password) {
    return res.status(400).json({ error: 'All fields are required' });
  }

  try {
    // Sign up user with Supabase Auth
    const { data: authData, error: authError } = await supabase.auth.signUp({
      email,
      password,
    });

    if (authError) {
      return res.status(400).json({ error: authError.message });
    }

    // Create user profile
    if (authData.user) {
      const { error: profileError } = await supabase
        .from('profiles')
        .insert([
          {
            id: authData.user.id,
            name,
            phone,
          }
        ]);

      if (profileError) {
        console.error('Profile creation error:', profileError);
        // Continue anyway, as the user is created
      }
    }

    res.json({
      message: 'User created successfully',
      user: {
        id: authData.user?.id,
        email: authData.user?.email,
        name
      }
    });
  } catch (error) {
    console.error('Signup error:', error);
    res.status(500).json({ error: 'Server error' });
  }
});

// User login with Supabase Auth
app.post('/api/login', async (req, res) => {
  const { email, password } = req.body;

  if (!email || !password) {
    return res.status(400).json({ error: 'Email and password are required' });
  }

  try {
    // Sign in user with Supabase Auth
    const { data: authData, error: authError } = await supabase.auth.signInWithPassword({
      email,
      password,
    });

    if (authError) {
      return res.status(401).json({ error: authError.message });
    }

    // Get user profile
    const { data: profile, error: profileError } = await supabase
      .from('profiles')
      .select('*')
      .eq('id', authData.user.id)
      .single();

    if (profileError) {
      console.error('Profile fetch error:', profileError);
    }

    res.json({
      message: 'Login successful',
      token: authData.session?.access_token,
      user: {
        id: authData.user.id,
        email: authData.user.email,
        name: profile?.name || 'User',
        phone: profile?.phone || ''
      }
    });
  } catch (error) {
    console.error('Login error:', error);
    res.status(500).json({ error: 'Server error' });
  }
});

// Get all pets
app.get('/api/pets', async (req, res) => {
  try {
    const { data: pets, error } = await supabase
      .from('pets')
      .select('*')
      .order('created_at', { ascending: false });

    if (error) {
      return res.status(500).json({ error: error.message });
    }

    res.json(pets);
  } catch (error) {
    console.error('Get pets error:', error);
    res.status(500).json({ error: 'Server error' });
  }
});

// Submit adoption request
app.post('/api/adopt', async (req, res) => {
  const { petName, userName, userEmail, userPhone, reason } = req.body;
  const authHeader = req.headers.authorization;

  if (!petName || !userName || !userEmail || !userPhone || !reason) {
    return res.status(400).json({ error: 'All fields are required' });
  }

  try {
    let userId = null;

    // If user is authenticated, get their ID
    if (authHeader && authHeader.startsWith('Bearer ')) {
      const token = authHeader.substring(7);
      const { data: { user }, error: userError } = await supabase.auth.getUser(token);
      if (!userError && user) {
        userId = user.id;
      }
    }

    // Get pet info
    const { data: pet, error: petError } = await supabase
      .from('pets')
      .select('*')
      .eq('name', petName)
      .single();

    if (petError || !pet) {
      return res.status(404).json({ error: 'Pet not found' });
    }

    // Check if pet is already adopted
    if (pet.status === 'adopted') {
      return res.status(400).json({ error: 'Pet is already adopted' });
    }

    // Insert adoption request
    const { data: adoption, error: adoptionError } = await supabase
      .from('adoptions')
      .insert([
        {
          user_id: userId,
          pet_id: pet.id,
          pet_name: petName,
          user_name: userName,
          user_email: userEmail,
          user_phone: userPhone,
          reason: reason
        }
      ])
      .select()
      .single();

    if (adoptionError) {
      return res.status(500).json({ error: adoptionError.message });
    }

    // Update pet status to 'pending'
    const { error: updateError } = await supabase
      .from('pets')
      .update({ status: 'pending' })
      .eq('id', pet.id);

    if (updateError) {
      console.error('Error updating pet status:', updateError);
    }

    res.json({
      message: 'Adoption request submitted successfully',
      adoptionId: adoption.id
    });
  } catch (error) {
    console.error('Adoption request error:', error);
    res.status(500).json({ error: 'Server error' });
  }
});

// Get all reviews
app.get('/api/reviews', async (req, res) => {
  try {
    const { data: reviews, error } = await supabase
      .from('reviews')
      .select('*')
      .order('created_at', { ascending: false });

    if (error) {
      return res.status(500).json({ error: error.message });
    }

    res.json(reviews);
  } catch (error) {
    console.error('Get reviews error:', error);
    res.status(500).json({ error: 'Server error' });
  }
});

// Add a review
app.post('/api/reviews', async (req, res) => {
  const { reviewerName, reviewText } = req.body;
  const authHeader = req.headers.authorization;

  if (!reviewerName || !reviewText) {
    return res.status(400).json({ error: 'Name and review text are required' });
  }

  try {
    let userId = null;

    // If user is authenticated, get their ID
    if (authHeader && authHeader.startsWith('Bearer ')) {
      const token = authHeader.substring(7);
      const { data: { user }, error: userError } = await supabase.auth.getUser(token);
      if (!userError && user) {
        userId = user.id;
      }
    }

    const { data: review, error } = await supabase
      .from('reviews')
      .insert([
        {
          reviewer_name: reviewerName,
          review_text: reviewText,
          user_id: userId
        }
      ])
      .select()
      .single();

    if (error) {
      return res.status(500).json({ error: error.message });
    }

    res.json({
      message: 'Review added successfully',
      review: review
    });
  } catch (error) {
    console.error('Add review error:', error);
    res.status(500).json({ error: 'Server error' });
  }
});

// Get adoption requests (admin endpoint)
app.get('/api/adoptions', async (req, res) => {
  try {
    const { data: adoptions, error } = await supabase
      .from('adoptions')
      .select('*')
      .order('created_at', { ascending: false });

    if (error) {
      return res.status(500).json({ error: error.message });
    }

    res.json(adoptions);
  } catch (error) {
    console.error('Get adoptions error:', error);
    res.status(500).json({ error: 'Server error' });
  }
});

// Error handling middleware
app.use((err, req, res, next) => {
  console.error(err.stack);
  res.status(500).json({ error: 'Something went wrong!' });
});

// Start server
app.listen(PORT, () => {
  console.log(`🐾 Pet Adoption Server (Supabase) running on http://localhost:${PORT}`);
  console.log(`📁 Database: Supabase PostgreSQL`);
  console.log(`🔑 Make sure to set up your .env file with Supabase credentials`);
});

module.exports = app;
