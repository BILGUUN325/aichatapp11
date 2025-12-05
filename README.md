# 🤖 AI Chat App with User Authentication

A modern, full-stack AI chat application built with Next.js 15, featuring user authentication, character-based conversations, and real-time messaging. Users can create accounts, chat with AI characters, and manage their conversations with complete data isolation.

## ✨ Features

### 🔐 **Authentication & Security**
- User registration and login with NextAuth.js
- Secure session management with JWT tokens
- Password hashing with bcryptjs
- Complete user data isolation (users only see their own characters and messages)

### 💬 **AI Chat Interface**
- Interactive chat with AI characters
- Real-time message streaming
- Messenger/Instagram-style UI with message bubbles
- Voice input support (speech-to-text)
- Message feedback system (thumbs up/down)
- Conversation export (TXT/JSON formats)
- Message history with timestamps

### 🎭 **Character Management**
- Admin panel for character creation and management
- Character profiles with images, descriptions, and personalities
- Customizable AI prompts and greeting messages
- Image upload functionality

### 🎨 **User Experience**
- Responsive design (mobile-friendly)
- Multiple themes (Light, Dark, Blue, Green)
- User profile customization
- Smooth animations and transitions
- Loading states and error handling

### 🛠 **Technical Features**
- TypeScript for type safety
- Prisma ORM with PostgreSQL database
- RESTful API architecture
- File upload handling
- Comprehensive error handling
- Optimized performance with Next.js 15

## 🚀 Getting Started

### Prerequisites
- Node.js 18+
- PostgreSQL database
- npm, yarn, pnpm, or bun

### Installation

1. **Clone the repository**
```bash
git clone https://github.com/yourusername/ai-chat-app.git
cd ai-chat-app
```

2. **Install dependencies**
```bash
npm install
# or
yarn install
# or
pnpm install
# or
bun install
```

3. **Set up environment variables**

Create a `.env` file in the root directory:
```env
# Database
DATABASE_URL="postgresql://username:password@localhost:5432/ai_chat_app"

# NextAuth.js
NEXTAUTH_URL="http://localhost:3000"
NEXTAUTH_SECRET="your-secret-key-here"

# AI Service (if using external AI API)
# OPENAI_API_KEY="your-openai-api-key"
```

4. **Set up the database**
```bash
# Generate Prisma client
npx prisma generate

# Run database migrations
npx prisma db push
```

5. **Run the development server**
```bash
npm run dev
# or
yarn dev
# or
pnpm dev
# or
bun dev
```

Open [http://localhost:3000](http://localhost:3000) with your browser to see the application.

## 📁 Project Structure

```
ai-chat-app/
├── app/                          # Next.js app directory
│   ├── api/                      # API routes
│   │   ├── auth/                 # Authentication routes
│   │   ├── character/            # Character management
│   │   ├── messages/             # Message handling
│   │   └── upload/               # File upload
│   ├── auth/                     # Authentication pages
│   ├── admin/                    # Admin panel
│   └── globals.css               # Global styles
├── components/                   # Reusable components
│   └── ui/                       # UI components
├── lib/                          # Utility libraries
│   ├── auth.ts                   # NextAuth configuration
│   └── prisma.ts                 # Database client
├── prisma/                       # Database schema and migrations
├── public/                       # Static assets
└── types/                        # TypeScript type definitions
```

## 🗄️ Database Schema

The application uses Prisma with PostgreSQL and includes the following models:

- **User**: User accounts with authentication
- **Account**: OAuth account connections
- **Session**: User sessions
- **VerificationToken**: Email verification tokens
- **Character**: AI characters with prompts and settings
- **Message**: Chat messages with user/character association

## 🔧 API Routes

### Authentication
- `POST /api/auth/register` - User registration
- `POST /api/auth/signin` - User login
- `POST /api/auth/signout` - User logout

### Characters
- `GET /api/character` - Get user's characters
- `POST /api/character` - Create new character
- `PUT /api/character/[id]` - Update character
- `DELETE /api/character/[id]` - Delete character

### Messages
- `GET /api/character/[id]/message` - Get conversation history
- `POST /api/character/[id]/message` - Send message to character
- `DELETE /api/messages/[id]` - Delete message

### File Upload
- `POST /api/upload` - Upload character images

## 🎯 Usage

### For Users
1. **Sign Up**: Create an account with email and password
2. **Sign In**: Log in to access your personalized chat experience
3. **Select Character**: Choose from available AI characters
4. **Start Chatting**: Send messages and receive AI responses
5. **Customize**: Adjust themes and user preferences

### For Administrators
1. **Access Admin Panel**: Navigate to `/admin/characters`
2. **Create Characters**: Add new AI characters with custom prompts
3. **Manage Content**: Edit character descriptions and settings
4. **Upload Images**: Add character profile pictures

## 🚀 Deployment

### Vercel (Recommended)
1. Push your code to GitHub
2. Connect your repository to Vercel
3. Add environment variables in Vercel dashboard
4. Deploy automatically

### Other Platforms
The app can be deployed to any platform supporting Node.js:
- Netlify
- Railway
- Render
- AWS/GCP/Azure

## 🤝 Contributing

1. Fork the repository
2. Create a feature branch (`git checkout -b feature/amazing-feature`)
3. Commit your changes (`git commit -m 'Add amazing feature'`)
4. Push to the branch (`git push origin feature/amazing-feature`)
5. Open a Pull Request

## 📝 License

This project is licensed under the MIT License - see the [LICENSE](LICENSE) file for details.

## 🙏 Acknowledgments

- [Next.js](https://nextjs.org/) - The React framework
- [NextAuth.js](https://next-auth.js.org/) - Authentication library
- [Prisma](https://prisma.io/) - Database ORM
- [Tailwind CSS](https://tailwindcss.com/) - Utility-first CSS framework
- [shadcn/ui](https://ui.shadcn.com/) - UI components

---

Built with ❤️ using Next.js 15, TypeScript, and modern web technologies.
