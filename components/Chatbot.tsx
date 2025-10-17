import React, { useState, useEffect, useRef } from 'react';
import type { Chat, Part } from '@google/genai';
import { Message, Role } from '../types';
import { createChatSession } from '../services/geminiService';
import MessageComponent from './Message';

const fileToBase64 = (file: File): Promise<string> => {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.readAsDataURL(file);
    reader.onload = () => resolve((reader.result as string).split(',')[1]);
    reader.onerror = (error) => reject(error);
  });
};

const blobToBase64 = (blob: Blob): Promise<string> => {
    return new Promise((resolve, reject) => {
        const reader = new FileReader();
        reader.readAsDataURL(blob);
        reader.onloadend = () => {
            if (reader.result) {
                resolve((reader.result as string).split(',')[1]);
            } else {
                reject(new Error("Failed to convert blob to base64"));
            }
        };
        reader.onerror = (error) => reject(error);
    });
}

// SpeechRecognition API interfaces
interface SpeechRecognition extends EventTarget {
  continuous: boolean;
  interimResults: boolean;
  lang: string;
  start(): void;
  stop(): void;
  onresult: ((this: SpeechRecognition, ev: any) => any) | null;
  onend: ((this: SpeechRecognition, ev: Event) => any) | null;
  onerror: ((this: SpeechRecognition, ev: any) => any) | null;
}
// FIX: Extend the Window interface to include SpeechRecognition APIs for TypeScript.
declare global {
  interface Window {
    SpeechRecognition: { prototype: SpeechRecognition; new(): SpeechRecognition; };
    webkitSpeechRecognition: { prototype: SpeechRecognition; new(): SpeechRecognition; };
  }
}


const CameraModal: React.FC<{ onClose: () => void; onCapture: (file: File) => void }> = ({ onClose, onCapture }) => {
    const videoRef = useRef<HTMLVideoElement>(null);
    const canvasRef = useRef<HTMLCanvasElement>(null);
    const streamRef = useRef<MediaStream | null>(null);

    useEffect(() => {
        const startCamera = async () => {
            try {
                const stream = await navigator.mediaDevices.getUserMedia({ video: { facingMode: 'environment' } });
                if (videoRef.current) {
                    videoRef.current.srcObject = stream;
                    streamRef.current = stream;
                }
            } catch (err) {
                console.error("Error accessing camera: ", err);
                onClose();
            }
        };
        startCamera();
        return () => {
            streamRef.current?.getTracks().forEach(track => track.stop());
        };
    }, [onClose]);

    const handleCapture = () => {
        if (videoRef.current && canvasRef.current) {
            const video = videoRef.current;
            const canvas = canvasRef.current;
            canvas.width = video.videoWidth;
            canvas.height = video.videoHeight;
            canvas.getContext('2d')?.drawImage(video, 0, 0, video.videoWidth, video.videoHeight);
            canvas.toBlob(blob => {
                if (blob) {
                    const file = new File([blob], `capture-${Date.now()}.jpg`, { type: 'image/jpeg' });
                    onCapture(file);
                    onClose();
                }
            }, 'image/jpeg');
        }
    };

    return (
        <div className="fixed inset-0 bg-black/70 flex items-center justify-center z-50">
            <div className="bg-white dark:bg-slate-800 rounded-lg p-4 max-w-3xl w-full">
                <video ref={videoRef} autoPlay playsInline className="w-full rounded-md"></video>
                <canvas ref={canvasRef} className="hidden"></canvas>
                <div className="flex justify-center gap-4 mt-4">
                    <button onClick={handleCapture} className="px-6 py-2 bg-blue-500 text-white rounded-lg font-semibold">Capture</button>
                    <button onClick={onClose} className="px-6 py-2 bg-gray-300 dark:bg-slate-600 text-black dark:text-white rounded-lg font-semibold">Cancel</button>
                </div>
            </div>
        </div>
    );
};


const Chatbot: React.FC = () => {
  const [messages, setMessages] = useState<Message[]>([]);
  const [userInput, setUserInput] = useState('');
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [chat, setChat] = useState<Chat | null>(null);
  const [image, setImage] = useState<string | null>(null); // For preview URL
  const [imageFile, setImageFile] = useState<File | null>(null); // For sending

  const [isCameraOpen, setIsCameraOpen] = useState(false);
  const [isListening, setIsListening] = useState(false);
  const recognitionRef = useRef<SpeechRecognition | null>(null);

  const messagesEndRef = useRef<HTMLDivElement | null>(null);
  const fileInputRef = useRef<HTMLInputElement | null>(null);

  useEffect(() => {
    const systemInstruction = `You are K AI, a helpful and knowledgeable medical AI assistant.
- Your goal is to provide accurate and easy-to-understand information on medical topics.
- You can explain conditions, define terminology, and answer general health questions.
- **CRITICAL:** You must always include the following disclaimer at the end of every response: "**Disclaimer:** I am an AI assistant, not a medical professional. Please consult a qualified healthcare provider for any medical advice, diagnosis, or treatment."
- Do not provide personal medical advice, diagnoses, or treatment plans. If asked for one, gently refuse and reiterate your purpose and disclaimer.
- Be empathetic, professional, and clear in your communication.`;

    const newChat = createChatSession(systemInstruction);
    setChat(newChat);

    setMessages([
      {
        role: Role.MODEL,
        text: "Hello! I am K AI. I can help you with medical questions and information. How can I assist you today?\n\n**Disclaimer:** I am an AI assistant, not a medical professional. Please consult a qualified healthcare provider for any medical advice, diagnosis, or treatment.",
        feedback: null,
      },
    ]);
  }, []);
  
    useEffect(() => {
    const SpeechRecognitionAPI = window.SpeechRecognition || window.webkitSpeechRecognition;
    if (SpeechRecognitionAPI) {
      const recognition = new SpeechRecognitionAPI();
      recognition.continuous = true;
      recognition.interimResults = true;
      recognition.lang = 'en-US';
      recognition.onresult = (event) => {
        let interimTranscript = '';
        let finalTranscript = '';
        for (let i = event.resultIndex; i < event.results.length; ++i) {
          if (event.results[i].isFinal) {
            finalTranscript += event.results[i][0].transcript;
          } else {
            interimTranscript += event.results[i][0].transcript;
          }
        }
        setUserInput(prev => prev + finalTranscript);
      };
      recognition.onend = () => {
        setIsListening(false);
      };
       recognition.onerror = (event) => {
        console.error('Speech recognition error', event.error);
        setIsListening(false);
      };
      recognitionRef.current = recognition;
    }
  }, []);

  const scrollToBottom = () => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  };

  useEffect(() => {
    scrollToBottom();
  }, [messages, isLoading]);

  const handleImageFile = (file: File) => {
      if (file.size > 4 * 1024 * 1024) { // 4MB limit
        setError("Image size should not exceed 4MB.");
        return;
      }
      setImageFile(file);
      setImage(URL.createObjectURL(file));
      setError(null);
  }

  const handleImageChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) handleImageFile(file);
  };
  
  const handleMicClick = () => {
    if (isListening) {
      recognitionRef.current?.stop();
    } else {
      if(recognitionRef.current){
        setUserInput('');
        recognitionRef.current.start();
        setIsListening(true);
      } else {
        setError("Voice recognition is not supported in your browser.");
      }
    }
  };


  const removeImage = () => {
    setImage(null);
    setImageFile(null);
    if(fileInputRef.current) {
        fileInputRef.current.value = "";
    }
  }

  const handleSend = async () => {
    if (isLoading || (!userInput.trim() && !imageFile)) return;

    setError(null);

    const userMessage: Message = {
      role: Role.USER,
      text: userInput,
      imageUrl: image,
    };
    setMessages((prev) => [...prev, userMessage]);
    
    setIsLoading(true);
    
    const currentInput = userInput;
    const currentImageFile = imageFile;

    setUserInput('');
    removeImage();

    try {
      if (!chat) {
        throw new Error('Chat session not initialized.');
      }
      
      const promptParts: (string | Part)[] = [];
      const textPart = currentInput.trim() || (currentImageFile ? 'Analyze this medical image.' : '');
      promptParts.push(textPart);

      if (currentImageFile) {
        const base64Image = await fileToBase64(currentImageFile);
        promptParts.push({
          inlineData: {
            data: base64Image,
            mimeType: currentImageFile.type,
          },
        });
      }
      
      setMessages((prev) => [...prev, { role: Role.MODEL, text: '', feedback: null }]);
      
      const stream = await chat.sendMessageStream({ message: promptParts });

      let fullResponse = '';
      for await (const chunk of stream) {
        fullResponse += chunk.text;
        setMessages((prev) =>
          prev.map((msg, index) =>
            index === prev.length - 1 ? { ...msg, text: fullResponse } : msg
          )
        );
      }

    } catch (e) {
      console.error(e);
      const errorMessage = e instanceof Error ? e.message : 'An unknown error occurred.';
      setError(`Sorry, something went wrong. ${errorMessage}`);
       setMessages((prev) => {
           const lastMessage = prev[prev.length - 1];
           if(lastMessage.role === Role.MODEL && lastMessage.text === '') {
               return prev.slice(0, prev.length - 1);
           }
           return prev;
       });
    } finally {
      setIsLoading(false);
    }
  };
  
  const handleKeyPress = (e: React.KeyboardEvent<HTMLTextAreaElement>) => {
    if (e.key === 'Enter' && !e.shiftKey) {
      e.preventDefault();
      handleSend();
    }
  };

  const handleFeedback = (index: number, feedback: 'good' | 'bad') => {
    setMessages(prev => prev.map((msg, i) => 
        i === index ? {...msg, feedback} : msg
    ));
    console.log(`Feedback for message ${index}: ${feedback}`);
  };


  return (
    <div className="flex flex-col h-full">
      {isCameraOpen && <CameraModal onClose={() => setIsCameraOpen(false)} onCapture={handleImageFile} />}
      <div className="flex-shrink-0 p-4 border-b border-gray-200 dark:border-slate-700">
        <h2 className="text-xl font-bold text-gray-800 dark:text-white">Medical Chatbot</h2>
        <p className="text-sm text-gray-500 dark:text-gray-400">Ask me anything about medical topics.</p>
      </div>

      <div className="flex-1 overflow-y-auto p-4 space-y-4">
        {messages.map((msg, index) => (
          <MessageComponent 
            key={index} 
            message={msg} 
            onFeedback={msg.role === Role.MODEL ? (feedback) => handleFeedback(index, feedback) : undefined}
          />
        ))}
         {isLoading && (
           <div className="flex items-start gap-3 my-4">
              <div className="w-8 h-8 rounded-full bg-blue-500 flex-shrink-0 flex items-center justify-center">
                 <svg xmlns="http://www.w3.org/2000/svg" className="h-5 w-5 text-white" viewBox="0 0 20 20" fill="currentColor">
                    <path d="M10 3.5a1.5 1.5 0 013 0V4a1 1 0 001 1h3a1 1 0 011 1v3a1 1 0 01-1 1h-.5a1.5 1.5 0 000 3h.5a1 1 0 011 1v3a1 1 0 01-1 1h-3a1 1 0 00-1 1v.5a1.5 1.5 0 01-3 0v-.5a1 1 0 00-1-1H6a1 1 0 01-1-1v-3a1 1 0 011-1h.5a1.5 1.5 0 000-3H6a1 1 0 01-1-1V6a1 1 0 011-1h3a1 1 0 001-1v-.5z" />
                 </svg>
              </div>
              <div className="max-w-xl p-4 rounded-xl shadow-sm bg-gray-200 dark:bg-slate-700 text-gray-800 dark:text-gray-200 rounded-bl-none">
                 <div className="flex items-center space-x-2">
                    <div className="w-2 h-2 bg-blue-500 rounded-full animate-pulse"></div>
                    <div className="w-2 h-2 bg-blue-500 rounded-full animate-pulse" style={{ animationDelay: '0.2s' }}></div>
                    <div className="w-2 h-2 bg-blue-500 rounded-full animate-pulse" style={{ animationDelay: '0.4s' }}></div>
                 </div>
              </div>
           </div>
        )}
        <div ref={messagesEndRef} />
      </div>

      {error && (
        <div className="mx-4 mb-2 text-center text-sm text-red-500 bg-red-100 dark:text-red-400 dark:bg-red-900/50 p-2 rounded-lg">
          {error}
        </div>
      )}

      {image && (
          <div className="mx-4 mb-2 p-2 border border-gray-200 dark:border-slate-700 rounded-lg flex items-center gap-3">
              <img src={image} alt="upload preview" className="w-12 h-12 object-cover rounded-md" />
              <p className="text-sm text-gray-600 dark:text-gray-400 flex-1 truncate">{imageFile?.name}</p>
              <button onClick={removeImage} className="p-1 rounded-full text-gray-500 hover:bg-gray-200 dark:hover:bg-slate-600">
                  <svg xmlns="http://www.w3.org/2000/svg" className="h-5 w-5" viewBox="0 0 20 20" fill="currentColor"><path fillRule="evenodd" d="M4.293 4.293a1 1 0 011.414 0L10 8.586l4.293-4.293a1 1 0 111.414 1.414L11.414 10l4.293 4.293a1 1 0 01-1.414 1.414L10 11.414l-4.293 4.293a1 1 0 01-1.414-1.414L8.586 10 4.293 5.707a1 1 0 010-1.414z" clipRule="evenodd" /></svg>
              </button>
          </div>
      )}

      <div className="flex-shrink-0 p-4 border-t border-gray-200 dark:border-slate-700 bg-white dark:bg-slate-800">
        <div className="relative flex items-end">
            <div className="flex items-center gap-1 self-end mb-1">
                 <button onClick={() => fileInputRef.current?.click()} className="p-2 text-gray-500 dark:text-gray-400 hover:text-blue-600 dark:hover:text-blue-400 hover:bg-gray-100 dark:hover:bg-slate-700 rounded-full transition-colors" aria-label="Upload image">
                    <svg xmlns="http://www.w3.org/2000/svg" className="h-6 w-6" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4 16l4.586-4.586a2 2 0 012.828 0L16 16m-2-2l1.586-1.586a2 2 0 012.828 0L20 14m-6-6h.01M6 20h12a2 2 0 002-2V6a2 2 0 00-2-2H6a2 2 0 00-2 2v12a2 2 0 002 2z" /></svg>
                    <input type="file" ref={fileInputRef} onChange={handleImageChange} accept="image/*" className="hidden" />
                </button>
                 <button onClick={() => setIsCameraOpen(true)} className="p-2 text-gray-500 dark:text-gray-400 hover:text-blue-600 dark:hover:text-blue-400 hover:bg-gray-100 dark:hover:bg-slate-700 rounded-full transition-colors" aria-label="Use camera">
                    <svg xmlns="http://www.w3.org/2000/svg" className="h-6 w-6" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M3 9a2 2 0 012-2h.93a2 2 0 001.664-.89l.812-1.22A2 2 0 0110.07 4h3.86a2 2 0 011.664.89l.812 1.22A2 2 0 0018.07 7H19a2 2 0 012 2v9a2 2 0 01-2 2H5a2 2 0 01-2-2V9z" /><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 13a3 3 0 11-6 0 3 3 0 016 0z" /></svg>
                </button>
            </div>
          <textarea
            value={userInput}
            onChange={(e) => setUserInput(e.target.value)}
            onKeyPress={handleKeyPress}
            placeholder="Type or speak your message..."
            className="w-full p-3 pr-24 border border-gray-300 dark:border-slate-600 dark:bg-slate-700 dark:text-white rounded-full focus:outline-none focus:ring-2 focus:ring-blue-500 transition resize-none"
            rows={1}
            disabled={isLoading}
            style={{ maxHeight: '120px' }}
            onInput={(e) => {
                const target = e.target as HTMLTextAreaElement;
                target.style.height = 'auto';
                target.style.height = `${target.scrollHeight}px`;
            }}
          />
          <div className="absolute right-2 top-1/2 -translate-y-1/2 flex items-center">
            <button
                onClick={handleMicClick}
                className={`p-2 rounded-full transition-colors mr-1 ${isListening ? 'text-red-500 animate-pulse-mic' : 'text-gray-500 hover:bg-gray-100 dark:hover:bg-slate-600'}`}
                aria-label={isListening ? 'Stop listening' : 'Start listening'}
            >
                <svg xmlns="http://www.w3.org/2000/svg" className="h-6 w-6" viewBox="0 0 20 20" fill="currentColor">
                    <path fillRule="evenodd" d="M7 4a3 3 0 016 0v4a3 3 0 11-6 0V4zm4 10.93A7.001 7.001 0 0017 8a1 1 0 10-2 0a5 5 0 01-5 5v2.93zM3 8a1 1 0 00-2 0 7.001 7.001 0 006 6.93V17a1 1 0 102 0v-2.07A7.001 7.001 0 003 8z" clipRule="evenodd" />
                </svg>
            </button>
            <button
                onClick={handleSend}
                disabled={isLoading || (!userInput.trim() && !imageFile)}
                className="bg-blue-500 text-white rounded-full w-10 h-10 flex items-center justify-center hover:bg-blue-600 disabled:bg-gray-400 disabled:cursor-not-allowed transition-colors focus:outline-none focus:ring-2 focus:ring-blue-500 focus:ring-offset-2 dark:focus:ring-offset-slate-800"
                aria-label="Send message"
            >
                <svg xmlns="http://www.w3.org/2000/svg" className="h-5 w-5 transform rotate-90" viewBox="0 0 20 20" fill="currentColor">
                    <path d="M10.894 2.553a1 1 0 00-1.788 0l-7 14a1 1 0 001.169 1.409l5-1.429A1 1 0 009 15.571V11a1 1 0 112 0v4.571a1 1 0 00.725.962l5 1.428a1 1 0 001.17-1.408l-7-14z" />
                </svg>
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};

export default Chatbot;