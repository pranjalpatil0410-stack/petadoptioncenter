# Pet Adoption Center - Full Stack Application

A complete pet adoption website with frontend and backend integration.

## Features

### Frontend
- **Responsive Design**: Modern, mobile-friendly interface
- **User Authentication**: Login and signup functionality
- **Pet Gallery**: Browse available pets with detailed information
- **Adoption System**: Submit adoption requests for pets
- **Reviews System**: Leave and view reviews from other users
- **Real-time Updates**: Pet status updates when adoption requests are submitted

### Backend
- **Express.js Server**: RESTful API endpoints
- **SQLite Database**: Persistent data storage
- **User Management**: Secure user registration and authentication with JWT
- **Pet Management**: CRUD operations for pets
- **Adoption Tracking**: Manage adoption requests and status
- **Review System**: Store and retrieve user reviews

## Getting Started

### Prerequisites
- Node.js (v14 or higher)
- npm (comes with Node.js)

### Installation

1. **Install Dependencies**
   ```bash
   npm install
   ```

2. **Start the Server**
   ```bash
   npm run dev
   ```
   Or for production:
   ```bash
   npm start
   ```

3. **Access the Application**
   Open your browser and go to: `http://localhost:3000`

## API Endpoints

### Authentication
- `POST /api/signup` - Create new user account
- `POST /api/login` - User login

### Pets
- `GET /api/pets` - Get all pets
- `POST /api/adopt` - Submit adoption request

### Reviews
- `GET /api/reviews` - Get all reviews
- `POST /api/reviews` - Add new review

### Admin
- `GET /api/adoptions` - Get all adoption requests

## Database Schema

The application uses SQLite with the following tables:
- **users**: User account information
- **pets**: Pet details and availability status
- **adoptions**: Adoption requests and status
- **reviews**: User reviews and feedback

## File Structure

```
pet-adoption-center/
├── server.js          # Express server and API routes
├── oreo.html          # Frontend HTML with integrated JavaScript
├── package.json       # Node.js dependencies and scripts
├── pet_adoption.db    # SQLite database (created automatically)
└── README.md          # This file
```

## Usage

1. **Sign Up/Login**: Create an account or login with existing credentials
2. **Browse Pets**: View available pets in the gallery
3. **Adopt a Pet**: Click "Adopt Me" and fill out the adoption form
4. **Leave Reviews**: Share your experience in the reviews section
5. **Track Status**: Pet status updates to "Adoption in Process" after request submission

## Technologies Used

### Frontend
- HTML5, CSS3, JavaScript (ES6+)
- Fetch API for HTTP requests
- Local Storage for session management

### Backend
- Node.js with Express.js
- SQLite3 for database
- bcryptjs for password hashing
- jsonwebtoken for authentication
- CORS for cross-origin requests

## Security Features

- Password hashing with bcrypt
- JWT token-based authentication
- Input validation and sanitization
- SQL injection prevention with parameterized queries

## Development

To run in development mode with auto-reload:
```bash
npm run dev
```

This uses nodemon to automatically restart the server when files change.

## Contributing

1. Fork the repository
2. Create a feature branch
3. Make your changes
4. Test thoroughly
5. Submit a pull request

## License

This project is licensed under the MIT License.
