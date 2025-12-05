"use client";

import { useEffect, useState, useRef } from "react";
import { useSession, signOut } from "next-auth/react";
import { useRouter } from "next/navigation";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { ScrollArea } from "@/components/ui/scroll-area";
import Image from "next/image";
import Link from "next/link";

interface Character {
  id: string;
  name: string;
  description: string;
  image: string;
}

interface Message {
  id: string;
  content: string;
  characterId: string;
  createdAt: string;
  character: Character;
  feedback?: 'positive' | 'negative';
}

export default function Home() {
  const { data: session, status } = useSession();
  const router = useRouter();

  const [characters, setCharacters] = useState<Character[]>([]);
  const [selectedCharacter, setSelectedCharacter] = useState<Character | null>(null);
  const [messages, setMessages] = useState<Message[]>([]);
  const [inputMessage, setInputMessage] = useState("");
  const [loading, setLoading] = useState(true);
  const [sending, setSending] = useState(false);
  const [isTyping, setIsTyping] = useState(false);
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const [theme, setTheme] = useState<'light' | 'dark' | 'blue' | 'green'>('light');
  const [isRecording, setIsRecording] = useState(false);
  const [userProfile, setUserProfile] = useState({
    name: '',
    preferredTopics: [] as string[],
    communicationStyle: 'casual' as 'casual' | 'formal' | 'friendly',
    interests: [] as string[],
    mood: 'neutral' as 'happy' | 'thoughtful' | 'energetic' | 'calm'
  });
  const [showProfileSetup, setShowProfileSetup] = useState(false);
  const messagesEndRef = useRef<HTMLDivElement>(null);
  const recognitionRef = useRef<any>(null);

  const scrollToBottom = () => {
    messagesEndRef.current?.scrollIntoView({ behavior: "smooth" });
  };

  const fetchCharacters = async () => {
    try {
      const response = await fetch("/api/character");
      const data = await response.json();
      setCharacters(data);
    } catch (error) {
      console.error("Failed to fetch characters:", error);
    } finally {
      setLoading(false);
    }
  };

  const loadUserProfile = () => {
    const saved = localStorage.getItem('userProfile');
    if (saved) {
      setUserProfile(JSON.parse(saved));
    } else {
      setShowProfileSetup(true);
    }
  };

  useEffect(() => {
    if (status === "loading") return; // Still loading
    if (!session) {
      router.push("/auth/signin");
      return;
    }
  }, [session, status, router]);

  useEffect(() => {
    fetchCharacters();
  }, []);

  useEffect(() => {
    scrollToBottom();
  }, [messages]);

  useEffect(() => {
    loadUserProfile();
  }, []);

  if (status === "loading") {
    return (
      <div className="flex min-h-screen items-center justify-center bg-gradient-to-br from-slate-50 via-blue-50 to-indigo-100">
        <div className="text-center">
          <div className="inline-flex items-center justify-center w-16 h-16 bg-gradient-to-br from-blue-500 to-indigo-600 rounded-full mb-4">
            <svg className="w-8 h-8 text-white animate-spin" fill="none" viewBox="0 0 24 24">
              <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4"></circle>
              <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"></path>
            </svg>
          </div>
          <h2 className="text-2xl font-bold text-gray-900 mb-2">Checking authentication...</h2>
        </div>
      </div>
    );
  }

  if (!session) {
    return null; // Will redirect
  }

  const selectCharacter = async (character: Character) => {
    setSelectedCharacter(character);
    setSidebarOpen(false); // Close sidebar on mobile
    // Fetch message history for this character
    try {
      const response = await fetch(`/api/character/${character.id}/message`);
      if (response.ok) {
        const data = await response.json();
        setMessages(data);
      }
    } catch (error) {
      console.error("Failed to fetch messages:", error);
    }
  };

  const exportConversation = (format: 'txt' | 'json') => {
    if (!selectedCharacter || messages.length === 0) return;

    const timestamp = new Date().toISOString().split('T')[0];
    const filename = `conversation-${selectedCharacter.name}-${timestamp}`;

    if (format === 'txt') {
      const textContent = messages.map(msg => {
        const time = new Date(msg.createdAt).toLocaleString();
        const sender = msg.characterId === selectedCharacter.id ? selectedCharacter.name : 'You';
        return `[${time}] ${sender}: ${msg.content}`;
      }).join('\n\n');

      const blob = new Blob([textContent], { type: 'text/plain' });
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = `${filename}.txt`;
      a.click();
      URL.revokeObjectURL(url);
    } else {
      const jsonContent = {
        character: selectedCharacter,
        messages: messages,
        exportedAt: new Date().toISOString(),
        totalMessages: messages.length
      };

      const blob = new Blob([JSON.stringify(jsonContent, null, 2)], { type: 'application/json' });
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = `${filename}.json`;
      a.click();
      URL.revokeObjectURL(url);
    }
  };

  const clearConversation = async () => {
    if (!selectedCharacter) return;

    if (!confirm(`Are you sure you want to clear all messages with ${selectedCharacter.name}? This action cannot be undone.`)) {
      return;
    }

    try {
      // Delete all messages for this character
      const deletePromises = messages.map(msg =>
        fetch(`/api/messages/${msg.id}`, { method: 'DELETE' })
      );

      await Promise.all(deletePromises);
      setMessages([]);
    } catch (error) {
      console.error("Failed to clear conversation:", error);
      alert("Failed to clear conversation. Please try again.");
    }
  };

  const giveFeedback = (messageId: string, feedback: 'positive' | 'negative') => {
    setMessages(prev => prev.map(msg =>
      msg.id === messageId ? { ...msg, feedback } : msg
    ));
    // In a real app, you'd send this feedback to your analytics/feedback system
    console.log(`Feedback for message ${messageId}: ${feedback}`);
  };

  const startVoiceInput = () => {
    if (!('webkitSpeechRecognition' in window) && !('SpeechRecognition' in window)) {
      alert('Voice input is not supported in your browser.');
      return;
    }

    const SpeechRecognition = (window as any).SpeechRecognition || (window as any).webkitSpeechRecognition;
    recognitionRef.current = new SpeechRecognition();
    recognitionRef.current.continuous = false;
    recognitionRef.current.interimResults = false;
    recognitionRef.current.lang = 'en-US';

    recognitionRef.current.onstart = () => {
      setIsRecording(true);
    };

    recognitionRef.current.onresult = (event: any) => {
      const transcript = event.results[0][0].transcript;
      setInputMessage(prev => prev + (prev ? ' ' : '') + transcript);
    };

    recognitionRef.current.onend = () => {
      setIsRecording(false);
    };

    recognitionRef.current.onerror = (event: any) => {
      console.error('Speech recognition error:', event.error);
      setIsRecording(false);
    };

    recognitionRef.current.start();
  };

  const stopVoiceInput = () => {
    if (recognitionRef.current) {
      recognitionRef.current.stop();
    }
  };

  const updateUserProfile = (updates: Partial<typeof userProfile>) => {
    setUserProfile(prev => ({ ...prev, ...updates }));
    localStorage.setItem('userProfile', JSON.stringify({ ...userProfile, ...updates }));
  };

  const sendMessage = async () => {
    if (!inputMessage.trim() || !selectedCharacter || sending) return;

    const maxRetries = 3;
    const messageToSend = inputMessage.trim(); // Save the message before clearing
    setSending(true);

    try {
      // Create user message locally
      const newUserMessage = {
        id: `user-${Date.now()}-${Math.random().toString(36).substr(2, 9)}`,
        content: messageToSend,
        characterId: selectedCharacter.id,
        createdAt: new Date().toISOString(),
        character: selectedCharacter,
        role: "user" as const,
      };
      setMessages(prev => [...prev, newUserMessage]);
      setInputMessage("");
      setIsTyping(true); // Show typing indicator

      // Get AI response with retry
      let aiResponse;
      for (let i = 0; i <= maxRetries; i++) {
        try {
          aiResponse = await fetch(`/api/character/${selectedCharacter.id}/message`, {
            method: "POST",
            headers: {
              "Content-Type": "application/json",
            },
            body: JSON.stringify({
              content: messageToSend,
            }),
          });
          if (aiResponse.ok) break;
          // If not ok, treat as error and retry
          throw new Error(`HTTP ${aiResponse.status}`);
        } catch (error) {
          if (i === maxRetries) throw error;
          await new Promise(resolve => setTimeout(resolve, 1000 * (i + 1))); // Exponential backoff
        }
      }

      const newAiMessage = await aiResponse!.json();
      setMessages(prev => [...prev, newAiMessage]);
      setIsTyping(false); // Hide typing indicator
    } catch (error) {
      console.error("Failed to send message after retries:", error);
      // Add error message
      setMessages(prev => [...prev, {
        id: `error-${Date.now()}-${Math.random().toString(36).substr(2, 9)}`,
        content: "Sorry, there was an error sending your message. Please try again.",
        characterId: selectedCharacter.id,
        createdAt: new Date().toISOString(),
        character: selectedCharacter,
      }]);
      setIsTyping(false); // Hide typing indicator on error
    } finally {
      setSending(false);
    }
  };

  const handleKeyDown = (e: React.KeyboardEvent) => {
    if (e.key === 'Enter') {
      if (e.ctrlKey || e.metaKey) {
        // Ctrl+Enter or Cmd+Enter to send
        e.preventDefault();
        sendMessage();
      }
    } else if (e.key === 'Escape') {
      // Escape to clear input
      setInputMessage("");
    }
  };


  if (loading) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-gradient-to-br from-slate-50 via-blue-50 to-indigo-100">
        <div className="text-center">
          <div className="inline-flex items-center justify-center w-16 h-16 bg-gradient-to-br from-blue-500 to-indigo-600 rounded-full mb-4">
            <svg className="w-8 h-8 text-white animate-spin" fill="none" viewBox="0 0 24 24">
              <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4"></circle>
              <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"></path>
            </svg>
          </div>
          <h2 className="text-2xl font-bold text-gray-900 mb-2">Loading AI Characters</h2>
          <p className="text-gray-600">Preparing your personalized chat experience...</p>
        </div>
      </div>
    );
  }

  const getThemeClasses = () => {
    switch (theme) {
      case 'dark':
        return 'bg-gradient-to-br from-gray-900 to-gray-800 text-white';
      case 'blue':
        return 'bg-gradient-to-br from-blue-50 to-indigo-100';
      case 'green':
        return 'bg-gradient-to-br from-green-50 to-emerald-100';
      default:
        return 'bg-gradient-to-br from-rose-50 to-pink-100';
    }
  };

  const getComfortClasses = () => {
    return 'backdrop-blur-sm bg-white/80 border border-white/20 shadow-xl';
  };

  const getMessageClasses = (isAI: boolean) => {
    const baseClasses = "max-w-xs lg:max-w-md px-4 py-2 rounded-2xl shadow-sm";
    if (theme === 'dark') {
      return isAI
        ? `${baseClasses} bg-gray-200 text-gray-900`
        : `${baseClasses} bg-blue-500 text-white`;
    }
    if (theme === 'blue') {
      return isAI
        ? `${baseClasses} bg-white text-gray-900 border border-gray-200`
        : `${baseClasses} bg-blue-500 text-white`;
    }
    if (theme === 'green') {
      return isAI
        ? `${baseClasses} bg-white text-gray-900 border border-gray-200`
        : `${baseClasses} bg-green-500 text-white`;
    }
    return isAI
      ? `${baseClasses} bg-white text-gray-900 border border-gray-200`
      : `${baseClasses} bg-blue-500 text-white`;
  };

  return (
    <div className={`flex min-h-screen ${getThemeClasses()}`}>
      {/* Mobile Menu Button */}
      <div className="md:hidden fixed top-4 left-4 z-50">
        <Button
          variant="outline"
          size="sm"
          onClick={() => setSidebarOpen(!sidebarOpen)}
          className="bg-white shadow-lg"
        >
          <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4 6h16M4 12h16M4 18h16" />
          </svg>
        </Button>
      </div>

      {/* Mobile Overlay */}
      {sidebarOpen && (
        <div
          className="fixed inset-0 bg-black bg-opacity-50 z-30 md:hidden"
          onClick={() => setSidebarOpen(false)}
        />
      )}

      {/* Character Selection Sidebar */}
      <div className={`w-80 ${getComfortClasses()} border-r border-gray-200 p-4 fixed md:relative inset-y-0 left-0 z-40 transform ${sidebarOpen ? 'translate-x-0' : '-translate-x-full'} md:translate-x-0 transition-all duration-300 ease-in-out md:block rounded-r-2xl`}>
        <div className="flex justify-between items-center mb-4">
          <div className="flex items-center space-x-2">
            <Button
              variant="ghost"
              size="sm"
              onClick={() => setSidebarOpen(false)}
              className="md:hidden"
            >
              <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
              </svg>
            </Button>
            <h2 className="text-xl font-semibold bg-gradient-to-r from-purple-600 to-pink-600 bg-clip-text text-transparent">AI Characters</h2>
          </div>
          <div className="flex space-x-2">
            <Button
              variant="outline"
              size="sm"
              onClick={() => setShowProfileSetup(true)}
              className="text-purple-600 border-purple-200 hover:bg-purple-50"
            >
              <svg className="w-4 h-4 mr-1" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M16 7a4 4 0 11-8 0 4 4 0 018 0zM12 14a7 7 0 00-7 7h14a7 7 0 00-7-7z" />
              </svg>
              Profile
            </Button>
            <Link href="/admin/characters">
              <Button variant="outline" size="sm">Admin</Button>
            </Link>
            <Button
              variant="outline"
              size="sm"
              onClick={() => signOut()}
              className="text-red-600 border-red-200 hover:bg-red-50"
            >
              Sign Out
            </Button>
          </div>
        </div>
        <ScrollArea className="h-[calc(100vh-120px)]">
          <div className="space-y-3">
            {characters.map((character, index) => (
              <Card
                key={character.id}
                className={`cursor-pointer transition-all duration-300 transform hover:scale-105 animate-in fade-in slide-in-from-left-2 ${
                  selectedCharacter?.id === character.id
                    ? "ring-2 ring-blue-500 bg-blue-50 shadow-lg"
                    : "hover:bg-gray-50 hover:shadow-md"
                }`}
                style={{ animationDelay: `${index * 50}ms` }}
                onClick={() => selectCharacter(character)}
              >
                <CardContent className="p-3">
                  <div className="flex items-center space-x-3">
                    <div className="relative">
                      <Image
                        src={character.image}
                        alt={character.name}
                        width={40}
                        height={40}
                        className="rounded-full object-cover transition-transform duration-300 group-hover:scale-110"
                      />
                      {selectedCharacter?.id === character.id && (
                        <div className="absolute -bottom-1 -right-1 w-4 h-4 bg-green-500 rounded-full border-2 border-white animate-pulse"></div>
                      )}
                    </div>
                    <div className="flex-1 min-w-0">
                      <h3 className="font-medium text-gray-900 truncate">{character.name}</h3>
                      <p className="text-sm text-gray-600 truncate">{character.description}</p>
                    </div>
                  </div>
                </CardContent>
              </Card>
            ))}
          </div>
        </ScrollArea>
      </div>

      {/* Chat Interface */}
      <div className="flex-1 flex flex-col">
        {selectedCharacter ? (
          <>
            {/* Chat Header - Messenger/Instagram Style */}
            <div className="bg-white/80 backdrop-blur-sm border-b border-gray-200 p-4 shadow-sm">
              <div className="flex items-center justify-between">
                {/* Character Profile - Left Side */}
                <div className="flex items-center space-x-3 flex-1">
                  <div className="relative">
                    <Image
                      src={selectedCharacter.image}
                      alt={selectedCharacter.name}
                      width={50}
                      height={50}
                      className="rounded-full object-cover border-2 border-gray-200"
                    />
                    <div className="absolute -bottom-1 -right-1 w-4 h-4 bg-green-500 rounded-full border-2 border-white"></div>
                  </div>
                  <div className="flex-1">
                    <div className="flex items-center space-x-2">
                      <h1 className="text-lg font-semibold text-gray-900">{selectedCharacter.name}</h1>
                      <span className="text-xs text-green-600 font-medium">Active now</span>
                    </div>
                    <p className="text-xs text-gray-500 truncate max-w-xs">{selectedCharacter.description}</p>
                    <div className="flex items-center space-x-4 mt-2 text-xs text-gray-500">
                      <span className="flex items-center space-x-1">
                        <svg className="w-3 h-3" fill="currentColor" viewBox="0 0 20 20">
                          <path fillRule="evenodd" d="M10 18a8 8 0 100-16 8 8 0 000 16zm3.707-9.293a1 1 0 00-1.414-1.414L9 10.586 7.707 9.293a1 1 0 00-1.414 1.414l2 2a1 1 0 001.414 0l4-4z" clipRule="evenodd" />
                        </svg>
                        <span>Intelligent Responses</span>
                      </span>
                      <span className="flex items-center space-x-1">
                        <svg className="w-3 h-3" fill="currentColor" viewBox="0 0 20 20">
                          <path fillRule="evenodd" d="M10 18a8 8 0 100-16 8 8 0 000 16zm3.707-9.293a1 1 0 00-1.414-1.414L9 10.586 7.707 9.293a1 1 0 00-1.414 1.414l2 2a1 1 0 001.414 0l4-4z" clipRule="evenodd" />
                        </svg>
                        <span>Context Aware</span>
                      </span>
                      <span className="flex items-center space-x-1">
                        <svg className="w-3 h-3" fill="currentColor" viewBox="0 0 20 20">
                          <path d="M8 9l3 3 3-3m-3 3V6m0 6V6" />
                        </svg>
                        <span>{messages.length} messages</span>
                      </span>
                    </div>
                  </div>
                </div>

                {/* User Profile - Right Side */}
                <div className="flex items-center space-x-3">
                  <div className="text-right">
                    <div className="flex items-center space-x-2">
                      <span className="text-xs text-green-600 font-medium">Online</span>
                      <h2 className="text-lg font-semibold text-gray-900">{userProfile.name || "You"}</h2>
                    </div>
                    <p className="text-xs text-gray-500">{userProfile.mood} • {userProfile.communicationStyle}</p>
                    <div className="flex items-center space-x-2 mt-1 text-xs text-gray-500">
                      <span>Interests: {userProfile.interests.slice(0, 2).join(', ')}{userProfile.interests.length > 2 ? '...' : ''}</span>
                    </div>
                  </div>
                  <div className="relative">
                    <div className="w-10 h-10 bg-gradient-to-br from-purple-400 to-pink-400 rounded-full flex items-center justify-center text-white font-semibold text-sm shadow-sm">
                      {userProfile.name ? userProfile.name.charAt(0).toUpperCase() : "U"}
                    </div>
                    <div className="absolute -bottom-1 -right-1 w-3 h-3 bg-green-500 rounded-full border-2 border-white"></div>
                  </div>
                </div>
                <div className="flex items-center space-x-2">
                  <select
                    value={theme}
                    onChange={(e) => setTheme(e.target.value as any)}
                    className="text-xs px-2 py-1 border rounded"
                  >
                    <option value="light">Light</option>
                    <option value="dark">Dark</option>
                    <option value="blue">Blue</option>
                    <option value="green">Green</option>
                  </select>
                  <Button
                    variant="outline"
                    size="sm"
                    onClick={() => exportConversation('txt')}
                    className="text-xs"
                  >
                    <svg className="w-4 h-4 mr-1" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 10v6m0 0l-3-3m3 3l3-3m2 8H7a2 2 0 01-2-2V5a2 2 0 012-2h5.586a1 1 0 01.707.293l5.414 5.414a1 1 0 01.293.707V19a2 2 0 01-2 2z" />
                    </svg>
                    Export
                  </Button>
                  <Button
                    variant="outline"
                    size="sm"
                    onClick={clearConversation}
                    className="text-xs text-red-600 hover:text-red-700"
                  >
                    <svg className="w-4 h-4 mr-1" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 7l-.867 12.142A2 2 0 0116.138 21H7.862a2 2 0 01-1.995-1.858L5 7m5 4v6m4-6v6m1-10V4a1 1 0 00-1-1h-4a1 1 0 00-1 1v3M4 7h16" />
                    </svg>
                    Clear
                  </Button>
                </div>
              </div>
            </div>

            {/* Messages - Messenger Style */}
            <ScrollArea className="flex-1 p-4 bg-gradient-to-b from-transparent to-gray-50/30">
              {/* Chat Legend */}
              <div className="flex justify-center mb-4">
                <div className="flex items-center space-x-6 text-xs text-gray-500 bg-white/50 rounded-full px-4 py-2 backdrop-blur-sm">
                  <div className="flex items-center space-x-1">
                    <div className="w-2 h-2 bg-blue-500 rounded-full"></div>
                    <span>Your messages</span>
                  </div>
                  <div className="flex items-center space-x-1">
                    <div className="w-2 h-2 bg-white rounded-full border border-gray-300"></div>
                    <span>{selectedCharacter.name}'s messages</span>
                  </div>
                </div>
              </div>

              <div className="space-y-1 max-w-4xl mx-auto">
                {messages.map((message, index) => {
                  const isAI = message.characterId === selectedCharacter.id;
                  const prevMessage = index > 0 ? messages[index - 1] : null;
                  const nextMessage = index < messages.length - 1 ? messages[index + 1] : null;

                  // Show avatar if it's the first message or different sender than previous
                  const showAvatar = !prevMessage || prevMessage.characterId !== message.characterId;

                  // Show timestamp if it's the first message or more than 5 minutes since last message
                  const showTimestamp = !prevMessage ||
                    new Date(message.createdAt).getTime() - new Date(prevMessage.createdAt).getTime() > 300000;

                  // Check if next message is from same sender (for message grouping)
                  const isGrouped = nextMessage && nextMessage.characterId === message.characterId;

                  return (
                    <div key={`message-${index}`} className={`flex ${isAI ? "justify-start" : "justify-end"} mb-1`}>
                      {/* AI Avatar (left side) */}
                      {isAI && (
                        <div className="w-10 flex-shrink-0 mr-2 flex justify-center">
                          {showAvatar ? (
                            <div className="relative">
                              <Image
                                src={selectedCharacter.image}
                                alt={selectedCharacter.name}
                                width={36}
                                height={36}
                                className="rounded-full border-2 border-white shadow-sm"
                              />
                              <div className="absolute -bottom-1 -right-1 w-3 h-3 bg-green-500 rounded-full border-2 border-white"></div>
                            </div>
                          ) : (
                            <div className="w-9 h-9"></div> // Spacer for grouped messages
                          )}
                        </div>
                      )}

                      {/* Message Content */}
                      <div className={`flex flex-col ${isAI ? "items-start" : "items-end"} max-w-xs lg:max-w-md`}>
                        {/* Sender label for first message in group */}
                        {showAvatar && (
                          <div className={`text-xs font-semibold mb-1 px-3 py-1 rounded-full ${isAI ? "text-left bg-blue-100 text-blue-700" : "text-right bg-purple-100 text-purple-700"}`}>
                            {isAI ? `🤖 ${selectedCharacter.name}` : `👤 ${userProfile.name || "You"}`}
                          </div>
                        )}

                        {/* Timestamp for first message in group */}
                        {showTimestamp && showAvatar && (
                          <div className="text-xs text-gray-400 mb-1 px-2">
                            {new Date(message.createdAt).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
                          </div>
                        )}

                        {/* Message bubble */}
                        <div className={`relative ${getMessageClasses(isAI)} ${isAI ? "rounded-tl-md rounded-tr-2xl rounded-br-2xl" : "rounded-tr-md rounded-tl-2xl rounded-bl-2xl"} ${isGrouped ? (isAI ? "rounded-bl-md" : "rounded-br-md") : (isAI ? "rounded-bl-md" : "rounded-bl-md")}`}>
                          <p className="text-sm leading-relaxed">{message.content}</p>

                          {/* Message tail */}
                          <div className={`absolute ${isAI ? "-left-2" : "-right-2"} top-4 w-0 h-0 border-t-4 border-b-4 ${isAI ? "border-l-4 border-l-current" : "border-r-4 border-r-current"} border-t-transparent border-b-transparent`}></div>
                        </div>

                        {/* Feedback buttons for AI messages */}
                        {isAI && !isGrouped && (
                          <div className="flex items-center space-x-1 mt-1 ml-2">
                            <button
                              onClick={() => giveFeedback(message.id, 'positive')}
                              className={`text-xs p-1 rounded-full transition-all duration-200 ${
                                message.feedback === 'positive'
                                  ? 'text-green-600 bg-green-100 scale-110'
                                  : 'text-gray-400 hover:text-green-600 hover:bg-green-50 hover:scale-105'
                              }`}
                              title="Good response"
                            >
                              👍
                            </button>
                            <button
                              onClick={() => giveFeedback(message.id, 'negative')}
                              className={`text-xs p-1 rounded-full transition-all duration-200 ${
                                message.feedback === 'negative'
                                  ? 'text-red-600 bg-red-100 scale-110'
                                  : 'text-gray-400 hover:text-red-600 hover:bg-red-50 hover:scale-105'
                              }`}
                              title="Poor response"
                            >
                              👎
                            </button>
                          </div>
                        )}
                      </div>

                      {/* User Avatar (right side) */}
                      {!isAI && (
                        <div className="w-10 flex-shrink-0 ml-2 flex justify-center">
                          {showAvatar ? (
                            <div className="relative">
                              <div className="w-9 h-9 bg-gradient-to-br from-purple-400 to-pink-400 rounded-full flex items-center justify-center text-white font-semibold text-sm shadow-sm">
                                {userProfile.name ? userProfile.name.charAt(0).toUpperCase() : "U"}
                              </div>
                              <div className="absolute -bottom-1 -right-1 w-3 h-3 bg-green-500 rounded-full border-2 border-white"></div>
                            </div>
                          ) : (
                            <div className="w-9 h-9"></div> // Spacer for grouped messages
                          )}
                        </div>
                      )}
                    </div>
                  );
                })}

                {/* Typing Indicator */}
                {isTyping && (
                  <div className="flex justify-start mb-1">
                    <div className="w-10 flex-shrink-0 mr-2 flex justify-center">
                      <div className="relative">
                        <Image
                          src={selectedCharacter.image}
                          alt={selectedCharacter.name}
                          width={36}
                          height={36}
                          className="rounded-full border-2 border-white shadow-sm"
                        />
                        <div className="absolute -bottom-1 -right-1 w-3 h-3 bg-green-500 rounded-full border-2 border-white"></div>
                      </div>
                    </div>
                    <div className={`flex flex-col items-start max-w-xs lg:max-w-md`}>
                      <div className={`relative ${getMessageClasses(true)} rounded-tl-md rounded-tr-2xl rounded-br-2xl`}>
                        <div className="flex items-center space-x-1 px-4 py-2">
                          <div className="flex space-x-1">
                            <div className="w-2 h-2 bg-gray-500 rounded-full animate-bounce"></div>
                            <div className="w-2 h-2 bg-gray-500 rounded-full animate-bounce" style={{ animationDelay: '0.1s' }}></div>
                            <div className="w-2 h-2 bg-gray-500 rounded-full animate-bounce" style={{ animationDelay: '0.2s' }}></div>
                          </div>
                          <span className="text-xs text-gray-500 ml-2">{selectedCharacter.name} is typing...</span>
                        </div>
                        <div className="absolute -left-2 top-4 w-0 h-0 border-t-4 border-b-4 border-l-4 border-t-transparent border-b-transparent border-l-current"></div>
                      </div>
                    </div>
                  </div>
                )}

                <div ref={messagesEndRef} />
              </div>
            </ScrollArea>

            {/* Message Input */}
            <div className={`border-t border-gray-200 p-4 ${theme === 'dark' ? 'bg-gray-800' : 'bg-white'}`}>
              <div className="flex space-x-2">
                <Input
                  value={inputMessage}
                  onChange={(e) => setInputMessage(e.target.value)}
                  onKeyDown={handleKeyDown}
                  placeholder="Type your message... (Ctrl+Enter to send, Esc to clear)"
                  disabled={sending}
                  className={theme === 'dark' ? 'bg-gray-700 border-gray-600 text-white' : ''}
                />
                <Button
                  variant="outline"
                  onClick={isRecording ? stopVoiceInput : startVoiceInput}
                  className={`px-3 transition-all duration-200 hover:scale-105 focus-ring ${
                    isRecording
                      ? 'bg-red-500 text-white hover:bg-red-600 border-red-500 animate-pulse'
                      : 'hover:bg-gray-50'
                  }`}
                  title={isRecording ? 'Stop recording' : 'Start voice input'}
                  aria-label={isRecording ? 'Stop voice recording' : 'Start voice recording'}
                >
                  <svg
                    className={`w-4 h-4 transition-transform duration-200 ${isRecording ? 'animate-pulse' : ''}`}
                    fill="none"
                    stroke="currentColor"
                    viewBox="0 0 24 24"
                  >
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 11a7 7 0 01-7 7m0 0a7 7 0 01-7-7m7 7v4m0 0H8m4 0h4m-4-8a3 3 0 01-3-3V5a3 3 0 116 0v6a3 3 0 01-3 3z" />
                  </svg>
                </Button>
                <Button
                  onClick={sendMessage}
                  disabled={sending || !inputMessage.trim()}
                  className="bg-gradient-to-r from-blue-500 to-indigo-600 hover:from-blue-600 hover:to-indigo-700 disabled:from-gray-400 disabled:to-gray-500 transition-all duration-200 transform hover:scale-105 disabled:hover:scale-100 focus-ring"
                >
                  {sending ? (
                    <>
                      <svg className="animate-spin -ml-1 mr-2 h-4 w-4 text-white" fill="none" viewBox="0 0 24 24">
                        <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4"></circle>
                        <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"></path>
                      </svg>
                      Sending...
                    </>
                  ) : (
                    "Send"
                  )}
                </Button>
              </div>
            </div>
          </>
        ) : (
          <div className="flex-1 flex items-center justify-center bg-gradient-to-br from-transparent via-blue-50/30 to-indigo-50/30">
            <div className="text-center max-w-md mx-auto px-6">
              <div className="inline-flex items-center justify-center w-20 h-20 bg-gradient-to-br from-blue-100 to-indigo-200 rounded-full mb-6 shadow-lg">
                <svg className="w-10 h-10 text-blue-600" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.5} d="M8 12h.01M12 12h.01M16 12h.01M21 12c0 4.418-4.03 8-9 8a9.863 9.863 0 01-4.255-.949L3 20l1.395-3.72C3.512 15.042 3 13.574 3 12c0-4.418 4.03-8 9-8s9 3.582 9 8z" />
                </svg>
              </div>
              <h2 className="text-3xl font-bold bg-gradient-to-r from-gray-800 to-gray-600 bg-clip-text text-transparent mb-3">
                Welcome to AI Chat
              </h2>
              <p className="text-lg text-gray-600 leading-relaxed mb-8">
                Choose an AI character from the sidebar to begin your personalized conversation experience
              </p>
              <div className="flex items-center justify-center space-x-2 text-sm text-gray-500">
                <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M13 16h-1v-4h-1m1-4h.01M21 12a9 9 0 11-18 0 9 9 0 0118 0z" />
                </svg>
                <span>Select any character to get started</span>
              </div>
            </div>
          </div>
        )}
      </div>

      {/* User Profile Setup Modal */}
      {showProfileSetup && (
        <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50 p-4">
          <div className="bg-white rounded-2xl shadow-2xl max-w-md w-full p-6">
            <div className="flex justify-between items-center mb-6">
              <h3 className="text-xl font-semibold bg-gradient-to-r from-purple-600 to-pink-600 bg-clip-text text-transparent">
                Welcome! Let's personalize your experience
              </h3>
              <button
                onClick={() => setShowProfileSetup(false)}
                className="text-gray-400 hover:text-gray-600"
              >
                <svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
                </svg>
              </button>
            </div>

            <div className="space-y-4">
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-2">What's your name?</label>
                <input
                  type="text"
                  value={userProfile.name}
                  onChange={(e) => updateUserProfile({ name: e.target.value })}
                  className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-purple-500 focus:border-transparent"
                  placeholder="Enter your name"
                />
              </div>

              <div>
                <label className="block text-sm font-medium text-gray-700 mb-2">Communication style</label>
                <select
                  value={userProfile.communicationStyle}
                  onChange={(e) => updateUserProfile({ communicationStyle: e.target.value as any })}
                  className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-purple-500 focus:border-transparent"
                >
                  <option value="casual">Casual & Friendly</option>
                  <option value="formal">Professional & Formal</option>
                  <option value="friendly">Warm & Approachable</option>
                </select>
              </div>

              <div>
                <label className="block text-sm font-medium text-gray-700 mb-2">Current mood</label>
                <select
                  value={userProfile.mood}
                  onChange={(e) => updateUserProfile({ mood: e.target.value as any })}
                  className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-purple-500 focus:border-transparent"
                >
                  <option value="happy">😊 Happy & Energetic</option>
                  <option value="thoughtful">🤔 Thoughtful & Reflective</option>
                  <option value="energetic">⚡ Energetic & Excited</option>
                  <option value="calm">😌 Calm & Relaxed</option>
                </select>
              </div>

              <div>
                <label className="block text-sm font-medium text-gray-700 mb-2">Interests (optional)</label>
                <input
                  type="text"
                  value={userProfile.interests.join(', ')}
                  onChange={(e) => updateUserProfile({ interests: e.target.value.split(',').map(s => s.trim()).filter(Boolean) })}
                  className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-purple-500 focus:border-transparent"
                  placeholder="e.g., technology, philosophy, art, music"
                />
              </div>
            </div>

            <div className="mt-6 flex justify-end space-x-3">
              <Button
                variant="outline"
                onClick={() => setShowProfileSetup(false)}
              >
                Skip for now
              </Button>
              <Button
                onClick={() => setShowProfileSetup(false)}
                className="bg-gradient-to-r from-purple-500 to-pink-500 hover:from-purple-600 hover:to-pink-600 text-white"
              >
                Save & Continue
              </Button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
