const express = require('express');
const cors = require('cors');
const bodyParser = require('body-parser');
const sqlite3 = require('sqlite3').verbose();
const bcrypt = require('bcryptjs');
const jwt = require('jsonwebtoken');
const path = require('path');
const multer = require('multer');
const fs = require('fs');

const app = express();
const PORT = process.env.PORT || 3000;
const JWT_SECRET = 'your-secret-key-change-in-production';

// Middleware
app.use(cors());
app.use(bodyParser.json());
app.use(express.static('.'));
app.use('/images', express.static(path.join(__dirname, 'public/images')));

// Create uploads directory if it doesn't exist
const uploadsDir = path.join(__dirname, 'public/images/uploads');
if (!fs.existsSync(uploadsDir)) {
  fs.mkdirSync(uploadsDir, { recursive: true });
}

// Configure multer for file uploads
const storage = multer.diskStorage({
  destination: function (req, file, cb) {
    cb(null, uploadsDir);
  },
  filename: function (req, file, cb) {
    // Generate unique filename with timestamp
    const uniqueSuffix = Date.now() + '-' + Math.round(Math.random() * 1E9);
    const extension = path.extname(file.originalname);
    cb(null, file.fieldname + '-' + uniqueSuffix + extension);
  }
});

const upload = multer({ 
  storage: storage,
  limits: {
    fileSize: 5 * 1024 * 1024 // 5MB limit
  },
  fileFilter: function (req, file, cb) {
    // Check file type
    if (file.mimetype.startsWith('image/')) {
      cb(null, true);
    } else {
      cb(new Error('Only image files are allowed!'), false);
    }
  }
});

// Initialize SQLite database
const db = new sqlite3.Database('./pet_adoption.db');

// Create tables
db.serialize(() => {
  // Users table
  db.run(`CREATE TABLE IF NOT EXISTS users (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    name TEXT NOT NULL,
    email TEXT UNIQUE NOT NULL,
    phone TEXT NOT NULL,
    password TEXT NOT NULL,
    created_at DATETIME DEFAULT CURRENT_TIMESTAMP
  )`);

  // Pets table
  db.run(`CREATE TABLE IF NOT EXISTS pets (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    name TEXT NOT NULL,
    breed TEXT NOT NULL,
    age TEXT NOT NULL,
    location TEXT NOT NULL,
    image_url TEXT,
    status TEXT DEFAULT 'available',
    created_at DATETIME DEFAULT CURRENT_TIMESTAMP
  )`);

  // Adoptions table
  db.run(`CREATE TABLE IF NOT EXISTS adoptions (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    user_id INTEGER,
    pet_id INTEGER,
    pet_name TEXT NOT NULL,
    user_name TEXT NOT NULL,
    user_email TEXT NOT NULL,
    user_phone TEXT NOT NULL,
    reason TEXT,
    status TEXT DEFAULT 'pending',
    created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
    FOREIGN KEY (user_id) REFERENCES users (id),
    FOREIGN KEY (pet_id) REFERENCES pets (id)
  )`);

  // Reviews table
  db.run(`CREATE TABLE IF NOT EXISTS reviews (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    reviewer_name TEXT NOT NULL,
    review_text TEXT NOT NULL,
    created_at DATETIME DEFAULT CURRENT_TIMESTAMP
  )`);

  // Insert sample pets
  db.run(`INSERT OR IGNORE INTO pets (id, name, breed, age, location, image_url) VALUES 
    (1, 'Milo', 'Boxer', '3 Years', 'Mumbai', '/images/Milo.svg'),
    (2, 'Teesha', 'Indie Cat', '11 Months', 'Delhi', '/images/Teesha.svg'),
    (3, 'Simba', 'Tabby Cat', '1 Year', 'Bangalore', '/images/Simba.svg'),
    (4, 'Snowy', 'Domestic Cat', '6 Months', 'Pune', '/images/Snowy.svg')`);

  // Insert sample review
  db.run(`INSERT OR IGNORE INTO reviews (id, reviewer_name, review_text) VALUES 
    (1, 'Anjali, Mumbai', 'I adopted Milo and he''s amazing!')`);
});

// Middleware to verify JWT token
const verifyToken = (req, res, next) => {
  const token = req.headers['authorization'];
  if (!token) {
    return res.status(401).json({ error: 'No token provided' });
  }

  jwt.verify(token.replace('Bearer ', ''), JWT_SECRET, (err, decoded) => {
    if (err) {
      return res.status(401).json({ error: 'Invalid token' });
    }
    req.userId = decoded.id;
    next();
  });
};

// Routes

// Serve the main HTML file
app.get('/', (req, res) => {
  res.sendFile(path.join(__dirname, 'oreo.html'));
});

// User registration
app.post('/api/signup', async (req, res) => {
  const { name, email, phone, password } = req.body;

  if (!name || !email || !phone || !password) {
    return res.status(400).json({ error: 'All fields are required' });
  }

  try {
    const hashedPassword = await bcrypt.hash(password, 10);
    
    db.run(
      'INSERT INTO users (name, email, phone, password) VALUES (?, ?, ?, ?)',
      [name, email, phone, hashedPassword],
      function(err) {
        if (err) {
          if (err.message.includes('UNIQUE constraint failed')) {
            return res.status(400).json({ error: 'Email already exists' });
          }
          return res.status(500).json({ error: 'Database error' });
        }
        
        const token = jwt.sign({ id: this.lastID, email }, JWT_SECRET, { expiresIn: '24h' });
        res.json({ 
          message: 'User created successfully', 
          token,
          user: { id: this.lastID, name, email, phone }
        });
      }
    );
  } catch (error) {
    res.status(500).json({ error: 'Server error' });
  }
});

// User login
app.post('/api/login', (req, res) => {
  const { email, phone, password } = req.body;

  if (!email || !password) {
    return res.status(400).json({ error: 'Email and password are required' });
  }

  // Check for admin login first
  if (email === 'petadoptioncenter04@gmail.com' && password === 'pp04102005') {
    const token = jwt.sign({ id: 'admin', email: email, role: 'admin' }, JWT_SECRET, { expiresIn: '24h' });
    return res.json({ 
      message: 'Admin login successful', 
      token,
      user: { id: 'admin', name: 'Administrator', email: email, phone: '', role: 'admin' }
    });
  }

  // Regular user login - require phone number
  if (!phone) {
    return res.status(400).json({ error: 'Phone number is required for user accounts' });
  }

  db.get(
    'SELECT * FROM users WHERE email = ? AND phone = ?',
    [email, phone],
    async (err, user) => {
      if (err) {
        return res.status(500).json({ error: 'Database error' });
      }

      if (!user) {
        return res.status(401).json({ error: 'Invalid credentials' });
      }

      try {
        const validPassword = await bcrypt.compare(password, user.password);
        if (!validPassword) {
          return res.status(401).json({ error: 'Invalid credentials' });
        }

        const token = jwt.sign({ id: user.id, email: user.email }, JWT_SECRET, { expiresIn: '24h' });
        res.json({ 
          message: 'Login successful', 
          token,
          user: { id: user.id, name: user.name, email: user.email, phone: user.phone }
        });
      } catch (error) {
        res.status(500).json({ error: 'Server error' });
      }
    }
  );
});

// Get all pets
app.get('/api/pets', (req, res) => {
  db.all('SELECT * FROM pets ORDER BY created_at DESC', (err, pets) => {
    if (err) {
      return res.status(500).json({ error: 'Database error' });
    }
    res.json(pets);
  });
});

// Submit adoption request
app.post('/api/adopt', (req, res) => {
  const { petName, userName, userEmail, userPhone, reason } = req.body;

  if (!petName || !userName || !userEmail || !userPhone || !reason) {
    return res.status(400).json({ error: 'All fields are required' });
  }

  // Get pet info
  db.get('SELECT * FROM pets WHERE name = ?', [petName], (err, pet) => {
    if (err) {
      return res.status(500).json({ error: 'Database error' });
    }

    if (!pet) {
      return res.status(404).json({ error: 'Pet not found' });
    }

    // Check if pet is already adopted
    if (pet.status === 'adopted') {
      return res.status(400).json({ error: 'Pet is already adopted' });
    }

    // Insert adoption request
    db.run(
      'INSERT INTO adoptions (pet_id, pet_name, user_name, user_email, user_phone, reason) VALUES (?, ?, ?, ?, ?, ?)',
      [pet.id, petName, userName, userEmail, userPhone, reason],
      function(err) {
        if (err) {
          return res.status(500).json({ error: 'Database error' });
        }

        // Update pet status to 'pending'
        db.run('UPDATE pets SET status = ? WHERE id = ?', ['pending', pet.id], (err) => {
          if (err) {
            console.error('Error updating pet status:', err);
          }
        });

        res.json({ 
          message: 'Adoption request submitted successfully',
          adoptionId: this.lastID
        });
      }
    );
  });
});

// Get all reviews
app.get('/api/reviews', (req, res) => {
  db.all('SELECT * FROM reviews ORDER BY created_at DESC', (err, reviews) => {
    if (err) {
      return res.status(500).json({ error: 'Database error' });
    }
    res.json(reviews);
  });
});

// Add a review
app.post('/api/reviews', (req, res) => {
  const { reviewerName, reviewText } = req.body;

  if (!reviewerName || !reviewText) {
    return res.status(400).json({ error: 'Name and review text are required' });
  }

  db.run(
    'INSERT INTO reviews (reviewer_name, review_text) VALUES (?, ?)',
    [reviewerName, reviewText],
    function(err) {
      if (err) {
        return res.status(500).json({ error: 'Database error' });
      }

      res.json({ 
        message: 'Review added successfully',
        review: {
          id: this.lastID,
          reviewer_name: reviewerName,
          review_text: reviewText,
          created_at: new Date().toISOString()
        }
      });
    }
  );
});

// Get adoption requests (admin endpoint)
app.get('/api/adoptions', (req, res) => {
  db.all('SELECT * FROM adoptions ORDER BY created_at DESC', (err, adoptions) => {
    if (err) {
      return res.status(500).json({ error: 'Database error' });
    }
    res.json(adoptions);
  });
});

// Admin routes
// Serve admin panel
app.get('/admin', (req, res) => {
  res.sendFile(path.join(__dirname, 'admin.html'));
});

// File upload endpoint
app.post('/api/admin/upload', upload.single('petImage'), (req, res) => {
  try {
    if (!req.file) {
      return res.status(400).json({ error: 'No file uploaded' });
    }

    const imageUrl = `/images/uploads/${req.file.filename}`;
    res.json({ 
      message: 'File uploaded successfully',
      imageUrl: imageUrl,
      filename: req.file.filename
    });
  } catch (error) {
    console.error('Upload error:', error);
    res.status(500).json({ error: 'Upload failed' });
  }
});

// Admin - Get all pets
app.get('/api/admin/pets', (req, res) => {
  db.all('SELECT * FROM pets ORDER BY created_at DESC', (err, pets) => {
    if (err) {
      return res.status(500).json({ error: 'Database error' });
    }
    res.json(pets);
  });
});

// Admin - Add new pet
app.post('/api/admin/pets', (req, res) => {
  const { name, breed, age, location, image_url, status } = req.body;

  if (!name || !breed || !age || !location) {
    return res.status(400).json({ error: 'Name, breed, age, and location are required' });
  }

  db.run(
    'INSERT INTO pets (name, breed, age, location, image_url, status) VALUES (?, ?, ?, ?, ?, ?)',
    [name, breed, age, location, image_url || `/images/${name}.svg`, status || 'available'],
    function(err) {
      if (err) {
        return res.status(500).json({ error: 'Database error' });
      }
      res.json({ 
        message: 'Pet added successfully',
        petId: this.lastID
      });
    }
  );
});

// Admin - Update pet
app.put('/api/admin/pets/:id', (req, res) => {
  const { id } = req.params;
  const { name, breed, age, location, image_url, status } = req.body;

  db.run(
    'UPDATE pets SET name = ?, breed = ?, age = ?, location = ?, image_url = ?, status = ? WHERE id = ?',
    [name, breed, age, location, image_url, status, id],
    function(err) {
      if (err) {
        return res.status(500).json({ error: 'Database error' });
      }
      if (this.changes === 0) {
        return res.status(404).json({ error: 'Pet not found' });
      }
      res.json({ message: 'Pet updated successfully' });
    }
  );
});

// Admin - Delete pet
app.delete('/api/admin/pets/:id', (req, res) => {
  const { id } = req.params;

  db.run('DELETE FROM pets WHERE id = ?', [id], function(err) {
    if (err) {
      return res.status(500).json({ error: 'Database error' });
    }
    if (this.changes === 0) {
      return res.status(404).json({ error: 'Pet not found' });
    }
    res.json({ message: 'Pet deleted successfully' });
  });
});

// Admin - Get all adoptions
app.get('/api/admin/adoptions', (req, res) => {
  db.all('SELECT * FROM adoptions ORDER BY created_at DESC', (err, adoptions) => {
    if (err) {
      return res.status(500).json({ error: 'Database error' });
    }
    res.json(adoptions);
  });
});

// Admin - Approve adoption
app.put('/api/admin/adoptions/:id/approve', (req, res) => {
  const { id } = req.params;

  db.run('UPDATE adoptions SET status = ? WHERE id = ?', ['approved', id], function(err) {
    if (err) {
      return res.status(500).json({ error: 'Database error' });
    }
    if (this.changes === 0) {
      return res.status(404).json({ error: 'Adoption request not found' });
    }

    // Also update the pet status to adopted
    db.get('SELECT pet_name FROM adoptions WHERE id = ?', [id], (err, adoption) => {
      if (!err && adoption) {
        db.run('UPDATE pets SET status = ? WHERE name = ?', ['adopted', adoption.pet_name], (err) => {
          if (err) console.error('Error updating pet status:', err);
        });
      }
    });

    res.json({ message: 'Adoption approved successfully' });
  });
});

// Admin - Reject adoption
app.put('/api/admin/adoptions/:id/reject', (req, res) => {
  const { id } = req.params;

  db.run('UPDATE adoptions SET status = ? WHERE id = ?', ['rejected', id], function(err) {
    if (err) {
      return res.status(500).json({ error: 'Database error' });
    }
    if (this.changes === 0) {
      return res.status(404).json({ error: 'Adoption request not found' });
    }

    // Reset pet status to available
    db.get('SELECT pet_name FROM adoptions WHERE id = ?', [id], (err, adoption) => {
      if (!err && adoption) {
        db.run('UPDATE pets SET status = ? WHERE name = ?', ['available', adoption.pet_name], (err) => {
          if (err) console.error('Error updating pet status:', err);
        });
      }
    });

    res.json({ message: 'Adoption rejected successfully' });
  });
});

// Admin - Get all reviews
app.get('/api/admin/reviews', (req, res) => {
  db.all('SELECT * FROM reviews ORDER BY created_at DESC', (err, reviews) => {
    if (err) {
      return res.status(500).json({ error: 'Database error' });
    }
    res.json(reviews);
  });
});

// Admin - Delete review
app.delete('/api/admin/reviews/:id', (req, res) => {
  const { id } = req.params;

  db.run('DELETE FROM reviews WHERE id = ?', [id], function(err) {
    if (err) {
      return res.status(500).json({ error: 'Database error' });
    }
    if (this.changes === 0) {
      return res.status(404).json({ error: 'Review not found' });
    }
    res.json({ message: 'Review deleted successfully' });
  });
});

// Error handling middleware
app.use((err, req, res, next) => {
  console.error(err.stack);
  res.status(500).json({ error: 'Something went wrong!' });
});

// Start server
app.listen(PORT, () => {
  console.log(`🐾 Pet Adoption Server running on http://localhost:${PORT}`);
  console.log(`📁 Database: pet_adoption.db`);
});

module.exports = app;
