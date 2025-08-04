
import React, { useState, useEffect, useCallback, useRef } from 'react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { ScrollArea } from '@/components/ui/scroll-area';
import { Avatar, AvatarFallback } from '@/components/ui/avatar';
import { Separator } from '@/components/ui/separator';
import { trpc } from '@/utils/trpc';
import type { 
  Conversation, 
  Message, 
  PartyType, 
  Destination, 
  CreateConversationInput,
  CreateMessageInput 
} from '../../server/src/schema';
import { Send, Bot, User, MapPin, Sparkles } from 'lucide-react';

// AI responses for different conversation stages
const AI_RESPONSES = {
  initial: {
    bachelor: "Hey there, party legend! 🎉 I'm your AI party planner, and I'm absolutely PUMPED to help you create the most epic bachelor party Thailand has ever seen! Let's make this legendary! 💪\n\nFirst things first - where do you want to paint the town red?",
    bachelorette: "Hello gorgeous! ✨ I'm your AI party planner, and I'm SO excited to help you create the most fabulous bachelorette party in Thailand! We're going to make this absolutely unforgettable! 💃\n\nLet's start with the most important question - which paradise destination calls to you?"
  },
  destinationPrompts: {
    bangkok: "🏙️ **Bangkok** - The vibrant capital with incredible nightlife, rooftop bars, street food tours, and luxury spas!",
    pattaya: "🏖️ **Pattaya** - Beach paradise with amazing water activities, beach clubs, and unforgettable nightlife!",
    phuket: "🌴 **Phuket** - Tropical island vibes with stunning beaches, boat parties, and world-class resorts!"
  },
  followUp: {
    bachelor: "Excellent choice! Now, let's get this party started properly. What's the name of our guest of honor? And when are we planning this epic adventure?",
    bachelorette: "Perfect choice, queen! Now let's make this magical. What's the name of our beautiful bride-to-be? And when are we planning this fabulous celebration?"
  }
};

// Itinerary data for different destinations and party types
const ITINERARY_DATA = {
  bangkok: {
    bachelor: [
      {
        title: "Epic Night Out - Khao San Road",
        description: "Start with rooftop cocktails, then dive into Bangkok's legendary nightlife scene",
        activities: [
          { name: "Sky Bar Sunset Cocktails", image: "🍹", time: "6:00 PM", cost: "$50" },
          { name: "Street Food Adventure", image: "🍜", time: "8:00 PM", cost: "$25" },
          { name: "Khao San Road Party", image: "🎉", time: "10:00 PM", cost: "$100" }
        ],
        estimatedCost: 175
      }
    ],
    bachelorette: [
      {
        title: "Glamorous Bangkok Experience",
        description: "Luxury spa, rooftop dining, and chic nightlife in the heart of Bangkok",
        activities: [
          { name: "Luxury Spa Treatment", image: "💆‍♀️", time: "2:00 PM", cost: "$80" },
          { name: "Rooftop Fine Dining", image: "🥂", time: "7:00 PM", cost: "$120" },
          { name: "Chic Cocktail Lounge", image: "✨", time: "10:00 PM", cost: "$75" }
        ],
        estimatedCost: 275
      }
    ]
  },
  pattaya: {
    bachelor: [
      {
        title: "Beach Party Extravaganza",
        description: "Ultimate beach party with water sports, beach clubs, and legendary nightlife",
        activities: [
          { name: "Jet Ski Adventure", image: "🏄‍♂️", time: "2:00 PM", cost: "$60" },
          { name: "Beach Club VIP Table", image: "🏖️", time: "6:00 PM", cost: "$150" },
          { name: "Walking Street Night Tour", image: "🌃", time: "10:00 PM", cost: "$80" }
        ],
        estimatedCost: 290
      }
    ],
    bachelorette: [
      {
        title: "Tropical Paradise Experience",
        description: "Beachside luxury with spa treatments, sunset dining, and elegant nightlife",
        activities: [
          { name: "Beachside Massage", image: "🌺", time: "1:00 PM", cost: "$70" },
          { name: "Sunset Yacht Party", image: "🛥️", time: "5:00 PM", cost: "$200" },
          { name: "Rooftop Bar Hopping", image: "🍸", time: "9:00 PM", cost: "$90" }
        ],
        estimatedCost: 360
      }
    ]
  },
  phuket: {
    bachelor: [
      {
        title: "Island Adventure Party",
        description: "Ultimate island hopping with water activities, beach parties, and night entertainment",
        activities: [
          { name: "Island Hopping Tour", image: "🏝️", time: "10:00 AM", cost: "$120" },
          { name: "Beach BBQ & Drinks", image: "🔥", time: "6:00 PM", cost: "$85" },
          { name: "Patong Beach Nightlife", image: "🎪", time: "10:00 PM", cost: "$110" }
        ],
        estimatedCost: 315
      }
    ],
    bachelorette: [
      {
        title: "Luxury Island Retreat",
        description: "Sophisticated island experience with premium spa, fine dining, and exclusive venues",
        activities: [
          { name: "Premium Spa Package", image: "🧖‍♀️", time: "11:00 AM", cost: "$150" },
          { name: "Private Beach Dinner", image: "🌅", time: "7:00 PM", cost: "$180" },
          { name: "Exclusive Lounge Experience", image: "💎", time: "10:00 PM", cost: "$120" }
        ],
        estimatedCost: 450
      }
    ]
  }
};

interface TypewriterTextProps {
  text: string;
  onComplete?: () => void;
  speed?: number;
}

function TypewriterText({ text, onComplete, speed = 30 }: TypewriterTextProps) {
  const [displayText, setDisplayText] = useState('');
  const [currentIndex, setCurrentIndex] = useState(0);

  useEffect(() => {
    if (currentIndex < text.length) {
      const timer = setTimeout(() => {
        setDisplayText(prev => prev + text[currentIndex]);
        setCurrentIndex(prev => prev + 1);
      }, speed);
      return () => clearTimeout(timer);
    } else if (onComplete) {
      onComplete();
    }
  }, [currentIndex, text, speed, onComplete]);

  return <span>{displayText}</span>;
}

interface DestinationSelectorProps {
  onSelect: (destination: Destination) => void;
}

function DestinationSelector({ onSelect }: DestinationSelectorProps) {
  const destinations: Array<{ key: Destination; name: string; emoji: string; description: string }> = [
    { key: 'bangkok', name: 'Bangkok', emoji: '🏙️', description: 'Vibrant capital with rooftop bars & street food' },
    { key: 'pattaya', name: 'Pattaya', emoji: '🏖️', description: 'Beach paradise with amazing nightlife' },
    { key: 'phuket', name: 'Phuket', emoji: '🌴', description: 'Tropical island with stunning beaches' }
  ];

  return (
    <div className="grid gap-3 mt-4">
      {destinations.map((dest) => (
        <Button
          key={dest.key}
          variant="outline"
          className="h-auto p-4 justify-start text-left hover:bg-blue-50 hover:border-blue-300 transition-all duration-200"
          onClick={() => onSelect(dest.key)}
        >
          <div className="flex items-center gap-3 w-full">
            <span className="text-2xl">{dest.emoji}</span>
            <div className="flex-1">
              <div className="font-semibold text-gray-900">{dest.name}</div>
              <div className="text-sm text-gray-600">{dest.description}</div>
            </div>
          </div>
        </Button>
      ))}
    </div>
  );
}

interface PartyTypeSelectorProps {
  onSelect: (type: PartyType) => void;
}

function PartyTypeSelector({ onSelect }: PartyTypeSelectorProps) {
  return (
    <div className="flex flex-col sm:flex-row gap-4 mt-6">
      <Button
        onClick={() => onSelect('bachelor')}
        className="h-24 flex flex-col gap-2 bg-gray-900 hover:bg-gray-800 text-white flex-1 transition-all duration-200 hover:scale-105"
      >
        <span className="text-2xl">🎉</span>
        <span className="font-semibold">Bachelor Party</span>
      </Button>
      <Button
        onClick={() => onSelect('bachelorette')}
        className="h-24 flex flex-col gap-2 bg-gray-900 hover:bg-gray-800 text-white flex-1 transition-all duration-200 hover:scale-105"
      >
        <span className="text-2xl">✨</span>
        <span className="font-semibold">Bachelorette Party</span>
      </Button>
    </div>
  );
}

interface ItineraryCardProps {
  title: string;
  description: string;
  activities: Array<{ name: string; image: string; time: string; cost: string }>;
  estimatedCost: number;
}

function ItineraryCard({ title, description, activities, estimatedCost }: ItineraryCardProps) {
  return (
    <Card className="mt-4 border-blue-200 bg-gradient-to-br from-blue-50 to-white">
      <CardHeader className="pb-3">
        <CardTitle className="text-lg text-gray-900 flex items-center gap-2">
          <Sparkles className="h-5 w-5 text-blue-600" />
          {title}
        </CardTitle>
        <CardDescription className="text-gray-600">{description}</CardDescription>
      </CardHeader>
      <CardContent className="space-y-3">
        {activities.map((activity, index) => (
          <div key={index} className="flex items-center gap-3 p-3 bg-white rounded-lg border border-gray-100">
            <span className="text-xl">{activity.image}</span>
            <div className="flex-1">
              <div className="font-medium text-gray-900">{activity.name}</div>
              <div className="text-sm text-gray-600">{activity.time}</div>
            </div>
            <Badge variant="secondary" className="bg-green-100 text-green-800">
              {activity.cost}
            </Badge>
          </div>
        ))}
        <Separator />
        <div className="flex justify-between items-center pt-2">
          <span className="font-semibold text-gray-900">Total Estimated Cost:</span>
          <Badge className="bg-blue-600 text-white text-lg px-3 py-1">
            ${estimatedCost}
          </Badge>
        </div>
      </CardContent>
    </Card>
  );
}

function App() {
  const [conversation, setConversation] = useState<Conversation | null>(null);
  const [messages, setMessages] = useState<Message[]>([]);
  const [currentMessage, setCurrentMessage] = useState('');
  const [isLoading, setIsLoading] = useState(false);
  const [showDestinationSelector, setShowDestinationSelector] = useState(false);
  const [showPartyTypeSelector, setShowPartyTypeSelector] = useState(true);
  const [isTyping, setIsTyping] = useState(false);
  const messagesEndRef = useRef<HTMLDivElement>(null);
  const inputRef = useRef<HTMLInputElement>(null);

  const scrollToBottom = useCallback(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, []);

  useEffect(() => {
    scrollToBottom();
  }, [messages, scrollToBottom]);

  const createNewConversation = useCallback(async (partyType?: PartyType, destination?: Destination) => {
    try {
      const input: CreateConversationInput = {};
      if (partyType) input.party_type = partyType;
      if (destination) input.destination = destination;
      
      const newConversation = await trpc.createConversation.mutate(input);
      setConversation(newConversation);
      return newConversation;
    } catch (error) {
      console.error('Failed to create conversation:', error);
      return null;
    }
  }, []);

  const addMessage = useCallback(async (conversationId: number, role: 'user' | 'assistant', content: string, metadata?: Record<string, unknown>) => {
    try {
      const input: CreateMessageInput = {
        conversation_id: conversationId,
        role,
        content,
        metadata
      };
      
      const newMessage = await trpc.createMessage.mutate(input);
      setMessages((prev: Message[]) => [...prev, newMessage]);
      return newMessage;
    } catch (error) {
      console.error('Failed to add message:', error);
      return null;
    }
  }, []);

  const handlePartyTypeSelect = useCallback(async (partyType: PartyType) => {
    setShowPartyTypeSelector(false);
    setIsLoading(true);

    const newConversation = await createNewConversation(partyType);
    if (!newConversation) return;

    // Add AI greeting message
    setIsTyping(true);
    await new Promise(resolve => setTimeout(resolve, 1000));
    
    await addMessage(newConversation.id, 'assistant', AI_RESPONSES.initial[partyType]);
    
    setIsTyping(false);
    setShowDestinationSelector(true);
    setIsLoading(false);
  }, [createNewConversation, addMessage]);

  const handleDestinationSelect = useCallback(async (destination: Destination) => {
    if (!conversation) return;

    setShowDestinationSelector(false);
    setIsLoading(true);

    // Update conversation with destination
    await trpc.updateConversation.mutate({
      id: conversation.id,
      destination
    });

    setConversation((prev: Conversation | null) => prev ? { ...prev, destination } : null);

    // Add AI follow-up message
    setIsTyping(true);
    await new Promise(resolve => setTimeout(resolve, 1500));
    
    const followUpMessage = AI_RESPONSES.followUp[conversation.party_type as PartyType];
    await addMessage(conversation.id, 'assistant', followUpMessage);

    // Show personalized itinerary after another delay
    await new Promise(resolve => setTimeout(resolve, 2000));
    
    const itineraryData = ITINERARY_DATA[destination]?.[conversation.party_type as PartyType]?.[0];
    if (itineraryData) {
      await addMessage(conversation.id, 'assistant', 
        `Here's a personalized itinerary suggestion I've crafted just for you:`, 
        { type: 'itinerary', data: itineraryData }
      );
    }

    setIsTyping(false);
    setIsLoading(false);
  }, [conversation, addMessage]);

  const handleSendMessage = useCallback(async (e: React.FormEvent) => {
    e.preventDefault();
    if (!currentMessage.trim() || !conversation || isLoading) return;

    setIsLoading(true);
    const userMessage = currentMessage.trim();
    setCurrentMessage('');

    // Add user message
    await addMessage(conversation.id, 'user', userMessage);

    // Simulate AI response
    setIsTyping(true);
    await new Promise(resolve => setTimeout(resolve, 1500));
    
    const aiResponse = "I love your enthusiasm! Let me gather a few more details to make this party absolutely perfect. Can you tell me more about your budget and any specific activities you have in mind?";
    await addMessage(conversation.id, 'assistant', aiResponse);
    
    setIsTyping(false);
    setIsLoading(false);
  }, [currentMessage, conversation, isLoading, addMessage]);

  const renderMessage = (message: Message) => {
    const isUser = message.role === 'user';
    const isItinerary = message.metadata?.type === 'itinerary';

    return (
      <div key={message.id} className={`flex gap-3 ${isUser ? 'justify-end' : 'justify-start'} mb-6`}>
        {!isUser && (
          <Avatar className="h-8 w-8 bg-blue-600 flex-shrink-0">
            <AvatarFallback className="text-white text-sm">
              <Bot className="h-4 w-4" />
            </AvatarFallback>
          </Avatar>
        )}
        
        <div className={`max-w-[85%] ${isUser ? 'order-first' : ''}`}>
          <div className={`p-4 rounded-2xl ${
            isUser 
              ? 'bg-gray-900 text-white ml-auto' 
              : 'bg-white border border-gray-200 text-gray-900'
          } shadow-sm`}>
            <TypewriterText text={message.content} speed={isUser ? 0 : 20} />
            
            {isItinerary && message.metadata?.data && (
              <ItineraryCard {...(message.metadata.data as ItineraryCardProps)} />
            )}
          </div>
          
          <div className={`text-xs text-gray-500 mt-1 ${isUser ? 'text-right' : 'text-left'}`}>
            {message.created_at.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
          </div>
        </div>

        {isUser && (
          <Avatar className="h-8 w-8 bg-gray-900 flex-shrink-0">
            <AvatarFallback className="text-white text-sm">
              <User className="h-4 w-4" />
            </AvatarFallback>
          </Avatar>
        )}
      </div>
    );
  };

  return (
    <div className="flex flex-col h-screen bg-white">
      {/* Header */}
      <div className="sticky top-0 z-10 bg-white border-b border-gray-200 px-4 py-3">
        <div className="flex items-center gap-3">
          <Avatar className="h-10 w-10 bg-gradient-to-r from-blue-600 to-purple-600">
            <AvatarFallback className="text-white font-semibold">
              <Bot className="h-5 w-5" />
            </AvatarFallback>
          </Avatar>
          <div>
            <h1 className="font-bold text-gray-900">AI Party Planner</h1>
            <p className="text-sm text-gray-600">
              {conversation?.party_type && conversation?.destination 
                ? `Planning your ${conversation.party_type} party in ${conversation.destination}`
                : 'Let\'s plan your perfect party!'
              }
            </p>
          </div>
          {conversation && (
            <div className="ml-auto flex gap-2">
              {conversation.destination && (
                <Badge variant="outline" className="gap-1">
                  <MapPin className="h-3 w-3" />
                  {conversation.destination}
                </Badge>
              )}
            </div>
          )}
        </div>
      </div>

      {/* Messages */}
      <ScrollArea className="flex-1 px-4">
        <div className="py-6">
          {showPartyTypeSelector && (
            <div className="text-center mb-8">
              <h2 className="text-2xl font-bold text-gray-900 mb-2">
                Welcome to Your Ultimate Party Planner! 🎉
              </h2>
              <p className="text-gray-600 mb-6">
                I'm your AI assistant ready to create the most amazing bachelor or bachelorette party in Thailand!
              </p>
              <PartyTypeSelector onSelect={handlePartyTypeSelect} />
            </div>
          )}

          {messages.map(renderMessage)}

          {showDestinationSelector && conversation && (
            <div className="flex gap-3 justify-start mb-6">
              <Avatar className="h-8 w-8 bg-blue-600 flex-shrink-0">
                <AvatarFallback className="text-white text-sm">
                  <Bot className="h-4 w-4" />
                </AvatarFallback>
              </Avatar>
              <div className="max-w-[85%]">
                <div className="p-4 rounded-2xl bg-white border border-gray-200 text-gray-900 shadow-sm">
                  <DestinationSelector onSelect={handleDestinationSelect} />
                </div>
              </div>
            </div>
          )}

          {isTyping && (
            <div className="flex gap-3 justify-start mb-6">
              <Avatar className="h-8 w-8 bg-blue-600 flex-shrink-0">
                <AvatarFallback className="text-white text-sm">
                  <Bot className="h-4 w-4" />
                </AvatarFallback>
              </Avatar>
              <div className="bg-white border border-gray-200 rounded-2xl p-4 shadow-sm">
                <div className="flex gap-1">
                  <div className="w-2 h-2 bg-blue-600 rounded-full animate-bounce"></div>
                  <div className="w-2 h-2 bg-blue-600 rounded-full animate-bounce" style={{ animationDelay: '0.1s' }}></div>
                  <div className="w-2 h-2 bg-blue-600 rounded-full animate-bounce" style={{ animationDelay: '0.2s' }}></div>
                </div>
              </div>
            </div>
          )}

          <div ref={messagesEndRef} />
        </div>
      </ScrollArea>

      {/* Input */}
      {conversation && !showDestinationSelector && (
        <div className="sticky bottom-0 bg-white border-t border-gray-200 p-4">
          <form onSubmit={handleSendMessage} className="flex gap-3">
            <Input
              ref={inputRef}
              value={currentMessage}
              onChange={(e: React.ChangeEvent<HTMLInputElement>) => setCurrentMessage(e.target.value)}
              placeholder="Type your message..."
              className="flex-1 rounded-full border-gray-300 focus:border-blue-500 focus:ring-blue-500"
              disabled={isLoading}
            />
            <Button
              type="submit"
              disabled={!currentMessage.trim() || isLoading}
              className="rounded-full w-12 h-12 p-0 bg-gray-900 hover:bg-gray-800 transition-all duration-200 hover:scale-105"
            >
              <Send className="h-4 w-4" />
            </Button>
          </form>
        </div>
      )}
    </div>
  );
}

export default App;
